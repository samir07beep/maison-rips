export const MIN_PRICE_CENTS = 100;
export const DEFAULT_RTP = 0.1;
export const MAX_RTP = 0.1;

export const DEFAULT_WEIGHTS: Record<string, Record<string, number>> = {
  entrée: { COMMUN: 100, PEU_COMMUN: 12, RARE: 2, EPIQUE: 0.3, LEGENDAIRE: 0.03, MYTHIQUE: 0.004 },
  signature: { COMMUN: 45, PEU_COMMUN: 55, RARE: 8, EPIQUE: 1.2, LEGENDAIRE: 0.12, MYTHIQUE: 0.01 },
  icône: { COMMUN: 10, PEU_COMMUN: 40, RARE: 30, EPIQUE: 4, LEGENDAIRE: 0.5, MYTHIQUE: 0.04 },
  élite: { COMMUN: 0, PEU_COMMUN: 15, RARE: 40, EPIQUE: 18, LEGENDAIRE: 2.5, MYTHIQUE: 0.2 },
  royale: { COMMUN: 0, PEU_COMMUN: 0, RARE: 25, EPIQUE: 45, LEGENDAIRE: 12, MYTHIQUE: 1.2 },
};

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
  if (cents < 10000) return Math.round(cents / 100) * 100;
  return Math.round(cents / 1000) * 1000;
}

export function priceFromEv(evCents: number, rtp: number) {
  const r = Number.isFinite(rtp) && rtp > 0 ? Math.min(rtp, MAX_RTP) : DEFAULT_RTP;
  return Math.max(MIN_PRICE_CENTS, roundPrice(evCents / r));
}

export function marginPct(priceCents: number, evCents: number) {
  return priceCents > 0 ? (1 - evCents / priceCents) * 100 : 0;
}

export function effectiveWeights(rows: { rarity: string }[], weightsJson: string, tier = "") {
  let cfg: Record<string, number> = {};
  try { cfg = JSON.parse(weightsJson); } catch {}
  if (!Object.keys(cfg).length) cfg = DEFAULT_WEIGHTS[tier.trim().toLowerCase()] ?? {};
  const counts = new Map<string, number>();
  for (const r of rows) counts.set(r.rarity, (counts.get(r.rarity) ?? 0) + 1);
  return rows.map((r) => {
    const n = counts.get(r.rarity) ?? 1;
    const share = cfg[r.rarity] ?? cfg.COMMUN ?? 1;
    return share > 0 ? share / n : 0;
  });
}
