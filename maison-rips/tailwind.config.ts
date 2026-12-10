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
        line10: "rgba(21,18,26,0.10)",
        line20: "rgba(21,18,26,0.20)",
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
