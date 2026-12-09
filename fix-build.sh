#!/usr/bin/env bash
set -uo pipefail
ROOT="$(pwd)"
for T in "." "maison-rips"; do
  [ -f "$ROOT/$T/package.json" ] || continue
  ( cd "$ROOT/$T"
    echo "── $(pwd)"
cat > tailwind.config.ts <<'F_EOF'
import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#F5F0E8",
        dim: "rgba(245,240,232,0.52)",
        bg: "#0A0908",
        gold: "#C9A961",
        gold2: "#EFDCB0",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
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
    echo "  ✓ tailwind.config.ts"
  )
done
echo "Terminé."