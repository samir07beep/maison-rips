#!/usr/bin/env bash
set -uo pipefail
[ -f package.json ] || { echo "✗ Lance depuis la racine du projet."; exit 1; }

B=".fix-backup-$(date +%Y%m%d-%H%M%S)"; mkdir -p "$B"
for f in prisma/schema.prisma .env.example .env tailwind.config.ts components/RevealStage.tsx \
         app/paquets/page.tsx app/page.tsx app/marche/page.tsx app/portefeuille/page.tsx; do
  [ -f "$f" ] && { mkdir -p "$B/$(dirname "$f")"; cp "$f" "$B/$f"; }
done
echo "→ Sauvegarde : $B"

python3 - <<'PY'
import pathlib, re
def edit(rel, fn, label):
    p = pathlib.Path(rel)
    if not p.exists(): print("  · absent", rel); return
    t = p.read_text(); t2 = fn(t)
    if t2 == t: print("  =", label); return
    p.write_text(t2); print("  ✓", label)

DS = 'datasource db {\n  provider  = "postgresql"\n  url       = env("DATABASE_URL")\n  directUrl = env("DIRECT_URL")\n}'
edit("prisma/schema.prisma", lambda t: t if 'directUrl' in t and 'postgresql' in t
     else re.sub(r'datasource\s+db\s*\{[^}]*\}', DS, t, count=1), "schema postgresql")

PG = 'DATABASE_URL="postgresql://user:pass@host/db?sslmode=require"\nDIRECT_URL="postgresql://user:pass@host/db?sslmode=require"'
edit(".env.example", lambda t: t if 'postgresql://' in t
     else re.sub(r'^DATABASE_URL=.*$', lambda m: PG, t, count=1, flags=re.M), ".env.example")
edit(".env", lambda t: t if 'postgresql://' in t or 'file:' not in t
     else re.sub(r'^DATABASE_URL="file:[^"]*"$', lambda m: PG, t, count=1, flags=re.M), ".env")

KF = '''      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        fadeUp: "fadeUp .5s ease-out",
      },
'''
edit("tailwind.config.ts", lambda t: t if 'fadeUp' in t
     else re.sub(r'(      fontFamily: \{[^}]*\},\n)', lambda m: m.group(1) + KF, t, count=1), "keyframes")

edit("components/RevealStage.tsx",
     lambda t: t.replace('animate-[fadeUp_.5s_ease-out]', 'animate-fadeUp'), "animate-fadeUp")

G = lambda m: (f"{m.group(1)}const min = prices.length ? Math.min(...prices) : 0;\n"
               f"{m.group(1)}const max = prices.length ? Math.max(...prices) : 0;\n"
               f"{m.group(1)}return {{ pack: p, min, max,")
for f in ("app/page.tsx", "app/paquets/page.tsx"):
    edit(f, lambda t: t if 'const min = prices.length' in t
         else re.sub(r'( *)return \{ pack: p, min: Math\.min\(\.\.\.prices\), max: Math\.max\(\.\.\.prices\),', G, t, count=1), f"{f} garde")

edit("app/marche/page.tsx", lambda t: t.replace(
    'export default async function MarketPage() {\n  const currency = await getCurrency();',
    'export default async function MarketPage({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {\n  const { erreur } = await searchParams;\n  const currency = await getCurrency();'), "marche params")
edit("app/marche/page.tsx", lambda t: t if 'erreur === "solde"' in t else t.replace(
    "tirée.\n      </p>", "tirée.\n      </p>\n\n      {erreur === \"solde\" && (\n        <p className=\"mt-3 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-[11px]\">\n          Solde insuffisant. <a href=\"/portefeuille\" className=\"underline\">Recharger</a>.\n        </p>\n      )}"), "marche bannière")

edit("app/portefeuille/page.tsx", lambda t: t.replace(
    'export default async function WalletPage() {\n  const user = await currentUser();',
    'export default async function WalletPage({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {\n  const { erreur } = await searchParams;\n  const user = await currentUser();'), "portefeuille params")
edit("app/portefeuille/page.tsx", lambda t: t if 'erreur === "montant"' in t else t.replace(
    "instantanément.</p>", "instantanément.</p>\n\n      {erreur === \"montant\" && (\n        <p className=\"mt-3 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-[11px]\">\n          Montant minimum : 10.\n        </p>\n      )}"), "portefeuille bannière")
PY

grep -q '"server-only"' package.json || npm install server-only --save --silent
rm -f components/ProductCard.tsx

npx prisma format >/dev/null 2>&1
npx prisma validate || { echo "✗ schéma"; exit 1; }
npx prisma generate >/dev/null
npx tsc --noEmit && echo "
✓ Types OK. Sauvegarde : $B" || { echo "
✗ Erreurs de type. Restauration : cp -R $B/. ."; exit 1; }