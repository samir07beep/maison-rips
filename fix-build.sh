#!/usr/bin/env bash
set -uo pipefail
ROOT="$(pwd)"

for T in "." "maison-rips"; do
  [ -f "$ROOT/$T/package.json" ] || continue
  ( cd "$ROOT/$T"
    w() { mkdir -p "$(dirname "$1")"; cat > "$1"; }
    echo "── $(pwd)"

w tailwind.config.ts <<'F_EOF'
import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#15121A",
        dim: "rgba(21,18,26,0.55)",
        bg: "#FFFFFF",
        gold: "#7C3AED",
        gold2: "#A78BFA",
        line: "rgba(21,18,26,0.10)",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
      },
      keyframes: {
        fadeUp: { "0%": { opacity: "0", transform: "translateY(8px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        marquee: { "0%": { transform: "translateX(0)" }, "100%": { transform: "translateX(-50%)" } },
        glowPulse: { "0%, 100%": { opacity: "0.35" }, "50%": { opacity: "0.8" } },
      },
      animation: {
        fadeUp: "fadeUp .5s ease-out",
        marquee: "marquee 28s linear infinite",
        glowPulse: "glowPulse 3.2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;
F_EOF

w app/globals.css <<'F_EOF'
@tailwind base;
@tailwind components;
@tailwind utilities;

:root { color-scheme: light; }

html { scroll-behavior: smooth; }

body {
  background:
    radial-gradient(900px 460px at 12% -6%, rgba(124,58,237,.10), transparent 62%),
    radial-gradient(700px 500px at 92% 4%, rgba(167,139,250,.14), transparent 60%),
    #FFFFFF;
  color: #15121A;
  -webkit-font-smoothing: antialiased;
}

::selection { background: #7C3AED; color: #fff; }

input, select, textarea {
  @apply w-full rounded-xl border border-line bg-white px-4 py-3 text-[13.5px] text-ink outline-none;
}
input:focus, select:focus, textarea:focus {
  @apply border-gold/60 ring-4 ring-gold/10;
}
input::placeholder, textarea::placeholder { @apply text-ink/35; }

@layer components {
  .btn { @apply inline-flex items-center justify-center gap-2 rounded-full bg-gold px-6 py-3.5 text-[9.5px] font-bold uppercase tracking-[.19em] text-white transition hover:bg-[#6D28D9] hover:shadow-[0_10px_30px_-12px_rgba(124,58,237,.7)] active:scale-[.99]; }
  .btn-ghost { @apply border border-line bg-white text-ink hover:bg-ink/5; }
  .btn-sm { @apply px-4 py-2.5 text-[8.5px]; }
  .btn:disabled { @apply cursor-not-allowed opacity-40; }
  .label { @apply text-[9px] font-semibold uppercase tracking-[.26em] text-ink/40; }
  .label-gold { @apply text-[9px] font-semibold uppercase tracking-[.26em] text-gold; }
  .card { @apply relative overflow-hidden rounded-2xl border border-line bg-white shadow-[0_2px_10px_-4px_rgba(21,18,26,.10)]; }
  .pill { @apply inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-[8px] font-semibold uppercase tracking-[.16em] text-ink/55; }
  .pill-gold { @apply border-gold/35 bg-gold/10 text-gold; }
  .kv { @apply flex justify-between gap-4 border-b border-line py-2.5 text-[12.5px] last:border-0; }
  .kv-k { @apply pt-0.5 text-[8.5px] font-semibold uppercase tracking-[.18em] text-ink/40; }
  .h-display { @apply font-sans font-extrabold uppercase leading-[.92] tracking-[-.045em]; }
  .h-serif { @apply font-serif italic normal-case tracking-[-.02em]; }
}
F_EOF

w components/ProductImage.tsx <<'F_EOF'
"use client";

import { useState } from "react";

export default function ProductImage({
  srcs, alt, brand, className = "",
}: { srcs: string[]; alt: string; brand: string; className?: string }) {
  const [i, setI] = useState(0);
  const dead = i >= srcs.length;

  return (
    <div className={`relative overflow-hidden bg-[#F5F3F7] ${className}`}>
      {!dead && (
        <img src={srcs[i]} alt={alt} loading="lazy" onError={() => setI((v) => v + 1)}
          className="h-full w-full object-contain p-4 transition-transform duration-700 hover:scale-105" />
      )}
      {dead && (
        <div className="absolute inset-0 grid place-items-center font-serif text-2xl italic text-gold/40">
          {brand.slice(0, 2).toUpperCase()}
        </div>
      )}
    </div>
  );
}
F_EOF

# ── bascule des classes sombres vers l'encre ──
for f in $(find app components -name '*.tsx' -not -path '*/admin/*'); do
  sed -i '' \
    -e 's/text-white\//text-ink\//g' \
    -e 's/border-white\//border-line/g' \
    -e 's/bg-white\//bg-ink\//g' \
    -e 's/bg-black\//bg-ink\/85/g' \
    -e 's/text-white"/text-ink"/g' \
    -e 's/text-white /text-ink /g' \
    -e 's/hover:text-ink/hover:text-gold/g' \
    "$f" 2>/dev/null
done

python3 - <<'PY'
import pathlib, re

# badges sur photo : garder le fond sombre et le texte clair
for rel in ["components/PackCard.tsx", "app/marche/page.tsx", "app/collection/page.tsx", "app/produit/[slug]/page.tsx"]:
    p = pathlib.Path(rel)
    if not p.exists(): continue
    t = p.read_text()
    t = t.replace("bg-ink/85 px-2", "bg-ink/85 text-white px-2")
    t = t.replace("bg-ink/85 px-2.5", "bg-ink/85 text-white px-2.5")
    p.write_text(t)

# dégradés sur photo : assombrir légèrement pour lisibilité
p = pathlib.Path("components/PackCard.tsx")
if p.exists():
    t = p.read_text().replace("from-black/10 via-black/60 to-black/95", "from-ink/20 via-ink/55 to-ink/85")
    p.write_text(t)

p = pathlib.Path("app/paquets/[slug]/page.tsx")
if p.exists():
    t = p.read_text().replace("from-black/20 via-black/50 to-black/95", "from-ink/10 via-ink/30 to-ink/70")
    p.write_text(t)

# hero : voile clair
p = pathlib.Path("components/Hero.tsx")
if p.exists():
    t = p.read_text()
    t = t.replace("rgba(10,9,8,.84),rgba(10,9,8,.55)_40%,rgba(10,9,8,.94)", "rgba(255,255,255,.92),rgba(255,255,255,.55)_40%,rgba(255,255,255,.97)")
    t = t.replace("rgba(10,9,8,.96),rgba(10,9,8,.7)_48%,rgba(10,9,8,.35)", "rgba(255,255,255,.97),rgba(255,255,255,.72)_48%,rgba(255,255,255,.35)")
    t = t.replace("bg-black/45", "bg-white/70")
    t = t.replace("border-white/10", "border-line")
    p.write_text(t)

# en-tête et pied
for rel in ["components/Header.tsx", "components/Footer.tsx"]:
    p = pathlib.Path(rel)
    if not p.exists(): continue
    t = p.read_text()
    t = t.replace("bg-bg/80 backdrop-blur-xl", "bg-white/90 backdrop-blur-xl border-line")
    t = t.replace("bg-black/20", "bg-[#FAF9FC]")
    t = t.replace("to-gold/[.045]", "to-gold/[.06]")
    p.write_text(t)
PY
    echo "  ✓ thème clair"
  )
done
echo "Terminé."