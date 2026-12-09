#!/usr/bin/env bash
set -uo pipefail
ROOT="$(pwd)"
B="$ROOT/.fix-backup-$(date +%Y%m%d-%H%M%S)"; mkdir -p "$B"

for T in "." "maison-rips"; do
  [ -f "$ROOT/$T/package.json" ] || continue
  ( cd "$ROOT/$T"
    for f in lib/filler.ts app/actions.ts components/RevealStage.tsx "app/ouvrir/[id]/page.tsx" app/admin/page.tsx prisma/seed-core.ts; do
      [ -f "$f" ] && { mkdir -p "$B/$(basename "$ROOT/$T")/$(dirname "$f")"; cp "$f" "$B/$(basename "$ROOT/$T")/$f"; }
    done
    w() { mkdir -p "$(dirname "$1")"; cat > "$1"; }
    echo "── $(pwd)"

# ═══════════ PETITES PIÈCES ═══════════
w lib/filler.ts <<'F_EOF'
/** Pièces d'entrée : masses basses qui diluent les gros tirages. */
export const FILLER: [string, string, string, string, number, number][] = [
  ["sticker-logo","Sticker vinyle logo","Nike","Accessoires",4,120],
  ["sticker-set","Lot de 5 stickers","Adidas","Accessoires",6,100],
  ["lacets-premium","Lacets premium 140 cm","New Balance","Accessoires",7,90],
  ["semelles","Semelles confort","Nike","Accessoires",9,80],
  ["chaussettes-run","Chaussettes de running","Nike","Accessoires",11,90],
  ["chaussettes-trio","Lot de 3 chaussettes crew","Adidas","Accessoires",13,85],
  ["chaussettes-logo","Chaussettes à logo","Gucci","Accessoires",55,45],
  ["porte-cles-metal","Porte-clés métal","Prada","Accessoires",48,50],
  ["porte-cles-cuir","Porte-clés cuir grainé","Coach","Accessoires",42,45],
  ["magnet-badge","Badge aimanté","Carhartt","Accessoires",8,70],
  ["gourde-500","Gourde 500 ml","Adidas","Accessoires",14,60],
  ["gourde-inox","Gourde inox 750 ml","Nike","Accessoires",22,50],
  ["mug-logo","Mug céramique logo","Adidas","Accessoires",12,65],
  ["casquette-coton","Casquette coton unie","New Era","Accessoires",19,60],
  ["bonnet-logo","Bonnet à logo brodé","Carhartt","Accessoires",24,55],
  ["bandana","Bandana imprimé","Carhartt","Accessoires",16,60],
  ["ceinture-nylon","Ceinture en nylon","Nike","Accessoires",21,55],
  ["ceinture-cuir-bas","Ceinture cuir simple","Coach","Accessoires",78,40],
  ["portefeuille-nylon","Portefeuille en nylon","Prada","Accessoires",95,35],
  ["porte-cartes-bas","Porte-cartes cuir","Coach","Accessoires",88,38],
  ["pochette-lunettes","Étui à lunettes rigide","Ray-Ban","Accessoires",18,60],
  ["chiffon-microfibre","Chiffon microfibre","Ray-Ban","Accessoires",5,110],
  ["lunettes-lecture","Lunettes de lecture","Ray-Ban","Accessoires",68,30],
  ["lunettes-sport","Lunettes de sport","Adidas","Accessoires",74,28],
  ["echarpe-laine-bas","Écharpe en laine","Burberry","Accessoires",145,26],
  ["gants-cuir","Gants en cuir","Coach","Accessoires",62,34],
  ["tote-coton","Tote bag coton","Adidas","Accessoires",17,70],
  ["sac-banane-nylon","Sac banane en nylon","Prada","Accessoires",185,24],
  ["mini-sac-cuir","Mini pochette cuir","Coach","Accessoires",165,26],
  ["pochette-soie","Pochette de costume en soie","Hermès","Accessoires",130,28],
  ["bracelet-cordon","Bracelet cordon","Hermès","Accessoires",118,30],
  ["bracelet-acier","Bracelet acier fin","Cartier","Accessoires",175,22],
  ["bague-argent","Bague argent","Tiffany & Co.","Accessoires",140,24],
  ["collier-chaine","Collier chaîne fine","Tiffany & Co.","Accessoires",155,22],
  ["boucles-clou","Boucles d'oreilles clou","Cartier","Accessoires",190,20],
  ["sweat-bas","Sweat molleton uni","Carhartt","Prêt-à-porter",88,30],
  ["tee-logo","T-shirt à logo","Adidas","Prêt-à-porter",35,55],
  ["tee-coupe","T-shirt coupe boxy","Nike","Prêt-à-porter",42,45],
  ["short-training","Short d'entraînement","Nike","Prêt-à-porter",48,40],
  ["polo-pique","Polo piqué","Lacoste","Prêt-à-porter",72,32],
  ["chemise-oxford","Chemise Oxford","Ralph Lauren","Prêt-à-porter",110,26],
  ["bonnet-cachemire","Bonnet cachemire","Burberry","Accessoires",195,18],
];
F_EOF

python3 - <<'PY'
import pathlib
p = pathlib.Path("app/actions.ts"); t = p.read_text()
if "topUpCatalogueAction" in t:
    print("  = action présente")
else:
    t = t.rstrip() + '''

export async function topUpCatalogueAction() {
  await logAdmin("catalogue complété", "petites pièces");
  const { FILLER } = await import("@/lib/filler");
  const { rarityFor } = await import("@/lib/pricing");
  const packs = await prisma.pack.findMany({ where: { slug: { in: ["essentiel", "signature", "icone"] } } });

  for (const [slug, name, brand, cat, eur, stock] of FILLER) {
    const b = await prisma.brand.upsert({ where: { name: brand }, update: {}, create: { name: brand } });
    const prod = await prisma.product.upsert({
      where: { slug },
      update: { stock: { increment: 5 } },
      create: {
        slug, name, category: cat, condition: "Neuf", rarity: rarityFor(eur),
        priceCents: Math.round(eur * 100), costCents: Math.round(eur * 100 * 0.62),
        stock, imageKeys: "[]", brandId: b.id,
      },
    });
    for (const pk of packs) {
      if (pk.slug === "icone" && eur < 90) continue;
      await prisma.packItem.upsert({
        where: { packId_productId: { packId: pk.id, productId: prod.id } },
        update: {},
        create: { packId: pk.id, productId: prod.id, weight: 1 },
      });
    }
  }
  revalidatePath("/admin");
  revalidatePath("/paquets");
  redirect("/admin?seed=ok&p=42&k=0");
}
'''
    p.write_text(t); print("  ✓ action de remplissage")

a = pathlib.Path("app/admin/page.tsx"); s = a.read_text()
if "topUpCatalogueAction" not in s:
    import re
    m = re.search(r'import \{([^}]*)\} from "@/app/actions";', s)
    names = [n.strip() for n in m.group(1).split(",") if n.strip()] + ["topUpCatalogueAction"]
    s = s[:m.start()] + "import { " + ", ".join(sorted(names)) + ' } from "@/app/actions";' + s[m.end():]
    s = s.replace('<Link href="/admin/catalogue"',
      '<form action={topUpCatalogueAction}><button className="btn btn-sm btn-ghost">Compléter (petites pièces)</button></form>\n        <Link href="/admin/catalogue"', 1)
    a.write_text(s); print("  ✓ bouton console")

# seed : ajouter les petites pièces au catalogue de base
sd = pathlib.Path("prisma/seed-core.ts"); st = sd.read_text()
if "FILLER" not in st:
    st = st.replace('import type { PrismaClient } from "@prisma/client";',
                    'import type { PrismaClient } from "@prisma/client";\nimport { FILLER } from "../lib/filler";', 1)
    st = st.replace("  const byRarity = new Map<string, string[]>();",
                    "  const byRarity = new Map<string, string[]>();\n  for (const [slug, name, brand, cat, eur, stock] of FILLER) P.push([slug, name, brand, cat, eur, \"Neuf\", \"acc\", stock]);", 1)
    sd.write_text(st); print("  ✓ seed : petites pièces")
PY

# ═══════════ RÉVÉLATION : DÉFILEMENT ═══════════
w components/RevealStage.tsx <<'F_EOF'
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
F_EOF

# ═══════════ PAGE OUVERTURE : BANDEAU ═══════════
python3 - <<'PY'
import pathlib
p = pathlib.Path("app/ouvrir/[id]/page.tsx"); t = p.read_text()
if "reel" in t:
    print("  = bandeau déjà branché")
else:
    t = t.replace('import { candidates } from "@/lib/images";',
                  'import { candidates } from "@/lib/images";\nimport { packOdds } from "@/lib/allocation";', 1)
    t = t.replace("  const currency = await getCurrency();",
'''  const currency = await getCurrency();
  const odds = await packOdds(order.packId);
  const pool = odds.rows.filter((r) => r.stock > 0);
  const pick = () => pool[Math.floor(Math.random() * pool.length)] ?? odds.rows[0];
  const reel = Array.from({ length: 48 }, () => {
    const it = pick();
    return { name: it.name, brand: it.brand, rarity: it.rarity, priceCents: it.priceCents, srcs: candidates("[]") };
  });
  const winnerIndex = 39;
  const winRow = odds.rows.find((r) => r.name === product.name);
  if (winRow) reel[winnerIndex] = { name: winRow.name, brand: winRow.brand, rarity: winRow.rarity, priceCents: winRow.priceCents, srcs: candidates("[]") };''', 1)
    t = t.replace("      currency={currency}\n    />",
                  "      currency={currency}\n      reel={reel}\n      winnerIndex={winnerIndex}\n    />", 1)
    p.write_text(t); print("  ✓ bandeau")
PY
  )
done
echo "Terminé."