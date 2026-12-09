#!/usr/bin/env bash
set -uo pipefail
ROOT="$(pwd)"
B="$ROOT/.fix-backup-$(date +%Y%m%d-%H%M%S)"; mkdir -p "$B"

for T in "." "maison-rips"; do
  [ -f "$ROOT/$T/package.json" ] || continue
  ( cd "$ROOT/$T"
    for f in tailwind.config.ts components/Hero.tsx app/page.tsx; do
      [ -f "$f" ] && { mkdir -p "$B/$(basename "$ROOT/$T")/$(dirname "$f")"; cp "$f" "$B/$(basename "$ROOT/$T")/$f"; }
    done
    w() { mkdir -p "$(dirname "$1")"; cat > "$1"; }
    echo "── $(pwd)"

python3 - <<'PY'
import pathlib
p = pathlib.Path("tailwind.config.ts"); t = p.read_text()
if "marquee" in t:
    print("  = keyframes présentes")
else:
    t = t.replace('''      animation: {
        fadeUp: "fadeUp .5s ease-out",
      },''', '''      animation: {
        fadeUp: "fadeUp .5s ease-out",
        marquee: "marquee 28s linear infinite",
        glowPulse: "glowPulse 3.2s ease-in-out infinite",
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        glowPulse: {
          "0%, 100%": { opacity: "0.35" },
          "50%": { opacity: "0.8" },
        },
      },''', 1)
    t = t.replace('''      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {''', '''      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animationX: {''', 1)
    p.write_text(t); print("  ✓ keyframes marquee")
PY

w components/Hero.tsx <<'F_EOF'
import Link from "next/link";
import ProductImage from "./ProductImage";
import { candidates } from "@/lib/images";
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

  return (
    <section className="relative isolate overflow-hidden border-b border-white/10">
      {/* collage */}
      <div className="absolute inset-0 -z-10">
        <div className="grid h-full grid-cols-2 sm:grid-cols-3">
          {shots.slice(0, 3).map((s, i) => (
            <div key={i} className={`relative ${i === 2 ? "hidden sm:block" : ""} ${i === 1 ? "hidden xs:block" : ""}`}>
              <ProductImage srcs={s.srcs} alt={`${s.brand} ${s.name}`} brand={s.brand} className="h-full w-full" />
            </div>
          ))}
        </div>
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(10,9,8,.82),rgba(10,9,8,.55)_40%,rgba(10,9,8,.92))] sm:bg-[linear-gradient(100deg,rgba(10,9,8,.96),rgba(10,9,8,.7)_48%,rgba(10,9,8,.35))]" />
      </div>

      <div className="mx-auto flex min-h-[560px] max-w-6xl flex-col justify-end px-5 pb-8 pt-16 sm:min-h-[640px] sm:justify-center sm:pb-16">
        <div className="max-w-xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="pill pill-gold">Enveloppes scellées</span>
            <span className="pill border-gold/30 bg-gold/5 text-gold2">cotes publiées</span>
          </div>

          <h1 className="h-display mt-4 text-[clamp(2.4rem,9vw,4.2rem)] leading-[.9]">
            Le sceau<span className="text-gold">.</span>
            <span className="h-serif block text-gold2">tombe.</span>
          </h1>

          <p className="mt-3 max-w-md text-[13px] leading-relaxed text-white/65 sm:text-[14px]">
            Maroquinerie, horlogerie et souliers de créateur dans des enveloppes closes.
            Prix calculé, probabilités intégralement publiées, tirage serveur.
          </p>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center">
            <Link href="/paquets" className="btn w-full sm:w-auto">Ouvrir une enveloppe</Link>
            <Link href="/fonctionnement" className="btn btn-ghost w-full sm:w-auto">Voir les cotes</Link>
          </div>

          <dl className="mt-7 grid max-w-md grid-cols-3 gap-2">
            {[
              ["Ouvertes", opened.toLocaleString("fr-FR")],
              ["Plus gros gain", formatPrice(biggestCents, currency)],
              ["Chance moyenne", `${chancePct.toFixed(1)} %`],
            ].map(([l, v]) => (
              <div key={l} className="rounded-lg border border-white/10 bg-black/45 px-2.5 py-2 backdrop-blur">
                <dt className="text-[6.5px] uppercase tracking-[.16em] text-white/35">{l}</dt>
                <dd className="mt-0.5 truncate text-[12px] font-bold tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* bandeau de gains */}
      {wins.length > 0 && (
        <div className="relative border-t border-white/10 bg-black/60 py-2 backdrop-blur">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-bg to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-bg to-transparent" />
          <div className="flex w-max animate-marquee gap-6 px-4">
            {loop.map((w, i) => (
              <span key={i} className="flex shrink-0 items-center gap-1.5 text-[9px] uppercase tracking-[.14em] text-white/40">
                <span className="text-gold">◆</span>
                {w.brand} {w.name}
                <span className="font-bold text-white/70">{formatPrice(w.priceCents, currency)}</span>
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
import pathlib, re
p = pathlib.Path("app/page.tsx"); t = p.read_text()

if "Hero" in t:
    print("  = hero déjà branché")
else:
    t = t.replace('import ProductImage from "@/components/ProductImage";',
                  'import ProductImage from "@/components/ProductImage";\nimport Hero from "@/components/Hero";', 1)

    t = t.replace("  const [packs, featured, recent] = await Promise.all([",
                  "  const [packs, featured, recent, openedCount, topWin, winFeed] = await Promise.all([", 1)
    t = t.replace("""    prisma.item.findMany({ orderBy: { createdAt: "desc" }, take: 4, include: { product: { include: { brand: true } }, user: true } }),
  ]);""",
"""    prisma.item.findMany({ orderBy: { createdAt: "desc" }, take: 4, include: { product: { include: { brand: true } }, user: true } }),
    prisma.item.count(),
    prisma.product.findFirst({ orderBy: { priceCents: "desc" } }),
    prisma.item.findMany({ orderBy: { createdAt: "desc" }, take: 12, include: { product: { include: { brand: true } } } }),
  ]);""", 1)

    start = t.find('      <section className="relative flex min-h-[540px]')
    end = t.find('      <section className="mx-auto max-w-6xl px-5 py-11">')
    if start < 0 or end < 0:
        raise SystemExit("  · ancre hero introuvable")

    t = t[:start] + '''      <Hero
        shots={featured.map((f) => ({ srcs: candidates(f.imageKeys), brand: f.brand.name, name: f.name, priceCents: f.priceCents }))}
        currency={currency}
        opened={openedCount}
        biggestCents={topWin?.priceCents ?? 0}
        wins={winFeed.map((w) => ({ name: w.product.name, brand: w.product.brand.name, priceCents: w.product.priceCents }))}
        chancePct={enriched.length ? enriched.reduce((a, e) => a + e.payoutChancePct, 0) / enriched.length : 0}
      />

''' + t[end:]
    p.write_text(t); print("  ✓ hero branché")
PY
  )
done
echo "Terminé."