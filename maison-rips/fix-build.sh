#!/usr/bin/env bash
set -uo pipefail
[ -f package.json ] || { echo "✗ Lance depuis la racine du projet."; exit 1; }

B=".fix-backup-$(date +%Y%m%d-%H%M%S)"; mkdir -p "$B"
for f in prisma/schema.prisma prisma/seed-core.ts lib/allocation.ts lib/pricing.ts lib/effects.ts \
         components/RevealStage.tsx app/admin/page.tsx app/actions.ts "app/paquets/[slug]/page.tsx" app/connexion/page.tsx; do
  [ -f "$f" ] && { mkdir -p "$B/$(dirname "$f")"; cp "$f" "$B/$f"; }
done
echo "→ Sauvegarde : $B"
w() { mkdir -p "$(dirname "$1")"; cat > "$1"; }

# ═══════════ 1. SCHÉMA ═══════════
python3 - <<'PY'
import pathlib
p = pathlib.Path("prisma/schema.prisma"); t = p.read_text()
if "suspended" not in t:
    t = t.replace('  balanceCents Int           @default(0)\n',
                  '  balanceCents Int           @default(0)\n  suspended    Boolean       @default(false)\n', 1)
if "rarityWeights" not in t:
    t = t.replace('  artKey    String\n',
                  '  artKey    String\n  rtp       Float      @default(0.6)\n  rarityWeights String @default("{}")\n', 1)
p.write_text(t); print("  ✓ schéma")
PY

# ═══════════ 2. TARIFICATION ═══════════
w lib/pricing.ts <<'F_EOF'
export const MIN_PRICE_CENTS = 500;
export const DEFAULT_RTP = 0.6;

export const RARITY_ORDER = ["COMMUN", "PEU_COMMUN", "RARE", "EPIQUE", "LEGENDAIRE", "MYTHIQUE"] as const;

export const RARITY_LABEL: Record<string, string> = {
  COMMUN: "Commun", PEU_COMMUN: "Peu commun", RARE: "Rare",
  EPIQUE: "Épique", LEGENDAIRE: "Légendaire", MYTHIQUE: "Mythique",
};

export const RARITY_CLASS: Record<string, string> = {
  COMMUN: "border-white/20 text-white/45",
  PEU_COMMUN: "border-emerald-400/40 text-emerald-300",
  RARE: "border-sky-400/45 text-sky-300",
  EPIQUE: "border-violet-400/50 text-violet-300",
  LEGENDAIRE: "border-gold/60 text-gold2",
  MYTHIQUE: "border-rose-400/60 text-rose-300",
};

export function rarityFor(eur: number) {
  if (eur >= 12000) return "MYTHIQUE";
  if (eur >= 6000) return "LEGENDAIRE";
  if (eur >= 2500) return "EPIQUE";
  if (eur >= 900) return "RARE";
  if (eur >= 300) return "PEU_COMMUN";
  return "COMMUN";
}

function roundPrice(cents: number) {
  if (cents < 10000) return Math.round(cents / 500) * 500;
  return Math.round(cents / 1000) * 1000;
}

export function priceFromEv(evCents: number, rtp: number) {
  const r = rtp > 0 && rtp < 1 ? rtp : DEFAULT_RTP;
  return Math.max(MIN_PRICE_CENTS, roundPrice(evCents / r));
}

export function marginPct(priceCents: number, evCents: number) {
  return priceCents > 0 ? (1 - evCents / priceCents) * 100 : 0;
}

export function effectiveWeights(rows: { rarity: string }[], weightsJson: string) {
  let cfg: Record<string, number> = {};
  try { cfg = JSON.parse(weightsJson); } catch {}
  const counts = new Map<string, number>();
  for (const r of rows) counts.set(r.rarity, (counts.get(r.rarity) ?? 0) + 1);
  return rows.map((r) => {
    const share = cfg[r.rarity];
    const n = counts.get(r.rarity) ?? 1;
    return share && share > 0 ? share / n : 0;
  });
}
F_EOF

# ═══════════ 3. TIRAGE ═══════════
w lib/allocation.ts <<'F_EOF'
import "server-only";
import { prisma } from "./db";
import { effectiveWeights, marginPct, priceFromEv } from "./pricing";

