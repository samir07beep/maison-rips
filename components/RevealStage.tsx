"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { animate, AnimatePresence, motion, useMotionValue } from "framer-motion";
import ProductImage from "./ProductImage";
import { claimAction } from "@/app/actions";
import { formatPrice } from "@/lib/format";
import { GLOW, INTENSITY, SPARKS } from "@/lib/effects";
import { RARITY_CLASS, RARITY_LABEL } from "@/lib/pricing";

type Reel = { name: string; brand: string; rarity: string; priceCents: number; srcs: string[] };

type Props = {
  orderId: string;
  packName: string;
  product: { name: string; brand: string; category: string; condition: string; priceCents: number; imageKeys: string; rarity: string };
  srcs: string[];
  packPriceCents: number;
  buybackCents: number;
  currency: string;
  reel: Reel[];
  winnerIndex: number;
};

const CARD = 104;
const VIEW = 340;

export default function RevealStage(p: Props) {
  const [phase, setPhase] = useState<"spin" | "reveal">("spin");
  const [muted, setMuted] = useState(false);
  const ctx = useRef<AudioContext | null>(null);
  const lastIdx = useRef(0);
  const x = useMotionValue(0);

  const intensity = INTENSITY[p.product.rarity] ?? 0;
  const targetX = -(p.winnerIndex * CARD + CARD / 2 - VIEW / 2);

  const sparks = useMemo(
    () => Array.from({ length: SPARKS[p.product.rarity] ?? 8 }, (_, i) => ({
      id: i, angle: Math.random() * Math.PI * 2,
      dist: 90 + Math.random() * (120 + intensity * 40),
      delay: Math.random() * 0.35, size: 2 + Math.random() * (2 + intensity),
    })),
    [p.product.rarity, intensity]
  );

  const tone = useCallback((freq: number, dur: number, type: OscillatorType = "sine", gain = 0.05) => {
    if (muted) return;
    try {
      ctx.current ??= new AudioContext();
      const c = ctx.current;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(gain, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
      o.connect(g).connect(c.destination);
      o.start(); o.stop(c.currentTime + dur);
    } catch {}
  }, [muted]);

  useEffect(() => {
    const controls = animate(x, targetX, { duration: 4.4, ease: [0.12, 0.74, 0.08, 1] });
    const unsub = x.on("change", (v) => {
      const idx = Math.floor(-v / CARD);
      if (idx !== lastIdx.current) { lastIdx.current = idx; tone(560 + Math.random() * 200, 0.035, "square", 0.03); }
    });
    controls.then(() => {
      setPhase("reveal");
      if (intensity >= 3) [523, 659, 784, 1047].slice(0, intensity - 1).forEach((f, i) => setTimeout(() => tone(f, 0.5, "triangle", 0.05), i * 90));
      else tone(440, 0.3, "triangle", 0.05);
    });
    return () => { controls.stop(); unsub(); };
  }, [x, targetX, intensity, tone]);

  const gain = p.product.priceCents >= p.packPriceCents;

  return (
    <div className="relative flex min-h-[78vh] flex-col items-center justify-center overflow-hidden px-5 py-14">
      <motion.div
        className="pointer-events-none absolute left-1/2 top-[14%] h-80 w-80 -translate-x-1/2 rounded-full bg-gold/20 blur-[80px]"
        animate={{ opacity: [0.4, 0.85, 0.4] }} transition={{ duration: 1.6, repeat: Infinity }}
      />
      <button onClick={() => setMuted((m) => !m)} className="absolute right-4 top-4 z-30 rounded-full border border-white/15 px-3 py-1.5 text-[8px] uppercase tracking-[.18em] text-white/40 hover:text-ink">
        {muted ? "Son off" : "Son on"}
      </button>

      <p className="label mb-4">{phase === "spin" ? `${p.packName} — le sceau cède` : "Ouverture"}</p>

      <div className="relative w-[340px]">
        <div className="pointer-events-none absolute left-1/2 top-0 z-20 h-full w-0.5 -translate-x-1/2 bg-gradient-to-b from-transparent via-gold to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-14 bg-gradient-to-r from-bg to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-14 bg-gradient-to-l from-bg to-transparent" />

        <div className="overflow-hidden rounded-xl border border-white/10 bg-black/40">
          <motion.div className="flex gap-2 py-3" style={{ x }}>
            {p.reel.map((it, i) => (
              <div key={i} className={`w-[96px] shrink-0 overflow-hidden rounded-lg border bg-[#141210] ${RARITY_CLASS[it.rarity].split(" ")[0]}`}>
                <ProductImage srcs={it.srcs} alt={it.name} brand={it.brand} className="h-[74px]" />
                <div className="px-1.5 py-1">
                  <p className="truncate text-[6.5px] uppercase tracking-[.12em] text-white/40">{it.brand}</p>
                  <p className={`text-[7px] font-bold uppercase tracking-[.1em] ${RARITY_CLASS[it.rarity]}`}>{RARITY_LABEL[it.rarity]}</p>
                </div>
              </div>
            ))}
          </motion.div>
        </div>
      </div>

      <AnimatePresence>
        {phase === "reveal" && (
          <motion.div className="relative z-10 mt-8 w-full max-w-[340px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {sparks.map((s) => (
              <motion.span key={s.id} className="pointer-events-none absolute left-1/2 top-0 rounded-full bg-gold2"
                style={{ width: s.size, height: s.size }}
                initial={{ x: 0, y: 0, opacity: 0 }}
                animate={{ x: Math.cos(s.angle) * s.dist, y: Math.sin(s.angle) * s.dist, opacity: [0, 1, 0], scale: [1, 0.4] }}
                transition={{ duration: 1.1, delay: s.delay, ease: "easeOut" }} />
            ))}

            {intensity >= 3 && <motion.div className="pointer-events-none absolute inset-0 -z-10 rounded-[18px] bg-white" initial={{ opacity: 0.7 }} animate={{ opacity: 0 }} transition={{ duration: 0.7 }} />}

            <motion.div
              className={`mx-auto overflow-hidden rounded-[18px] border bg-[#131110] ${RARITY_CLASS[p.product.rarity].split(" ")[0]} ${GLOW[p.product.rarity] ?? ""}`}
              initial={{ scale: 0.88, y: 14 }} animate={{ scale: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 140, damping: 15 }}>
              <ProductImage srcs={p.srcs} alt={p.product.name} brand={p.product.brand} className="aspect-square" />
              <div className="border-t border-white/10 bg-gradient-to-b from-gold/[.09] to-transparent p-4 text-center">
                <p className="text-[8px] font-bold uppercase tracking-[.32em] text-gold">{p.product.brand}</p>
                <p className={`mt-1 text-[7.5px] font-bold uppercase tracking-[.24em] ${RARITY_CLASS[p.product.rarity]}`}>{RARITY_LABEL[p.product.rarity]}</p>
                <p className="mt-1.5 font-serif text-lg">{p.product.name}</p>
                <p className="mt-1 text-[10.5px] text-white/30">{p.product.category} · {p.product.condition} · estimé {formatPrice(p.product.priceCents, p.currency as never)}</p>
              </div>
            </motion.div>

            <motion.div className="mt-5 text-center" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
              <p className="label-gold">{gain ? "Au-dessus du prix" : "En dessous du prix"}</p>
              <p className="mt-1 text-[27px] font-extrabold tracking-[-.04em]">{formatPrice(p.product.priceCents, p.currency as never)}</p>
              <p className="mt-1 text-[10.5px] text-white/30">Paquet payé {formatPrice(p.packPriceCents, p.currency as never)}</p>

              <div className="mt-4 grid grid-cols-2 gap-2">
                {[["KEEP", "Conserver", ""], ["SELL", `Revendre ${formatPrice(p.buybackCents, p.currency as never)}`, "btn-ghost"], ["LIST", "Mettre en vente", "btn-ghost"], ["SHIP", "Expédier", "btn-ghost"]].map(([mode, label, cls]) => (
                  <form key={mode} action={claimAction}>
                    <input type="hidden" name="orderId" value={p.orderId} />
                    <input type="hidden" name="mode" value={mode} />
                    <button className={`btn btn-sm w-full ${cls}`}>{label}</button>
                  </form>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
