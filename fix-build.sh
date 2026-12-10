#!/usr/bin/env bash
set -uo pipefail
ROOT="$(pwd)"

echo "── 1. repli si rareté inconnue"
for T in "." "maison-rips"; do
  [ -f "$ROOT/$T/package.json" ] || continue
  ( cd "$ROOT/$T"
python3 - <<'PY'
import pathlib
p = pathlib.Path("lib/pricing.ts"); t = p.read_text()
old = """    const share = cfg[r.rarity];
    const n = counts.get(r.rarity) ?? 1;
    return share && share > 0 ? share / n : 0;"""
new = """    const n = counts.get(r.rarity) ?? 1;
    const share = cfg[r.rarity] ?? cfg.COMMUN ?? 1;
    return share > 0 ? share / n : 0;"""
if new in t: print("  = déjà")
elif old in t: p.write_text(t.replace(old, new, 1)); print("  ✓ repli COMMUN")
else: print("  · motif absent")
PY
  )
done

echo "── 2. réparation des données"
[ -f .env.production ] || vercel env pull .env.production --environment=production --yes >/dev/null
set -a; source .env.production; set +a

node -e '
const { PrismaClient } = require("@prisma/client");
const p = new PrismaClient();

const rarityFor = (eur) => eur >= 12000 ? "MYTHIQUE" : eur >= 6000 ? "LEGENDAIRE"
  : eur >= 2500 ? "EPIQUE" : eur >= 900 ? "RARE" : eur >= 300 ? "PEU_COMMUN" : "COMMUN";

const W = {
  "entrée":    { COMMUN: 100, PEU_COMMUN: 12, RARE: 2, EPIQUE: 0.3, LEGENDAIRE: 0.03, MYTHIQUE: 0.004 },
  signature:   { COMMUN: 45, PEU_COMMUN: 55, RARE: 8, EPIQUE: 1.2, LEGENDAIRE: 0.12, MYTHIQUE: 0.01 },
  "icône":     { COMMUN: 10, PEU_COMMUN: 40, RARE: 30, EPIQUE: 4, LEGENDAIRE: 0.5, MYTHIQUE: 0.04 },
  "élite":     { COMMUN: 0, PEU_COMMUN: 15, RARE: 40, EPIQUE: 18, LEGENDAIRE: 2.5, MYTHIQUE: 0.2 },
  royale:      { COMMUN: 0, PEU_COMMUN: 0, RARE: 25, EPIQUE: 45, LEGENDAIRE: 12, MYTHIQUE: 1.2 },
};
const RTP = { "entrée": 0.45, signature: 0.42, "icône": 0.38, "élite": 0.34, royale: 0.30 };

(async () => {
  const prods = await p.product.findMany({ select: { id: true, priceCents: true, rarity: true } });
  let changed = 0;
  for (const x of prods) {
    const r = rarityFor(x.priceCents / 100);
    if (r !== x.rarity) { await p.product.update({ where: { id: x.id }, data: { rarity: r } }); changed++; }
  }
  console.log("  raretés corrigées :", changed);

  const packs = await p.pack.findMany({ orderBy: { tier: "asc" } });
  for (const pk of packs) {
    const k = pk.tier.trim().toLowerCase();
    await p.pack.update({
      where: { id: pk.id },
      data: {
        rarityWeights: JSON.stringify(W[k] ?? W["entrée"]),
        rtp: RTP[k] ?? 0.45,
        priceOverrideCents: null,
      },
    });
  }
  console.log("  poids + RTP réinitialisés :", packs.length, "paliers");

  for (const pk of await p.pack.findMany({ orderBy: { tier: "asc" } })) {
    const lines = await p.packItem.findMany({ where: { packId: pk.id }, include: { product: true } });
    const live = lines.filter((l) => l.product.stock > 0);
    const w = JSON.parse(pk.rarityWeights);
    const counts = {};
    for (const l of live) counts[l.product.rarity] = (counts[l.product.rarity] ?? 0) + 1;
    const ws = live.map((l) => (w[l.product.rarity] ?? w.COMMUN ?? 1) / (counts[l.product.rarity] || 1));
    const total = ws.reduce((a, b) => a + b, 0);
    const ev = total ? live.reduce((a, l, i) => a + (ws[i] / total) * l.product.priceCents, 0) : 0;
    const price = Math.max(500, Math.round((ev / pk.rtp) / 500) * 500);
    console.log(`  ${pk.tier.padEnd(10)} EV=${(ev / 100).toFixed(0)}€ prix=${(price / 100).toFixed(0)}€ marge=${(100 - ev / price * 100).toFixed(0)}% issues=${live.length}`);
  }
})()
  .finally(() => p.$disconnect());
'