export async function allocate(packId: string) {
  return prisma.$transaction(async (tx) => {
    const pack = await tx.pack.findUnique({ where: { id: packId } });
    const lines = await tx.packItem.findMany({
      where: { packId, product: { stock: { gt: 0 } } },
      include: { product: true },
    });
    if (!lines.length) throw new Error("PACK_EMPTY");

    const weights = effectiveWeights(lines.map((l) => ({ rarity: l.product.rarity })), pack?.rarityWeights ?? "{}");
    const total = weights.reduce((a, w) => a + w, 0);
    if (total <= 0) throw new Error("PACK_EMPTY");

    let roll = Math.random() * total;
    let idx = weights.length - 1;
    for (let i = 0; i < weights.length; i++) {
      roll -= weights[i];
      if (roll <= 0) { idx = i; break; }
    }

    const chosen = lines[idx];
    const updated = await tx.product.updateMany({
      where: { id: chosen.productId, stock: { gt: 0 } },
      data: { stock: { decrement: 1 } },
    });
    if (updated.count === 0) throw new Error("RACE_RETRY");
    return chosen.product;
  });
}

export type PackOdds = {
  productId: string; name: string; brand: string; category: string;
  condition: string; rarity: string; priceCents: number; stock: number; probability: number;
};

export async function packOdds(packId: string) {
  const pack = await prisma.pack.findUnique({ where: { id: packId } });
  const lines = await prisma.packItem.findMany({
    where: { packId },
    include: { product: { include: { brand: true } } },
  });

  const live = lines.filter((l) => l.product.stock > 0);
  const weights = effectiveWeights(live.map((l) => ({ rarity: l.product.rarity })), pack?.rarityWeights ?? "{}");
  const total = weights.reduce((a, w) => a + w, 0);

  const rows: PackOdds[] = lines.map((l) => {
    const i = live.indexOf(l);
    const w = i >= 0 ? weights[i] : 0;
    return {
      productId: l.productId,
      name: l.product.name,
      brand: l.product.brand.name,
      category: l.product.category,
      condition: l.product.condition,
      rarity: l.product.rarity,
      priceCents: l.product.priceCents,
      stock: l.product.stock,
      probability: total > 0 ? (w / total) * 100 : 0,
    };
  });

  const expectedValueCents = total > 0
    ? live.reduce((a, l, i) => a + (weights[i] / total) * l.product.priceCents, 0)
    : 0;

  const priceCents = priceFromEv(expectedValueCents, pack?.rtp ?? 0.6);
  const sorted = rows.sort((a, b) => b.priceCents - a.priceCents);
  const payoutChancePct = sorted.filter((r) => r.priceCents > priceCents).reduce((a, r) => a + r.probability, 0);

  return {
    rows: sorted,
    expectedValueCents,
    priceCents,
    rtp: (pack?.rtp ?? 0.6) * 100,
    marginPct: marginPct(priceCents, expectedValueCents),
    payoutChancePct,
    jackpot: sorted[0] ?? null,
    liveOutcomes: live.length,
  };
}
F_EOF

# ═══════════ 4. EFFETS ═══════════
w lib/effects.ts <<'F_EOF'
export const INTENSITY: Record<string, number> = {
  COMMUN: 0, PEU_COMMUN: 1, RARE: 2, EPIQUE: 3, LEGENDAIRE: 4, MYTHIQUE: 5,
};

export const GLOW: Record<string, string> = {
  COMMUN: "shadow-[0_40px_80px_-40px_#000]",
  PEU_COMMUN: "shadow-[0_40px_90px_-40px_#000,0_0_50px_-18px_rgba(52,211,153,.5)]",
  RARE: "shadow-[0_40px_90px_-40px_#000,0_0_60px_-16px_rgba(56,189,248,.6)]",
  EPIQUE: "shadow-[0_40px_100px_-40px_#000,0_0_80px_-14px_rgba(167,139,250,.7)]",
  LEGENDAIRE: "shadow-[0_40px_110px_-40px_#000,0_0_100px_-10px_rgba(201,169,97,.8)]",
  MYTHIQUE: "shadow-[0_40px_120px_-40px_#000,0_0_120px_-8px_rgba(251,113,133,.85)]",
};

