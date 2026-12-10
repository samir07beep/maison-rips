import "server-only";
import type { PrismaClient } from "@prisma/client";
import { ITEMS } from "@/lib/hypedrop-clone";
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

  // This synchronizes box membership only; existing product prices, images and stock are untouched.
  await syncBoxMemberships(prisma);
  return { products: created };
}
