#!/usr/bin/env bash
set -uo pipefail
ROOT="$(pwd)"
B="$ROOT/.fix-backup-$(date +%Y%m%d-%H%M%S)"; mkdir -p "$B"

for T in "." "maison-rips"; do
  [ -f "$ROOT/$T/package.json" ] || continue
  ( cd "$ROOT/$T"
    for f in prisma/seed-core.ts components/Hero.tsx app/page.tsx; do
      [ -f "$f" ] && { mkdir -p "$B/$(basename "$ROOT/$T")/$(dirname "$f")"; cp "$f" "$B/$(basename "$ROOT/$T")/$f"; }
    done
    w() { mkdir -p "$(dirname "$1")"; cat > "$1"; }
    echo "── $(pwd)"

python3 - <<'PY'
import pathlib
p = pathlib.Path("prisma/seed-core.ts")
if not p.exists():
    print("  · seed-core absent"); raise SystemExit
t = p.read_text()

if "PRICE_BY_TIER" in t:
    print("  = prix de départ déjà présents")
else:
    t = t.replace(
'''async function ensurePacks(prisma: PrismaClient) {''',
'''const PRICE_BY_TIER: Record<string, number> = {
  "entrée": 200, "signature": 900, "icône": 2500, "élite": 6000, "royale": 15000,
};

async function ensurePacks(prisma: PrismaClient) {''', 1)

    t = t.replace(
'''    const w = DEFAULT_WEIGHTS[b.tier.trim().toLowerCase()] ?? DEFAULT_WEIGHTS["entrée"];''',
'''    const tierKey = b.tier.trim().toLowerCase();
    const w = DEFAULT_WEIGHTS[tierKey] ?? DEFAULT_WEIGHTS["entrée"];
    const seedPrice = PRICE_BY_TIER[tierKey] ?? 900;''', 1)

    t = t.replace(
'''      update: { name: b.name, tier: b.tier, tagline: b.tagline, artKey: b.artKey, rtp: b.rtp, rarityWeights: JSON.stringify(w), active: true },
      create: { slug: b.slug, name: b.name, tier: b.tier, tagline: b.tagline, artKey: b.artKey, rtp: b.rtp, rarityWeights: JSON.stringify(w) },''',
'''      update: { name: b.name, tier: b.tier, tagline: b.tagline, artKey: b.artKey, rtp: b.rtp, rarityWeights: JSON.stringify(w), active: true, priceCents: seedPrice },
      create: { slug: b.slug, name: b.name, tier: b.tier, tagline: b.tagline, artKey: b.artKey, rtp: b.rtp, rarityWeights: JSON.stringify(w), priceCents: seedPrice },''', 1)

    p.write_text(t)
    print("  ✓ prix de départ par palier")
PY

w components/Hero.tsx <<'F_EOF'
import Link from "next/link";
import ProductImage from "./ProductImage";
import { formatPrice, type Currency } from "@/lib/format";

type Shot = { srcs: string[]; brand: string; name: string; priceCents: number };

type Props = {
  shots: Shot[];
  currency: Currency;
  opened: number;
  biggestCents: number;
  wins: { name: string; brand: string; priceCents: number }[];
  chancePct: number;
};

export default function Hero({ shots, currency, opened, biggestCents, wins, chancePct }: Props) {
  const loop = [...wins, ...wins];
  const [main, ...rest] = shots;

  return (
    <section className="border-b border-line10 bg-white">
      <div className="mx-auto grid max-w-6xl gap-9 px-5 py-11 lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:gap-14 lg:py-16">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="pill pill-gold">Boxes scellées</span>
            <span className="pill">cotes publiées</span>
          </div>

          <h1 className="h-display mt-4 text-[clamp(2.3rem,8vw,3.9rem)] leading-[.9]">
            Le sceau<span className="text-gold">.</span>
            <span className="h-serif block text-gold2">tombe.</span>
          </h1>

          <p className="mt-3 max-w-md text-[13px] leading-relaxed text-ink/60 sm:text-[14px]">
            Maroquinerie, horlogerie et pièces de créateur dans des boxes closes.
            Prix calculé, probabilités publiées, tirage serveur.
          </p>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center">
            <Link href="/paquets" className="btn w-full sm:w-auto">Ouvrir une box</Link>
            <Link href="/fonctionnement" className="btn btn-ghost w-full sm:w-auto">Voir les cotes</Link>
          </div>

          <dl className="mt-7 grid max-w-md grid-cols-3 gap-2">
            {[
              ["Ouvertes", opened.toLocaleString("fr-FR")],
              ["Plus gros gain", formatPrice(biggestCents, currency)],
              ["Chance moyenne", `${chancePct.toFixed(1)} %`],
            ].map(([l, v]) => (
              <div key={l} className="rounded-xl border border-line10 bg-white px-2.5 py-2">
                <dt className="text-[6.5px] uppercase tracking-[.16em] text-ink/35">{l}</dt>
                <dd className="mt-0.5 truncate text-[12px] font-bold tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        {main && (
          <div className="grid grid-cols-2 gap-3">
            <Link href="/paquets" className="col-span-2 group block overflow-hidden rounded-2xl border border-line10 bg-white">
              <ProductImage
                srcs={main.srcs}
                alt={`${main.brand} ${main.name}`}
                brand={main.brand}
                className="h-44 w-full sm:h-56"
              />
              <div className="flex items-center justify-between gap-3 border-t border-line10 px-3 py-2.5">
                <div className="min-w-0">
                  <p className="label">{main.brand}</p>
                  <p className="truncate text-[11.5px] font-medium">{main.name}</p>
                </div>
                <span className="shrink-0 text-[11.5px] font-bold text-gold">{formatPrice(main.priceCents, currency)}</span>
              </div>
            </Link>

            {rest.slice(0, 2).map((s, i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-line10 bg-white">
                <ProductImage srcs={s.srcs} alt={`${s.brand} ${s.name}`} brand={s.brand} className="h-24 w-full sm:h-28" />
                <div className="border-t border-line10 px-2.5 py-2">
                  <p className="truncate text-[9.5px] text-ink/50">{s.brand}</p>
                  <p className="truncate text-[10px] font-semibold text-gold">{formatPrice(s.priceCents, currency)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {wins.length > 0 && (
        <div className="relative overflow-hidden border-t border-line10 bg-white py-2">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-white to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-white to-transparent" />
          <div className="flex w-max animate-marquee gap-6 px-4">
            {loop.map((w, i) => (
              <span key={i} className="flex shrink-0 items-center gap-1.5 text-[9px] uppercase tracking-[.14em] text-ink/40">
                <span className="text-gold">◆</span>
                {w.brand} {w.name}
                <span className="font-bold text-ink/70">{formatPrice(w.priceCents, currency)}</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
F_EOF

python3 - <<'PY'
import pathlib
p = pathlib.Path("app/page.tsx")
if not p.exists():
    print("  · page.tsx absent"); raise SystemExit
t = p.read_text()

t = t.replace('import { candidates, unsplash } from "@/lib/images";', 'import { candidates } from "@/lib/images";', 1)
t = t.replace('const HERO = ["1490481651871-ab68de25d43d", "1441986300917-64674bd600d8", "1483985988355-763728e1935b"];\n\n', "", 1)
t = t.replace('prisma.product.findMany({ where: { priceCents: { gt: 500000 } }, orderBy: { priceCents: "desc" }, take: 3, include: { brand: true } })',
              'prisma.product.findMany({ orderBy: { priceCents: "desc" }, take: 3, include: { brand: true } })', 1)
t = t.replace('border-b border-line10 pb-3', 'border-b border-line10 pb-3')
p.write_text(t)
print("  ✓ page sans Unsplash, visuels du catalogue")
PY
  )
done

echo
echo "Terminé. Backup : $B"
echo "Puis : npm run build && git add -A && git commit -m 'fix pack price + hero clair' && git push"