import "server-only";
import { prisma } from "./db";

/**
 * Tirage pondéré côté serveur, dans une transaction.
 * Seules les lignes en stock participent. La ligne tirée est décrémentée
 * dans la même transaction : deux acheteurs ne peuvent pas obtenir
 * la dernière pièce.
 */
export async function allocate(packId: string) {
  return prisma.$transaction(async (tx) => {
    const lines = await tx.packItem.findMany({
      where: { packId, product: { stock: { gt: 0 } } },
      include: { product: true },
    });
    if (!lines.length) throw new Error("PACK_EMPTY");

    const total = lines.reduce((a, l) => a + l.weight, 0);
    let roll = Math.random() * total;
    let chosen = lines[lines.length - 1];

    for (const line of lines) {
      roll -= line.weight;
      if (roll <= 0) { chosen = line; break; }
    }

    const updated = await tx.product.updateMany({
      where: { id: chosen.productId, stock: { gt: 0 } },
      data: { stock: { decrement: 1 } },
    });
    if (updated.count === 0) throw new Error("RACE_RETRY");

    return chosen.product;
  });
}

export type PackOdds = {
  productId: string;
  name: string;
  brand: string;
  category: string;
  condition: string;
  priceCents: number;
  stock: number;
  probability: number;
};

export async function packOdds(packId: string) {
  const lines = await prisma.packItem.findMany({
    where: { packId },
    include: { product: { include: { brand: true } } },
  });
  const live = lines.filter((l) => l.product.stock > 0);
  const total = live.reduce((a, l) => a + l.weight, 0);

  const rows: PackOdds[] = lines.map((l) => ({
    productId: l.productId,
    name: l.product.name,
    brand: l.product.brand.name,
    category: l.product.category,
    condition: l.product.condition,
    priceCents: l.product.priceCents,
    stock: l.product.stock,
    probability: l.product.stock > 0 && total > 0 ? (l.weight / total) * 100 : 0,
  }));

  const expectedValueCents = total > 0
    ? live.reduce((a, l) => a + (l.weight / total) * l.product.priceCents, 0)
    : 0;

  return {
    rows: rows.sort((a, b) => b.priceCents - a.priceCents),
    expectedValueCents,
    liveOutcomes: live.length,
  };
}