export const SPARKS: Record<string, number> = {
  COMMUN: 8, PEU_COMMUN: 14, RARE: 22, EPIQUE: 34, LEGENDAIRE: 48, MYTHIQUE: 64,
};
F_EOF

# ═══════════ 5. SEED : RTP + POIDS ═══════════
python3 - <<'PY'
import pathlib
p = pathlib.Path("prisma/seed-core.ts"); t = p.read_text()
if "rtp:" in t:
    print("  = seed déjà à jour")
else:
    for slug, rtp in [("essentiel",0.68),("signature",0.64),("icone",0.60),("elite",0.55),("royale",0.50)]:
        t = t.replace(f'artKey:"acc" }},', f'artKey:"acc", rtp:{rtp} }},') if slug=="essentiel" else t
    t = t.replace('tagline:"Le ticket d\'entrée. Casquettes, souliers et petite maroquinerie.", artKey:"acc" },',
                  'tagline:"Le ticket d\'entrée. Casquettes, souliers et petite maroquinerie.", artKey:"acc", rtp:0.68 },')
    t = t.replace('tagline:"Le palier qui compte. Baskets premium, ceintures, maroquinerie.", artKey:"pret" },',
                  'tagline:"Le palier qui compte. Baskets premium, ceintures, maroquinerie.", artKey:"pret", rtp:0.64 },')
    t = t.replace('tagline:"Sacs structurés, soie et acier. La maison devient sérieuse.", artKey:"sac" },',
                  'tagline:"Sacs structurés, soie et acier. La maison devient sérieuse.", artKey:"sac", rtp:0.60 },')
    t = t.replace('tagline:"Horlogerie et sacs icônes. Le palier des pièces qui se gardent.", artKey:"montre" },',
                  'tagline:"Horlogerie et sacs icônes. Le palier des pièces qui se gardent.", artKey:"montre", rtp:0.55 },')
    t = t.replace('tagline:"Birkin, Nautilus, Royal Oak. Allocations à l\'unité.", artKey:"montre" },',
                  'tagline:"Birkin, Nautilus, Royal Oak. Allocations à l\'unité.", artKey:"montre", rtp:0.50 },')
    t = t.replace("priceCents: 0, artKey: pack.artKey, items: { create: items },",
                  "priceCents: 0, artKey: pack.artKey, rtp: pack.rtp, rarityWeights: JSON.stringify(weights), items: { create: items },")
    p.write_text(t); print("  ✓ seed : rtp + poids")
PY

# ═══════════ 6. RÉVÉLATION ═══════════
w components/RevealStage.tsx <<'F_EOF'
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
F_EOF

# ═══════════ 7. ACTIONS ═══════════
python3 - <<'PY'
import pathlib
p = pathlib.Path("app/actions.ts"); t = p.read_text()

if "requireAdmin" not in t:
    t = t.replace("const EUR = (c: number) => c;",
"""const EUR = (c: number) => c;

async function requireAdmin() {
  const u = await currentUser();
  if (u?.role !== "ADMIN") redirect("/admin");
  return u;
}""", 1)

t = t.replace('  await createSession(user.id);\n  redirect("/compte");',
              '  if (user.suspended) redirect("/connexion?erreur=suspendu");\n  await createSession(user.id);\n  redirect("/compte");', 1)

t = t.replace('  if (user.balanceCents < priceCents) redirect(`/paquets/${slug}?erreur=solde`);',
              '  if (user.suspended) redirect(`/paquets/${slug}?erreur=suspendu`);\n  if (user.balanceCents < priceCents) redirect(`/paquets/${slug}?erreur=solde`);', 1)

