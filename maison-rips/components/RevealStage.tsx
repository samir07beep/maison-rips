"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import ProductImage from "./ProductImage";
import { claimAction } from "@/app/actions";
import { formatPrice } from "@/lib/format";
import { GLOW, INTENSITY, SPARKS } from "@/lib/effects";
import { RARITY_CLASS, RARITY_LABEL } from "@/lib/pricing";

type Props = {
  orderId: string;
  packName: string;
  product: { name: string; brand: string; category: string; condition: string; priceCents: number; imageKeys: string; rarity: string };
  srcs: string[];
  packPriceCents: number;
  buybackCents: number;
  currency: string;
};

export default function RevealStage(p: Props) {
  const [phase, setPhase] = useState<"idle" | "shake" | "burst" | "reveal">("idle");
  const [muted, setMuted] = useState(false);
  const ctx = useRef<AudioContext | null>(null);

  const intensity = INTENSITY[p.product.rarity] ?? 0;
  const sparks = useMemo(
    () => Array.from({ length: SPARKS[p.product.rarity] ?? 8 }, (_, i) => ({
      id: i,
      angle: Math.random() * Math.PI * 2,
      dist: 90 + Math.random() * (120 + intensity * 40),
      delay: Math.random() * 0.35,
      size: 2 + Math.random() * (2 + intensity),
    })),
    [p.product.rarity, intensity]
  );

  const tone = useCallback((freq: number, dur: number, type: OscillatorType = "sine", gain = 0.06) => {
    if (muted) return;
    try {
      ctx.current ??= new AudioContext();
      const c = ctx.current;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.setValueAtTime(gain, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
      o.connect(g).connect(c.destination);
      o.start();
      o.stop(c.currentTime + dur);
    } catch {}
  }, [muted]);

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    setPhase("shake");
    for (let i = 0; i < 7; i++) timers.push(setTimeout(() => tone(180 + i * 40, 0.09, "square", 0.05), i * 210));
    timers.push(setTimeout(() => { setPhase("burst"); tone(90, 0.5, "sawtooth", 0.08); }, 1550));
    timers.push(setTimeout(() => {
      setPhase("reveal");
      if (intensity >= 3) [523, 659, 784, 1047].slice(0, intensity - 1).forEach((f, i) => setTimeout(() => tone(f, 0.5, "triangle", 0.05), i * 90));
      else tone(440, 0.3, "triangle", 0.05);
    }, 2100));
    return () => timers.forEach(clearTimeout);
  }, [intensity, tone]);

  const gain = p.product.priceCents >= p.packPriceCents;

  return (
    <div className="relative flex min-h-[78vh] flex-col items-center justify-center overflow-hidden px-5 py-14">
      <motion.div
        className="pointer-events-none absolute left-1/2 top-[16%] h-80 w-80 -translate-x-1/2 rounded-full bg-gold/25 blur-[80px]"
        animate={{ scale: phase === "idle" ? 1 : [1, 1.25, 1], opacity: [0.5, 0.9, 0.5] }}
        transition={{ duration: 1.4, repeat: Infinity }}
      />
      {intensity >= 2 && (
        <motion.div
          className="pointer-events-none absolute left-1/2 top-1/2 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 opacity-0"
          animate={phase === "reveal" ? { opacity: 0.5, rotate: 360 } : {}}
          transition={{ rotate: { duration: 22, repeat: Infinity, ease: "linear" }, opacity: { duration: 0.6 } }}
          style={{
            background: `conic-gradient(from 0deg, transparent 0deg, rgba(201,169,97,.22) 12deg, transparent 24deg, transparent 60deg, rgba(201,169,97,.16) 72deg, transparent 84deg, transparent 120deg, rgba(201,169,97,.2) 132deg, transparent 144deg, transparent 180deg, rgba(201,169,97,.14) 192deg, transparent 204deg, transparent 240deg, rgba(201,169,97,.18) 252deg, transparent 264deg, transparent 300deg, rgba(201,169,97,.12) 312deg, transparent 324deg)`,
            maskImage: "radial-gradient(circle, black 30%, transparent 72%)",
            WebkitMaskImage: "radial-gradient(circle, black 30%, transparent 72%)",
          }}
        />
      )}

      <button
        onClick={() => setMuted((m) => !m)}
        className="absolute right-4 top-4 z-20 rounded-full border border-white/15 px-3 py-1.5 text-[8px] uppercase tracking-[.18em] text-white/40 hover:text-ink"
      >
        {muted ? "Son off" : "Son on"}
      </button>

      <AnimatePresence mode="wait">
        {phase !== "reveal" && (
          <motion.div key="seal" className="relative z-10 text-center" exit={{ opacity: 0, scale: 0.85 }}>
            <motion.div
              className="relative mx-auto grid h-[196px] w-[150px] place-items-center rounded-[10px] border border-gold/60 bg-gradient-to-br from-gold/15 to-black/85"
              animate={phase === "shake"
                ? { rotate: [0, -2.5, 2.5, -2, 2, -1.5, 1.5, 0], scale: [1, 1.04, 1, 1.06, 1, 1.08, 1] }
                : { scale: [1, 1.18], opacity: [1, 0] }}
              transition={phase === "shake" ? { duration: 1.5, repeat: Infinity } : { duration: 0.5 }}
              style={{ boxShadow: "0 30px 70px -30px #000, 0 0 70px -18px rgba(201,169,97,.65)" }}
            >
              <span className="font-serif text-[13px] italic leading-relaxed tracking-[.1em] text-gold2">
                {p.packName}<br />Scellé
              </span>
              <span className="absolute -bottom-3.5 grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-gold2 to-gold font-serif text-sm italic text-bg">MR</span>
            </motion.div>
            <motion.p className="label mt-8" animate={{ opacity: [0.35, 1, 0.35] }} transition={{ duration: 1.2, repeat: Infinity }}>
              {phase === "shake" ? "Le sceau cède" : "Ouverture"}
            </motion.p>
          </motion.div>
        )}

        {phase === "reveal" && (
          <motion.div key="card" className="relative z-10 w-full max-w-[340px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {sparks.map((s) => (
              <motion.span
                key={s.id}
                className="pointer-events-none absolute left-1/2 top-1/2 rounded-full bg-gold2"
                style={{ width: s.size, height: s.size }}
                initial={{ x: 0, y: 0, opacity: 0 }}
                animate={{ x: Math.cos(s.angle) * s.dist, y: Math.sin(s.angle) * s.dist, opacity: [0, 1, 0], scale: [1, 0.4] }}
                transition={{ duration: 1.1 + Math.random() * 0.5, delay: s.delay, ease: "easeOut" }}
              />
            ))}

            {intensity >= 3 && (
              <motion.div className="pointer-events-none absolute inset-0 -z-10 rounded-[18px] bg-white" initial={{ opacity: 0.75 }} animate={{ opacity: 0 }} transition={{ duration: 0.7 }} />
            )}

            <motion.div
              className={`mx-auto overflow-hidden rounded-[18px] border bg-[#131110] ${RARITY_CLASS[p.product.rarity].split(" ")[0]} ${GLOW[p.product.rarity] ?? ""}`}
              initial={{ rotateY: 90, scale: 0.82 }}
              animate={{ rotateY: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 120, damping: 14, delay: 0.05 }}
            >
              <ProductImage srcs={p.srcs} alt={p.product.name} brand={p.product.brand} className="aspect-square" />
              <div className="border-t border-white/10 bg-gradient-to-b from-gold/[.09] to-transparent p-4 text-center">
                <p className="text-[8px] font-bold uppercase tracking-[.32em] text-gold">{p.product.brand}</p>
                <p className={`mt-1 text-[7.5px] font-bold uppercase tracking-[.24em] ${RARITY_CLASS[p.product.rarity]}`}>
                  {RARITY_LABEL[p.product.rarity]}
                </p>
                <p className="mt-1.5 font-serif text-lg">{p.product.name}</p>
                <p className="mt-1 text-[10.5px] text-white/30">
                  {p.product.category} · {p.product.condition} · estimé {formatPrice(p.product.priceCents, p.currency as never)}
                </p>
              </div>
            </motion.div>

            <motion.div className="mt-5 text-center" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }}>
              <p className="label-gold">{gain ? "Au-dessus du prix" : "En dessous du prix"}</p>
              <motion.p className="mt-1 text-[27px] font-extrabold tracking-[-.04em]" initial={{ scale: 0.7 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 12, delay: 0.6 }}>
                {formatPrice(p.product.priceCents, p.currency as never)}
              </motion.p>
              <p className="mt-1 text-[10.5px] text-white/30">Paquet payé {formatPrice(p.packPriceCents, p.currency as never)}</p>

              <div className="mt-4 grid grid-cols-2 gap-2">
                {[
                  ["KEEP", "Conserver", ""],
                  ["SELL", `Revendre ${formatPrice(p.buybackCents, p.currency as never)}`, "btn-ghost"],
                  ["LIST", "Mettre en vente", "btn-ghost"],
                  ["SHIP", "Expédier", "btn-ghost"],
                ].map(([mode, label, cls]) => (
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
