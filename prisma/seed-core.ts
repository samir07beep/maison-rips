import crypto from "crypto";
import fs from "fs";
import path from "path";
import type { PrismaClient } from "@prisma/client";
import { FILLER } from "../lib/filler";
import { EXTRA } from "../lib/catalogue-extra";
import { BOXES, ITEMS, MIN_BY_BOX } from "../lib/hypedrop-clone";
import { DEFAULT_WEIGHTS, rarityFor } from "../lib/pricing";

const EXACT_PRODUCT_IMAGES: Record<string, string> = {
  "montre-nautilus": "https://upload.wikimedia.org/wikipedia/commons/0/04/Patek-Philippe-Nautilus-5711-1A-010-1.jpg",
  "ps5-slim": "https://multimedia.bbycastatic.ca/multimedia/products/500x500/194/19446/19446112.jpg",
};

function imagePool(category: string | null) {
  const c = (category ?? "").toLowerCase();
  if (c.includes("basket")) return IMG.basket;
  if (c.includes("montre")) return IMG.montre;
  if (c.includes("sac")) return IMG.sac;
  if (c.includes("joaill")) return IMG.acc;
  if (c.includes("prêt") || c.includes("vetement") || c.includes("vêtement")) return IMG.vetement;
  if (c.includes("gaming") || c.includes("jeu")) return IMG.gaming;
  if (c.includes("tech")) return IMG.tech;
  if (c.includes("carte")) return IMG.cartes;
  if (c.includes("figur")) return IMG.figurines;
  if (c.includes("casquette")) return IMG.casquette;
  return IMG.acc;
}

const hash = (pw: string) => {
  const salt = crypto.randomBytes(16).toString("hex");
  return `${salt}:${crypto.scryptSync(pw, salt, 64).toString("hex")}`;
};

type Row = [string, string, string, string, number, number, string | null];

function allRows(): Row[] {
  const seen = new Set<string>();
  const out: Row[] = [];
  const push = (r: Row) => {
    if (seen.has(r[0])) return;
    seen.add(r[0]);
    out.push(r);
  };
  for (const [slug, name, brand, cat, eur, stock, img] of ITEMS) push([slug, name, brand, cat, eur, stock, img]);
  for (const [slug, name, brand, cat, eur, stock] of EXTRA) push([slug, name, brand, cat, eur, stock, null]);
  for (const [slug, name, brand, cat, eur, stock] of FILLER) push([slug, name, brand, cat, eur, stock, null]);
  return out;
}

function picker() {
  return (slug: string, categoryOrImage: string | null, image?: string | null) => {
    const category = image === undefined ? "Accessoires" : categoryOrImage;
    const img = image === undefined ? categoryOrImage : image;
    const own = localFile(slug);
    if (img) return JSON.stringify(own ? [own, img] : [img]);
    const pool = imagePool(category);
    const offset = [...slug].reduce((sum, char) => sum + char.charCodeAt(0), 0) % pool.length;
    const rotated = [...pool.slice(offset), ...pool.slice(0, offset)];
    return JSON.stringify(own ? [own, ...rotated] : rotated);
  };
}

function localFile(slug: string) {
  for (const ext of ["jpg", "jpeg", "png", "webp"]) {
    const rel = `/products/${slug}.${ext}`;
    if (fs.existsSync(path.join(process.cwd(), "public", rel))) return rel;
  }
  return null;
}

async function ensureBrands(prisma: PrismaClient, rows: Row[]) {
  const map = new Map<string, string>();
  for (const r of rows) {
    if (map.has(r[2])) continue;
    const b = await prisma.brand.upsert({ where: { name: r[2] }, update: {}, create: { name: r[2] } });
    map.set(r[2], b.id);
  }
  return map;
}

const PRICE_BY_TIER: Record<string, number> = {
  "entrée": 200, "signature": 900, "icône": 2500, "élite": 6000, "royale": 15000,
};

async function ensurePacks(prisma: PrismaClient) {
  const ids = new Map<string, string>();
  for (const b of BOXES) {
    const tierKey = b.tier.trim().toLowerCase();
    const w = DEFAULT_WEIGHTS[tierKey] ?? DEFAULT_WEIGHTS["entrée"];
    const seedPrice = PRICE_BY_TIER[tierKey] ?? 900;
    const p = await prisma.pack.upsert({
      where: { slug: b.slug },
      update: { name: b.name, tier: b.tier, tagline: b.tagline, artKey: b.artKey, rtp: b.rtp, rarityWeights: JSON.stringify(w) },
      create: { slug: b.slug, name: b.name, tier: b.tier, tagline: b.tagline, artKey: b.artKey, rtp: b.rtp, rarityWeights: JSON.stringify(w), priceCents: seedPrice },
    });
    ids.set(b.slug, p.id);
  }
  return ids;
}

