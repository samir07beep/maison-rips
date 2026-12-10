import "server-only";
import type { PrismaClient } from "@prisma/client";
import { ITEMS, BOXES, PRICE_BY_BOX_CENTS, LEGACY_BOX_SETTINGS } from "@/lib/hypedrop-clone";
import { DEFAULT_RTP } from "@/lib/pricing";
import { EXTRA } from "@/lib/catalogue-extra";
import { FILLER } from "@/lib/filler";
import { rarityFor } from "@/lib/pricing";
import { syncBoxMemberships } from "@/prisma/seed-core";

type CatalogueRow = [string, string, string, string, number, number, string | null];

export async function addMissingCatalogueProducts(prisma: PrismaClient) {
  const rows: CatalogueRow[] = [];
  const seen = new Set<string>();
  const add = (row: CatalogueRow) => {
    if (seen.has(row[0])) return;
    seen.add(row[0]);
    rows.push(row);
  };

  for (const row of ITEMS) add([row[0], row[1], row[2], row[3], row[4], row[5], row[6] || null]);
  for (const row of EXTRA) add([row[0], row[1], row[2], row[3], row[4], row[5], null]);
  for (const row of FILLER) add([row[0], row[1], row[2], row[3], row[4], row[5], null]);

  let created = 0;
  for (const [slug, name, brandName, category, eur, stock, imageUrl] of rows) {
    const exists = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
    if (exists) continue;

    const brand = await prisma.brand.upsert({
      where: { name: brandName },
      update: {},
      create: { name: brandName },
    });
    const priceCents = Math.max(1, Math.round(eur * 100));
    await prisma.product.create({
      data: {
        slug,
        name,
        category,
        condition: "Neuf",
        rarity: rarityFor(eur),
        priceCents,
        costCents: Math.max(1, Math.round(priceCents * 0.62)),
        stock,
        imageKeys: imageUrl ? JSON.stringify([imageUrl]) : "[]",
        brandId: brand.id,
      },
    });
    created++;
  }

  // Rebuild memberships from curated theme rules without changing existing product prices, images,
  // stock, orders, customer balances or collection items.
  await syncBoxMemberships(prisma);

  for (const box of BOXES) {
    const packPrice = PRICE_BY_BOX_CENTS[box.slug] ?? LEGACY_BOX_SETTINGS[box.slug]?.priceCents;
    if (!packPrice) continue;
    await prisma.pack.updateMany({
      where: { slug: box.slug },
      data: { priceCents: packPrice, priceOverrideCents: null, rtp: DEFAULT_RTP },
    });
  }

  const knownSlugs = BOXES.map((box) => box.slug);
  const disabled = await prisma.pack.updateMany({
    where: { slug: { notIn: knownSlugs } },
    data: { active: false },
  });
  const activeBoxes = await prisma.pack.count({ where: { active: true } });
  return { products: created, boxes: BOXES.length, activeBoxes, disabledBoxes: disabled.count };
}
