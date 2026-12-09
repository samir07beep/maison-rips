export const MIN_PRICE_CENTS = 500;
export const DEFAULT_RTP = 0.6;

export const RARITY_ORDER = ["COMMUN", "PEU_COMMUN", "RARE", "EPIQUE", "LEGENDAIRE", "MYTHIQUE"] as const;

export const RARITY_LABEL: Record<string, string> = {
  COMMUN: "Commun", PEU_COMMUN: "Peu commun", RARE: "Rare",
  EPIQUE: "Épique", LEGENDAIRE: "Légendaire", MYTHIQUE: "Mythique",
};

export const RARITY_CLASS: Record<string, string> = {
  COMMUN: "border-white/20 text-white/45",
  PEU_COMMUN: "border-emerald-400/40 text-emerald-300",
  RARE: "border-sky-400/45 text-sky-300",
  EPIQUE: "border-violet-400/50 text-violet-300",
  LEGENDAIRE: "border-gold/60 text-gold2",
  MYTHIQUE: "border-rose-400/60 text-rose-300",
};

export function rarityFor(eur: number) {
  if (eur >= 12000) return "MYTHIQUE";
  if (eur >= 6000) return "LEGENDAIRE";
  if (eur >= 2500) return "EPIQUE";
  if (eur >= 900) return "RARE";
  if (eur >= 300) return "PEU_COMMUN";
  return "COMMUN";
}

function roundPrice(cents: number) {
  if (cents < 10000) return Math.round(cents / 500) * 500;
  return Math.round(cents / 1000) * 1000;
}

export function priceFromEv(evCents: number, rtp: number) {
  const r = rtp > 0 && rtp < 1 ? rtp : DEFAULT_RTP;
  return Math.max(MIN_PRICE_CENTS, roundPrice(evCents / r));
}

export function marginPct(priceCents: number, evCents: number) {
  return priceCents > 0 ? (1 - evCents / priceCents) * 100 : 0;
}

/** Poids effectifs : la part de rareté est répartie sur ses lignes. */
export function effectiveWeights(
  rows: { rarity: string }[],
  weightsJson: string,
) {
  let cfg: Record<string, number> = {};
  try { cfg = JSON.parse(weightsJson); } catch {}
  const counts = new Map<string, number>();
  for (const r of rows) counts.set(r.rarity, (counts.get(r.rarity) ?? 0) + 1);
  return rows.map((r) => {
    const share = cfg[r.rarity];
    const n = counts.get(r.rarity) ?? 1;
    return share && share > 0 ? share / n : 0;
  });
}
