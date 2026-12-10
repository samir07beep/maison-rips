import "server-only";
import { prisma } from "./db";
import { effectiveWeights, marginPct, priceFromEv, MIN_PRICE_CENTS } from "./pricing";
import { PRICE_BY_BOX_CENTS, LEGACY_BOX_SETTINGS } from "./hypedrop-clone";

export async function allocate(packId: string) {
  return prisma.$transaction(async (tx) => {
    const pack = await tx.pack.findUnique({ where: { id: packId } });
    const lines = await tx.packItem.findMany({
      where: { packId, product: { stock: { gt: 0 } } },
      include: { product: true },
    });
    if (!lines.length) throw new Error("PACK_EMPTY");

    const weights = effectiveWeights(lines.map((l) => ({ rarity: l.product.rarity })), pack?.rarityWeights ?? "{}", pack?.tier ?? "");
    const total = weights.reduce((a, w) => a + w, 0);
    if (total <= 0) throw new Error("PACK_EMPTY");

    let roll = Math.random() * total;
    let idx = weights.length - 1;
    for (let i = 0; i < weights.length; i++) {
      roll -= weights[i];
      if (roll <= 0) { idx = i; break; }
    }

    const chosen = lines[idx];
    const updated = await tx.product.updateMany({
      where: { id: chosen.productId, stock: { gt: 0 } },
      data: { stock: { decrement: 1 } },
    });
    if (updated.count === 0) throw new Error("RACE_RETRY");
    return chosen.product;
  });
}

export type PackOdds = {
  productId: string; name: string; brand: string; category: string;
  condition: string; rarity: string; priceCents: number; stock: number; probability: number;
};

export async function packOdds(packId: string) {
  const pack = await prisma.pack.findUnique({ where: { id: packId } });
  const lines = await prisma.packItem.findMany({
    where: { packId },
    include: { product: { include: { brand: true } } },
  });

  const live = lines.filter((l) => l.product.stock > 0);
  const weights = effectiveWeights(live.map((l) => ({ rarity: l.product.rarity })), pack?.rarityWeights ?? "{}", pack?.tier ?? "");
  const total = weights.reduce((a, w) => a + w, 0);

  const rows: PackOdds[] = lines.map((l) => {
    const i = live.indexOf(l);
    const w = i >= 0 ? weights[i] : 0;
    return {
      productId: l.productId,
      name: l.product.name,
      brand: l.product.brand.name,
      category: l.product.category,
      condition: l.product.condition,
      rarity: l.product.rarity,
      priceCents: l.product.priceCents,
      stock: l.product.stock,
      probability: total > 0 ? (w / total) * 100 : 0,
    };
  });

  const expectedValueCents = total > 0
    ? live.reduce((a, l, i) => a + (weights[i] / total) * l.product.priceCents, 0)
    : 0;

  const calculatedPriceCents = priceFromEv(expectedValueCents, pack?.rtp ?? 0.6);
  const TIER_PRICE_CENTS: Record<string, number> = { "entrée": 899, "signature": 2499, "icône": 4999, "élite": 9999, "royale": 19999 };
  const configuredPriceCents = pack ? (PRICE_BY_BOX_CENTS[pack.slug] ?? LEGACY_BOX_SETTINGS[pack.slug]?.priceCents ?? TIER_PRICE_CENTS[pack.tier.trim().toLowerCase()]) : undefined;
  const validOverride = pack?.priceOverrideCents != null && pack.priceOverrideCents > MIN_PRICE_CENTS ? pack.priceOverrideCents : null;
  const autoPriceCents = configuredPriceCents ?? Math.max(599, calculatedPriceCents);
  const priceCents = validOverride ?? autoPriceCents;
  const sorted = rows.sort((a, b) => b.priceCents - a.priceCents);
  const payoutChancePct = sorted.filter((r) => r.priceCents > priceCents).reduce((a, r) => a + r.probability, 0);

  return {
    rows: sorted,
    expectedValueCents,
    priceCents,
    autoPriceCents,
    forced: validOverride != null,
    rtp: (pack?.rtp ?? 0.6) * 100,
    marginPct: marginPct(priceCents, expectedValueCents),
    payoutChancePct,
    jackpot: sorted[0] ?? null,
    liveOutcomes: live.length,
  };
}
