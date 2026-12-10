import crypto from "crypto";
import fs from "fs";
import path from "path";
import type { PrismaClient } from "@prisma/client";
import { FILLER } from "../lib/filler";
import { EXTRA } from "../lib/catalogue-extra";
import { BOXES, ITEMS, MIN_BY_BOX } from "../lib/hypedrop-clone";
import { DEFAULT_WEIGHTS, rarityFor } from "../lib/pricing";

const IMG: Record<string, string[]> = {
  acc: ["1511499767150-a48a237f0083","1572635196237-14b3f281503f","1611591437281-460bfbe1220a","1599643478518-a784e5dc4c8f"],
  sac: ["1584917865442-de89df76afd3","1548036328-c9fa89d128fa","1594223274512-ad4803739b7c","1591561954557-26941169b49e"],
  montre: ["1523170335258-f5ed11844a49","1524805444758-089113d48a6d","1547996160-81dfa63595aa","1587836374828-4dbafa94cf0e"],
  basket: ["1542291026-7eec264c27ff","1600185365483-26d7a4cc7519","1595950653106-6c9ebd614d3a","1552346154-21d32810aba3"],
  pret: ["1539533018447-63fcce2678e3","1544022613-e87ca75a784a","1608063615781-e2ef8c73d114"],
  casquette: ["1588850561407-ed78c282e89b","1521369909029-2afed882baee"],
  gaming: ["1593305841991-05c297ba4575","1606144042614-b2417e99c4e3","1578303512597-81e6cc155b3e","1606813907291-d86efa9b94db"],
  tech: ["1600294037681-c80b4cb5b434","1544244015-0df4b3ffc6b0","1517336714731-489689fd1ca8","1546435770-a3e426bf472b"],
  cartes: ["1612036782180-6f0b6cd846fe","1606509036992-1e4a6b6c5f9a"],
  figurines: ["1587654780291-39c9404d746b","1599623560574-39d485900c95"],
  vetement: ["1539533018447-63fcce2678e3","1551488831-00ddcb6c6bd3"],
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
