import { PrismaClient } from "@prisma/client";
const p = new PrismaClient();
const packs = await p.pack.findMany({ orderBy: { tier: "asc" } });
for (const pk of packs) {
  const lines = await p.packItem.findMany({ where: { packId: pk.id }, include: { product: true } });
  const live = lines.filter((l) => l.product.stock > 0);
  let w = {};
  try { w = JSON.parse(pk.rarityWeights); } catch {}
  const counts = {};
  for (const l of live) counts[l.product.rarity] = (counts[l.product.rarity] ?? 0) + 1;
  const weights = live.map((l) => (w[l.product.rarity] ? w[l.product.rarity] / counts[l.product.rarity] : 0));
  const total = weights.reduce((a, b) => a + b, 0);
  const ev = total > 0 ? live.reduce((a, l, i) => a + (weights[i] / total) * l.product.priceCents, 0) : 0;
  const auto = Math.max(500, Math.round((ev / (pk.rtp || 0.6)) / 500) * 500);
  const effective = pk.priceOverrideCents ?? auto;
  console.log(`${pk.tier.padEnd(10)} rtp=${(pk.rtp * 100).toFixed(0)}% override=${pk.priceOverrideCents ?? "—"} auto=${(auto / 100).toFixed(0)}€ FACTURÉ=${(effective / 100).toFixed(0)}€ poids=${total.toFixed(2)}`);
}
await p.$disconnect();