if "setPackEconomyAction" not in t:
    t = t.rstrip() + '''

export async function setPackEconomyAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("packId"));
  const rtp = Number(formData.get("rtp")) / 100;
  const active = formData.get("active") === "1";

  const weights: Record<string, number> = {};
  for (const r of ["COMMUN", "PEU_COMMUN", "RARE", "EPIQUE", "LEGENDAIRE", "MYTHIQUE"]) {
    const v = Number(formData.get(`w_${r}`));
    if (Number.isFinite(v) && v > 0) weights[r] = v;
  }

  await prisma.pack.update({
    where: { id },
    data: { rtp: rtp > 0 && rtp < 1 ? rtp : 0.6, active, rarityWeights: JSON.stringify(weights) },
  });
  revalidatePath("/admin");
  revalidatePath("/paquets");
}

export async function adjustBalanceAction(formData: FormData) {
  await requireAdmin();
  const userId = String(formData.get("userId"));
  const cents = Math.round(Number(formData.get("amount")) * 100);
  if (!cents) redirect("/admin");
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { balanceCents: { increment: cents } } }),
    prisma.transaction.create({
      data: { userId, type: cents > 0 ? "CREDIT" : "DEBIT", amountCents: Math.abs(cents), note: "Ajustement bureau" },
    }),
  ]);
  revalidatePath("/admin");
}

export async function toggleSuspendAction(formData: FormData) {
  await requireAdmin();
  const userId = String(formData.get("userId"));
  const u = await prisma.user.findUnique({ where: { id: userId } });
  if (!u || u.role === "ADMIN") redirect("/admin");
  await prisma.user.update({ where: { id: userId }, data: { suspended: !u.suspended } });
  revalidatePath("/admin");
}

export async function toggleRoleAction(formData: FormData) {
  await requireAdmin();
  const userId = String(formData.get("userId"));
  const u = await prisma.user.findUnique({ where: { id: userId } });
  if (!u) redirect("/admin");
  await prisma.user.update({ where: { id: userId }, data: { role: u.role === "ADMIN" ? "USER" : "ADMIN" } });
  revalidatePath("/admin");
}
'''
p.write_text(t); print("  ✓ actions")
PY

# ═══════════ 8. PAGES ═══════════
python3 - <<'PY'
import pathlib
q = pathlib.Path("app/paquets/[slug]/page.tsx"); s = q.read_text()
if "suspendu" not in s:
    s = s.replace('{erreur === "epuise" &&',
      '{erreur === "suspendu" && <p className="mt-3 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-[11px]">Compte suspendu. <Link href="/contact" className="underline">Contacter le bureau</Link>.</p>}\n            {erreur === "epuise" &&', 1)
    q.write_text(s); print("  ✓ page paquet")

c = pathlib.Path("app/connexion/page.tsx"); s = c.read_text()
if "suspendu" not in s:
    s = s.replace('erreur === "existe" ? "Cet email est déjà utilisé." :',
                  'erreur === "existe" ? "Cet email est déjà utilisé." : erreur === "suspendu" ? "Compte suspendu par le bureau." :', 1)
    c.write_text(s); print("  ✓ connexion")
PY

# ═══════════ 9. CONSOLE ═══════════
python3 - <<'PY'
import pathlib
p = pathlib.Path("app/admin/page.tsx"); t = p.read_text()

t = t.replace('import { dispatchAction, seedAction, updatePackAction, updateStockAction } from "@/app/actions";',
'import { adjustBalanceAction, dispatchAction, seedAction, setPackEconomyAction, toggleRoleAction, toggleSuspendAction, updateStockAction } from "@/app/actions";', 1)
t = t.replace('import { packOdds } from "@/lib/allocation";',
'import { packOdds } from "@/lib/allocation";\nimport { RARITY_LABEL, RARITY_ORDER } from "@/lib/pricing";', 1)

start = t.find('      <h2 className="h-display mt-8 border-b border-white/10 pb-2 text-lg">Allocations</h2>')
end = t.find('      <h2 className="h-display mt-8 border-b border-white/10 pb-2 text-lg">Inventaire</h2>')

