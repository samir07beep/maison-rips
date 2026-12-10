import crypto from "crypto";
import fs from "fs";
import path from "path";
import type { PrismaClient } from "@prisma/client";
import { FILLER } from "../lib/filler";
import { EXTRA } from "../lib/catalogue-extra";
import { BOXES, ITEMS, MIN_BY_BOX, PRICE_BY_BOX_CENTS, LEGACY_BOX_SETTINGS, PRODUCT_SLUGS_BY_BOX } from "../lib/hypedrop-clone";
import { DEFAULT_WEIGHTS, rarityFor } from "../lib/pricing";

const IMG: Record<string, string[]> = {
  acc: ["1511499767150-a48a237f0083","1572635196237-14b3f281503f","1611591437281-460bfbe1220a","1599643478518-a784e5dc4c8f"],
  sac: ["1584917865442-de89df76afd3","1548036328-c9fa89d128fa","1594223274512-ad4803739b7c","1591561954557-26941169b49e"],
  montre: ["1523170335258-f5ed11844a49","1524805444758-089113d48a6d","1547996160-81dfa63595aa","1587836374828-4dbafa94cf0e"],
  basket: ["1542291026-7eec264c27ff","1600185365483-26d7a4cc7519","1595950653106-6c9ebd614d3a","1552346154-21d32810aba3"],
  pret: ["1539533018447-63fcce2678e3","1544022613-e87ca75a784a","1608063615781-e2ef8c73d114"],
  casquette: ["1588850561407-ed78c282e89b","1521369909029-2afed882baee"],
};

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
  let cursor = 0;
  return (slug: string, img: string | null) => {
    const own = localFile(slug);
    if (img) return JSON.stringify(own ? [own, img] : [img]);
    return JSON.stringify(own ? [own] : []);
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

const MAX_BY_BOX: Record<string, number> = {
  "daily-essentials": 100,
  "bland": 250,
  "simple-joys": 250,
  "streetwear-drop": 300,
  "street-culture": 300,
  "lifestyle-edit": 300,
};
const CATEGORIES_BY_BOX: Record<string, string[]> = {
  "rivals": ["Cartes"],
  "bland": ["Accessoires", "Accessoire"],
  "simple-joys": ["Vêtement", "Prêt-à-porter"],
  "snow": ["Montres", "Joaillerie"],
  "streetwear-drop": ["Vêtement", "Prêt-à-porter"],
  "timepieces": ["Montres"],
  "leather-atelier": ["Sacs"],
  "tech-gaming": ["Jeu"],
  "daily-essentials": ["Accessoires", "Accessoire"],
  "lifestyle-edit": ["Snack", "Vêtement", "Prêt-à-porter"],
  "street-culture": ["Vêtement", "Prêt-à-porter"],
};
const PRICE_BY_TIER: Record<string, number> = {
  "entrée": 899, "signature": 2499, "icône": 4999, "élite": 9999, "royale": 19999,
};

async function ensurePacks(prisma: PrismaClient) {
  const ids = new Map<string, string>();
  for (const b of BOXES) {
    const tierKey = b.tier.trim().toLowerCase();
    const w = DEFAULT_WEIGHTS[tierKey] ?? DEFAULT_WEIGHTS["entrée"];
    const seedPrice = PRICE_BY_BOX_CENTS[b.slug] ?? LEGACY_BOX_SETTINGS[b.slug]?.priceCents ?? PRICE_BY_TIER[tierKey] ?? 900;
    const p = await prisma.pack.upsert({
      where: { slug: b.slug },
      update: { name: b.name, tier: b.tier, tagline: b.tagline, artKey: `/box-art/${b.slug}.svg`, rtp: b.rtp, rarityWeights: JSON.stringify(w), active: true, priceCents: seedPrice, priceOverrideCents: null },
      create: { slug: b.slug, name: b.name, tier: b.tier, tagline: b.tagline, artKey: `/box-art/${b.slug}.svg`, rtp: b.rtp, rarityWeights: JSON.stringify(w), priceCents: seedPrice },
    });
    ids.set(b.slug, p.id);
  }
  return ids;
}

async function ensureMembership(prisma: PrismaClient, rows: { slug: string; id: string; eur: number; category: string; stock: number }[], packIds: Map<string, string>) {
  for (const box of BOXES) {
    const pid = packIds.get(box.slug);
    if (!pid) continue;
    const floor = MIN_BY_BOX[box.slug] ?? 0;
    const allowedSlugs = PRODUCT_SLUGS_BY_BOX[box.slug];
    const allowedCategories = CATEGORIES_BY_BOX[box.slug] ?? ("categories" in box ? box.categories : []);
    // Explicit slug lists win for narrow themes such as Minecraft; all other boxes
    // require an explicit category allowlist. No unfiltered "all products" fallback.
    const eligible = rows.filter((r) =>
      r.eur >= floor && r.eur <= (MAX_BY_BOX[box.slug] ?? Number.POSITIVE_INFINITY) && (allowedSlugs !== undefined
        ? allowedSlugs.includes(r.slug)
        : allowedCategories.includes(r.category))
    );
    const eligibleIds = eligible.map((r) => r.id);
    if (eligibleIds.length) {
      await prisma.packItem.deleteMany({ where: { packId: pid, productId: { notIn: eligibleIds } } });
    } else {
      await prisma.packItem.deleteMany({ where: { packId: pid } });
    }
    for (const r of eligible) {
      await prisma.packItem.upsert({
        where: { packId_productId: { packId: pid, productId: r.id } },
        update: { weight: 1 },
        create: { packId: pid, productId: r.id, weight: 1 },
      });
    }
    await prisma.pack.update({ where: { id: pid }, data: { active: eligible.some((r) => r.stock > 0) } });
  }
}

async function syncExistingPacks(prisma: PrismaClient) {
  const packs = await prisma.pack.findMany({ select: { id: true, slug: true, tier: true } });
  for (const pack of packs) {
    const tierPrice = PRICE_BY_TIER[pack.tier.trim().toLowerCase()];
    const priceCents = PRICE_BY_BOX_CENTS[pack.slug] ?? LEGACY_BOX_SETTINGS[pack.slug]?.priceCents ?? tierPrice ?? 899;
    await prisma.pack.update({
      where: { id: pack.id },
      data: { priceCents, priceOverrideCents: null, artKey: `/box-art/${pack.slug}.svg` },
    });
  }
}

/** Synchronise uniquement les affectations box/produits, sans modifier prix, images, stocks ou comptes. */
export async function syncBoxMemberships(prisma: PrismaClient) {
  const [products, packs] = await Promise.all([
    prisma.product.findMany({ select: { id: true, slug: true, priceCents: true, category: true, stock: true } }),
    prisma.pack.findMany({ select: { id: true, slug: true } }),
  ]);
  const rows = products.map((p) => ({ slug: p.slug, id: p.id, eur: p.priceCents / 100, category: p.category, stock: p.stock }));
  const packIds = new Map(packs.map((p) => [p.slug, p.id]));
  await ensureMembership(prisma, rows, packIds);
  return { products: products.length, boxes: BOXES.length, activeBoxes: await prisma.pack.count({ where: { active: true } }) };
}

/** Ajoute le catalogue complet sans toucher aux comptes ni aux commandes. */
export async function runTopUp(prisma: PrismaClient) {
  const rows = allRows();
  const brands = await ensureBrands(prisma, rows);
  const img = picker();
  const made: { slug: string; id: string; eur: number; category: string; stock: number }[] = [];

  for (const [slug, name, brand, cat, eur, stock, url] of rows) {
    const imageKeys = img(slug, url);
    const p = await prisma.product.upsert({
      where: { slug },
      update: { name, category: cat, priceCents: Math.max(1, Math.round(eur * 100)), rarity: rarityFor(eur), ...(imageKeys !== "[]" ? { imageKeys } : {}), stock },
      create: {
        slug, name, category: cat, condition: "Neuf", rarity: rarityFor(eur),
        priceCents: Math.max(1, Math.round(eur * 100)), costCents: Math.max(1, Math.round(eur * 62)),
        stock, imageKeys, brandId: brands.get(brand)!,
      },
    });
    made.push({ slug, id: p.id, eur, category: cat, stock });
  }

  const packIds = await ensurePacks(prisma);
  await syncExistingPacks(prisma);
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
  const made: { slug: string; id: string; eur: number; category: string; stock: number }[] = [];

  for (const [slug, name, brand, cat, eur, stock, url] of rows) {
    const p = await prisma.product.create({
      data: {
        slug, name, category: cat, condition: "Neuf", rarity: rarityFor(eur),
        priceCents: Math.max(1, Math.round(eur * 100)), costCents: Math.max(1, Math.round(eur * 62)),
        stock, imageKeys: img(slug, url), brandId: brands.get(brand)!,
      },
    });
    made.push({ slug, id: p.id, eur, category: cat, stock });
  }

  const packIds = await ensurePacks(prisma);
  await syncExistingPacks(prisma);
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
