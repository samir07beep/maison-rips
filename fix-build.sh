#!/usr/bin/env bash
set -uo pipefail
ROOT="$(pwd)"
cd "$ROOT"

echo "── 1. Appliquer remet le prix en auto"
for T in "." "maison-rips"; do
  [ -f "$ROOT/$T/package.json" ] || continue
  ( cd "$ROOT/$T"
python3 - <<'PY'
import pathlib
p = pathlib.Path("app/actions.ts"); t = p.read_text()
old = "data: { rtp: rtp > 0 && rtp < 1 ? rtp : 0.6, active, rarityWeights: JSON.stringify(weights) },"
new = "data: { rtp: rtp > 0 && rtp < 1 ? rtp : 0.6, active, rarityWeights: JSON.stringify(weights), priceOverrideCents: null },"
if new in t: print("  = déjà")
elif old in t: p.write_text(t.replace(old, new, 1)); print("  ✓ RTP/poids efface le prix forcé")
else: print("  · motif absent")
PY

python3 - <<'PY'
import pathlib
p = pathlib.Path("app/admin/page.tsx"); t = p.read_text()
if "Effacer le prix forcé" in t: print("  = libellé déjà clair")
else:
    t = t.replace('<button formAction={clearPriceOverrideAction} className="pill">auto</button>',
                  '<button formAction={clearPriceOverrideAction} className="pill">Effacer le prix forcé</button>', 1)
    t = t.replace('<span className="label">Prix forcé €</span>',
                  '<span className="label">Prix forcé € (vide = auto)</span>', 1)
    p.write_text(t); print("  ✓ libellés admin")
PY

python3 - <<'PY'
import pathlib
p = pathlib.Path("app/paquets/[slug]/page.tsx"); t = p.read_text()
if "fixé par le bureau" in t: print("  = note déjà là")
elif 'className="kv-k">Prix</span>' in t:
    t = t.replace('<span className="kv-k">Prix</span><span className="font-semibold">{formatPrice(odds.priceCents, currency)}</span>',
                  '<span className="kv-k">Prix{odds.forced ? " (fixé)" : ""}</span><span className="font-semibold">{formatPrice(odds.priceCents, currency)}</span>', 1)
    p.write_text(t); print("  ✓ mention prix fixé")
PY
  )
done

echo "── 2. Purge des prix forcés en base"
[ -f .env.production ] || vercel env pull .env.production --environment=production --yes >/dev/null
set -a; source .env.production; set +a
node -e '
const { PrismaClient } = require("@prisma/client");
const p = new PrismaClient();
p.pack.updateMany({ data: { priceOverrideCents: null } })
 .then((r) => console.log("  ✓ " + r.count + " palier(s) remis en prix auto"))
 .finally(() => p.$disconnect());
'