async function ensureMembership(prisma: PrismaClient, rows: { slug: string; id: string; eur: number }[], packIds: Map<string, string>) {
  for (const box of BOXES) {
    const pid = packIds.get(box.slug);
    if (!pid) continue;
    const floor = MIN_BY_BOX[box.slug] ?? 0;
    const allowed = (box as typeof box & { categories?: string[] }).categories;
    const productRows = allowed ? await prisma.product.findMany({ where: { id: { in: rows.map((r) => r.id) } }, select: { id: true, category: true } }) : [];
    const categoryById = new Map(productRows.map((p) => [p.id, p.category]));
    for (const r of rows) {
      if (r.eur < floor) continue;
      if (allowed && !allowed.includes(categoryById.get(r.id) ?? "")) continue;
      await prisma.packItem.upsert({
        where: { packId_productId: { packId: pid, productId: r.id } },
        update: {},
        create: { packId: pid, productId: r.id, weight: 1 },
      });
    }
  }
}

/** Ajoute le catalogue complet sans toucher aux comptes ni aux commandes. */
export async function runTopUp(prisma: PrismaClient) {
  const rows = allRows();
  const brands = await ensureBrands(prisma, rows);
  const img = picker();
  const made: { slug: string; id: string; eur: number }[] = [];

  for (const [slug, name, brand, cat, eur, stock, url] of rows) {
    const imageKeys = img(slug, cat, url);
    const p = await prisma.product.upsert({
      where: { slug },
      update: { name, category: cat, priceCents: Math.max(1, Math.round(eur * 100)), rarity: rarityFor(eur), imageKeys },
      create: {
        slug, name, category: cat, condition: "Neuf", rarity: rarityFor(eur),
        priceCents: Math.max(1, Math.round(eur * 100)), costCents: Math.max(1, Math.round(eur * 62)),
        stock, imageKeys, brandId: brands.get(brand)!,
      },
    });
    made.push({ slug, id: p.id, eur });
  }

  const packIds = await ensurePacks(prisma);
  await ensureMembership(prisma, made, packIds);
  return { products: made.length, packs: BOXES.length };
}

/** Reconstruction complète : efface tout et recrée. */
export async function runSeed(prisma: PrismaClient) {
  await prisma.shipment.deleteMany();
  await prisma.listing.deleteMany();
  await prisma.item.deleteMany();
  await prisma.order.deleteMany();
  await prisma.packItem.deleteMany();
  await prisma.pack.deleteMany();
  await prisma.product.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.user.deleteMany();

  const admin = await prisma.user.create({
    data: { email: "admin@maison-rips.fr", name: "Bureau", passwordHash: hash("maison-rips"), role: "ADMIN", balanceCents: 500000 },
  });

  await prisma.user.create({
    data: {
      email: "client@maison-rips.fr", name: "Camille Aubert", passwordHash: hash("demonstration"), balanceCents: 60000,
      transactions: { create: { type: "CREDIT", amountCents: 60000, note: "Crédit de bienvenue" } },
    },
  });

  const rows = allRows();
  const brands = await ensureBrands(prisma, rows);
  const img = picker();
  const made: { slug: string; id: string; eur: number }[] = [];

  for (const [slug, name, brand, cat, eur, stock, url] of rows) {
    const p = await prisma.product.create({
      data: {
        slug, name, category: cat, condition: "Neuf", rarity: rarityFor(eur),
        priceCents: Math.max(1, Math.round(eur * 100)), costCents: Math.max(1, Math.round(eur * 62)),
        stock, imageKeys: img(slug, cat, url), brandId: brands.get(brand)!,
      },
    });
    made.push({ slug, id: p.id, eur });
  }

  const packIds = await ensurePacks(prisma);
  await ensureMembership(prisma, made, packIds);

  for (const slug of ["melange-sweater", "gta-6-ps5", "nerf-takedown"]) {
    const product = await prisma.product.findUnique({ where: { slug } });
    if (product) {
      await prisma.listing.create({
        data: { productId: product.id, sellerId: admin.id, priceCents: Math.round(product.priceCents * 0.88) },
      });
    }
  }

  return { products: made.length, packs: BOXES.length };
}
