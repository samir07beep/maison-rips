import "server-only";
import type { Pack, PackItem, Product, Brand } from "@prisma/client";
import { prisma } from "./db";
import { effectiveWeights, marginPct, MIN_PRICE_CENTS, DEFAULT_RTP } from "./pricing";
import { PRICE_BY_BOX_CENTS, LEGACY_BOX_SETTINGS } from "./hypedrop-clone";

export async function allocate(packId: string) {
  return prisma.$transaction(async (tx) => {
    const pack = await tx.pack.findUnique({ where: { id: packId } });
    const lines = await tx.packItem.findMany({
      where: { packId, product: { stock: { gt: 0 } } },
      include: { product: true },
    });
    if (!lines.length) throw new Error("PACK_EMPTY");

    const cataloguePrice = pack ? (PRICE_BY_BOX_CENTS[pack.slug] ?? LEGACY_BOX_SETTINGS[pack.slug]?.priceCents ?? pack.priceCents) : 599;
    const packPrice = pack?.priceOverrideCents ?? cataloguePrice;
    const weights = calibratedWeights(lines, pack?.rarityWeights ?? "{}", pack?.tier ?? "", packPrice * DEFAULT_RTP);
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

type OddsLine = PackItem & { product: Product & { brand: Brand } };

function calibratedWeights<T extends { weight: number; product: { rarity: string; priceCents: number } }>(lines: T[], weightsJson: string, tier: string, targetEvCents: number) {
  const rawBase = effectiveWeights(lines.map((line) => ({ rarity: line.product.rarity })), weightsJson, tier)
    .map((weight, index) => weight * Math.max(0, lines[index].weight));
  const base = rawBase.some((weight) => weight > 0) ? rawBase : lines.map(() => 1);
  const values = lines.map((line) => Math.max(1, line.product.priceCents));
  if (!lines.length) return base;
  const scale = values.reduce((sum, value) => sum + value, 0) / values.length;
  const meanAt = (exponent: number) => {
    let weightedValue = 0;
    let total = 0;
    for (let i = 0; i < base.length; i++) {
      const weight = base[i] * Math.pow(values[i] / scale, -exponent);
      weightedValue += weight * values[i];
      total += weight;
    }
    return total > 0 ? weightedValue / total : 0;
  };
  const minimum = Math.min(...values);
  const maximum = Math.max(...values);
  if (targetEvCents <= minimum) return base.map((weight, i) => weight * Math.pow(values[i] / scale, -12));
  if (targetEvCents >= maximum) return base.map((weight, i) => weight * Math.pow(values[i] / scale, 12));
  let low = -12;
  let high = 12;
  for (let i = 0; i < 64; i++) {
    const middle = (low + high) / 2;
    if (meanAt(middle) > targetEvCents) low = middle;
    else high = middle;
  }
  const exponent = (low + high) / 2;
  return base.map((weight, i) => weight * Math.pow(values[i] / scale, -exponent));
}
type PackOddsResult = {
  rows: PackOdds[];
  expectedValueCents: number;
  priceCents: number;
  autoPriceCents: number;
  forced: boolean;
  rtp: number;
  marginPct: number;
  payoutChancePct: number;
  jackpot: PackOdds | null;
  liveOutcomes: number;
};

function calculatePackOdds(pack: Pack | null, lines: OddsLine[]): PackOddsResult {
  const live = lines.filter((l) => l.product.stock > 0);
  const configuredPriceCents = pack
    ? (PRICE_BY_BOX_CENTS[pack.slug] ?? LEGACY_BOX_SETTINGS[pack.slug]?.priceCents ?? pack.priceCents)
    : 599;
  const validOverride = pack?.priceOverrideCents != null && pack.priceOverrideCents > MIN_PRICE_CENTS ? pack.priceOverrideCents : null;
  const priceCents = validOverride ?? configuredPriceCents;
  const weights = calibratedWeights(live, pack?.rarityWeights ?? "{}", pack?.tier ?? "", priceCents * DEFAULT_RTP);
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

  const safeRtp = DEFAULT_RTP;
  // A jackpot must be a prize that can actually be won now; exclude exhausted stock.
  const sorted = rows.sort((a, b) => b.priceCents - a.priceCents);
  const liveSorted = sorted.filter((r) => r.stock > 0 && r.probability > 0);
  const payoutChancePct = liveSorted.filter((r) => r.priceCents > priceCents).reduce((a, r) => a + r.probability, 0);

  return {
    rows: sorted,
    expectedValueCents,
    priceCents,
    autoPriceCents: configuredPriceCents,
    forced: validOverride != null,
    rtp: safeRtp * 100,
    marginPct: marginPct(priceCents, expectedValueCents),
    payoutChancePct,
    jackpot: liveSorted[0] ?? null,
    liveOutcomes: live.length,
  };
}

/** Fetch every active pack and its products in two queries instead of N+1 queries. */
export async function packOddsMany(packIds: string[]) {
  if (!packIds.length) return new Map<string, PackOddsResult>();
  const [packs, lines] = await Promise.all([
    prisma.pack.findMany({ where: { id: { in: packIds } } }),
    prisma.packItem.findMany({
      where: { packId: { in: packIds } },
      include: { product: { include: { brand: true } } },
    }),
  ]);
  const grouped = new Map<string, OddsLine[]>();
  for (const line of lines as OddsLine[]) {
    const bucket = grouped.get(line.packId) ?? [];
    bucket.push(line);
    grouped.set(line.packId, bucket);
  }
  return new Map(packs.map((pack) => [pack.id, calculatePackOdds(pack, grouped.get(pack.id) ?? [])]));
}

export async function packOdds(packId: string): Promise<PackOddsResult> {
  const result = await packOddsMany([packId]);
  const odds = result.get(packId);
  if (!odds) throw new Error("PACK_NOT_FOUND");
  return odds;
}