if start > 0 and end > start:
    bloc = '''      <h2 className="h-display mt-8 border-b border-white/10 pb-2 text-lg">Économie</h2>
      <p className="mt-2 text-[10.5px] text-white/35">Le RTP fixe la marge : prix = espérance ÷ RTP. Les poids pilotent la distribution.</p>
      <div className="mt-3 space-y-2">
        {packs.map((p, idx) => {
          const odds = oddsByPack[idx];
          let w: Record<string, number> = {};
          try { w = JSON.parse(p.rarityWeights); } catch {}
          return (
            <div key={p.id} className="rounded-xl border border-gold/25 bg-gold/[.045] p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="label-gold">{p.tier}</p>
                  <p className="font-semibold">{p.name}</p>
                </div>
                <div className="text-right text-[11px]">
                  <p className="label">Prix · marge</p>
                  <p className={odds.marginPct < 30 ? "text-rose-300" : ""}>{formatPrice(odds.priceCents, currency)} · {odds.marginPct.toFixed(0)} %</p>
                </div>
              </div>
              <form action={setPackEconomyAction} className="mt-2.5">
                <input type="hidden" name="packId" value={p.id} />
                <div className="flex flex-wrap items-end gap-2">
                  <label className="block">
                    <span className="label">RTP %</span>
                    <input name="rtp" type="number" step="1" min="30" max="95" defaultValue={(p.rtp * 100).toFixed(0)} className="mt-1 w-16 px-2 py-1" />
                  </label>
                  {RARITY_ORDER.map((r) => (
                    <label key={r} className="block">
                      <span className="label">{RARITY_LABEL[r]}</span>
                      <input name={`w_${r}`} type="number" step="0.01" min="0" defaultValue={w[r] ?? 0} className="mt-1 w-16 px-2 py-1" />
                    </label>
                  ))}
                  <label className="flex items-center gap-1.5 pb-2 text-[10px] text-white/50">
                    <input type="checkbox" name="active" value="1" defaultChecked={p.active} className="h-3 w-3" />
                    active
                  </label>
                  <button className="btn btn-sm">Appliquer</button>
                </div>
              </form>
              <p className="mt-1.5 text-[10px] text-white/35">
                Espérance {formatPrice(odds.expectedValueCents, currency)} · chance de dépasser {odds.payoutChancePct.toFixed(1)} %
              </p>
            </div>
          );
        })}
      </div>

      <h2 className="h-display mt-8 border-b border-white/10 pb-2 text-lg">Clients</h2>
      <table className="mt-2 w-full border-collapse text-[11px]">
        <thead><tr className="border-b border-white/20 text-left text-[7.5px] uppercase tracking-[.18em] text-white/30">
          <th className="py-2">Compte</th><th>Solde</th><th>Rôle</th><th>Statut</th><th>Ajuster</th></tr></thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="border-b border-white/10">
              <td className="py-1.5">{u.name}<div className="label">{u.email}</div></td>
              <td className="tabular-nums">{formatPrice(u.balanceCents, currency)}</td>
              <td>
                <form action={toggleRoleAction}>
                  <input type="hidden" name="userId" value={u.id} />
                  <button className="pill">{u.role}</button>
                </form>
              </td>
              <td>{u.suspended ? <span className="pill border-rose-400/40 text-rose-300">suspendu</span> : <span className="pill">actif</span>}</td>
              <td>
                <div className="flex flex-wrap items-center gap-1">
                  <form action={adjustBalanceAction} className="flex gap-1">
                    <input type="hidden" name="userId" value={u.id} />
                    <input name="amount" type="number" step="0.01" placeholder="±€" className="w-20 px-2 py-1" />
                    <button className="btn btn-sm btn-ghost">OK</button>
                  </form>
                  {u.role !== "ADMIN" && (
                    <form action={toggleSuspendAction}>
                      <input type="hidden" name="userId" value={u.id} />
                      <button className="pill">{u.suspended ? "réactiver" : "suspendre"}</button>
                    </form>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

'''
    t = t[:start] + bloc + t[end:]

t = t.replace("  const [packs, products, shipments, tx, items] = await Promise.all([",
              "  const [packs, products, shipments, tx, items, users] = await Promise.all([", 1)
t = t.replace('    prisma.item.findMany(),\n  ]);',
              '    prisma.item.findMany(),\n    prisma.user.findMany({ orderBy: { createdAt: "desc" }, take: 60 }),\n  ]);', 1)

p.write_text(t); print("  ✓ console : économie + clients")
PY

echo
echo "Terminé. Sauvegarde : $B"
echo "Commit dans GitHub Desktop → Push → puis « Régénérer » sur /admin."