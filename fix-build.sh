#!/usr/bin/env bash
set -uo pipefail
[ -f package.json ] || { echo "✗ Lance depuis la racine du projet."; exit 1; }

B=".fix-backup-$(date +%Y%m%d-%H%M%S)"; mkdir -p "$B"
for f in lib/pricing.ts prisma/seed-core.ts app/actions.ts components/PackCard.tsx \
         app/page.tsx app/admin/page.tsx app/admin/layout.tsx app/admin/catalogue/page.tsx app/admin/utilisateurs/page.tsx; do
  [ -f "$f" ] && { mkdir -p "$B/$(dirname "$f")"; cp "$f" "$B/$f"; }
done
echo "→ Sauvegarde : $B"
w() { mkdir -p "$(dirname "$1")"; cat > "$1"; }

# ═══════════ 1. ÉCONOMIE RESSERRÉE ═══════════
w lib/pricing.ts <<'F_EOF'
export const MIN_PRICE_CENTS = 500;
export const DEFAULT_RTP = 0.4;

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

python3 - <<'PY'
import pathlib, re
p = pathlib.Path("prisma/seed-core.ts"); t = p.read_text()

# RTP bas
for old, new in [
  ("rtp:0.68", "rtp:0.45"), ("rtp:0.64", "rtp:0.42"), ("rtp:0.60", "rtp:0.38"),
  ("rtp:0.55", "rtp:0.34"), ("rtp:0.50", "rtp:0.30"),
]:
    t = t.replace(old, new)

# poids resserrés : hautes raretés beaucoup plus rares
old_block = re.search(r"const RARITY_WEIGHT[^{]*\{.*?\n\};", t, re.S)
if old_block:
    t = t[:old_block.start()] + '''const RARITY_WEIGHT: Record<string, Record<string, number>> = {
  essentiel: { COMMUN: 100, PEU_COMMUN: 12, RARE: 2, EPIQUE: 0.3, LEGENDAIRE: 0.03, MYTHIQUE: 0.004 },
  signature: { COMMUN: 45, PEU_COMMUN: 55, RARE: 8, EPIQUE: 1.2, LEGENDAIRE: 0.12, MYTHIQUE: 0.01 },
  icone: { COMMUN: 10, PEU_COMMUN: 40, RARE: 30, EPIQUE: 4, LEGENDAIRE: 0.5, MYTHIQUE: 0.04 },
  elite: { COMMUN: 0, PEU_COMMUN: 15, RARE: 40, EPIQUE: 18, LEGENDAIRE: 2.5, MYTHIQUE: 0.2 },
  royale: { COMMUN: 0, PEU_COMMUN: 0, RARE: 25, EPIQUE: 45, LEGENDAIRE: 12, MYTHIQUE: 1.2 },
};''' + t[old_block.end():]
    p.write_text(t); print("  ✓ seed : RTP 30-45 %, hautes raretés rares")
else:
    print("  · RARITY_WEIGHT introuvable")
PY

# ═══════════ 2. CARTE PAQUET ═══════════
w components/PackCard.tsx <<'F_EOF'
import Link from "next/link";
import { formatPrice, type Currency } from "@/lib/format";
import { unsplash } from "@/lib/images";
import { RARITY_CLASS, RARITY_LABEL } from "@/lib/pricing";

type Props = {
  pack: { slug: string; name: string; tier: string; artKey: string };
  priceCents: number;
  evCents: number;
  payoutChancePct: number;
  jackpotRarity: string | null;
  jackpotCents: number;
  live: number;
  currency: Currency;
};

const ART: Record<string, string> = {
  sac: "1584917865442-de89df76afd3",
  montre: "1523170335258-f5ed11844a49",
  acc: "1511499767150-a48a237f0083",
  pret: "1539533018447-63fcce2678e3",
};

export default function PackCard({ pack, priceCents, evCents, payoutChancePct, jackpotRarity, jackpotCents, live, currency }: Props) {
  const multiple = priceCents > 0 ? jackpotCents / priceCents : 0;

  return (
    <article className="group relative overflow-hidden rounded-[20px] border border-white/10 bg-gradient-to-b from-white/[.07] to-black/50 transition duration-300 hover:-translate-y-1.5 hover:border-gold/50 hover:shadow-[0_40px_70px_-40px_#000]">
      <Link href={`/paquets/${pack.slug}`} className="relative block overflow-hidden">
        <div className="relative grid aspect-[1/.9] place-items-center">
          <img src={unsplash(ART[pack.artKey] ?? ART.acc)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50 saturate-75 transition duration-1000 group-hover:scale-110 group-hover:opacity-65" />
          <span className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/60 to-black/95" />

          <span className="absolute left-3 top-3 pill pill-gold">{pack.tier}</span>
          {jackpotRarity && (
            <span className={`absolute right-3 top-3 rounded-full border bg-black/65 px-2.5 py-1 text-[7px] font-bold uppercase tracking-[.16em] backdrop-blur ${RARITY_CLASS[jackpotRarity]}`}>
              {RARITY_LABEL[jackpotRarity]}
            </span>
          )}

          <div className="relative z-10 px-4 text-center">
            <p className="text-[8px] font-bold uppercase tracking-[.3em] text-gold/70">Gain maximal</p>
            <p className="mt-1 text-[26px] font-extrabold leading-none tracking-[-.04em]">
              ×{multiple.toFixed(0)}
            </p>
            <p className="mt-1 text-[9px] uppercase tracking-[.16em] text-white/40">{formatPrice(jackpotCents, currency)}</p>
          </div>

          <div className="absolute inset-x-0 bottom-0 border-t border-white/10 bg-black/70 px-3 py-2 backdrop-blur">
            <p className="text-[10px] font-bold uppercase tracking-[.2em]">{pack.name}</p>
          </div>
        </div>
      </Link>

      <div className="p-3.5">
        <div className="flex items-end justify-between">
          <div>
            <p className="label">Prix du sceau</p>
            <p className="text-lg font-extrabold tracking-[-.03em]">{formatPrice(priceCents, currency)}</p>
          </div>
          <div className="text-right">
            <p className="label">Retour moyen</p>
            <p className="text-[11px] text-white/55">{formatPrice(evCents, currency)}</p>
          </div>
        </div>

        <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-gradient-to-r from-gold/40 to-gold2" style={{ width: `${Math.min(100, payoutChancePct * 2)}%` }} />
        </div>
        <p className="mt-1.5 text-[8.5px] uppercase tracking-[.12em] text-gold">
          {payoutChancePct.toFixed(1)} % de dépasser le prix
        </p>

        <div className="mt-3 flex gap-1.5">
          <Link href={`/paquets/${pack.slug}`} className="btn btn-sm btn-ghost flex-1">Table</Link>
          <Link href={`/paquets/${pack.slug}`} className="btn btn-sm flex-[1.4]">Sceller</Link>
        </div>
        <p className="mt-1.5 text-center text-[8px] uppercase tracking-[.14em] text-white/25">{live} issues ouvertes</p>
      </div>
    </article>
  );
}
F_EOF

# ═══════════ 3. ACCUEIL ═══════════
python3 - <<'PY'
import pathlib
p = pathlib.Path("app/page.tsx"); t = p.read_text()
t = t.replace(
"            <PackCard key={e.pack.id} pack={e.pack} priceCents={e.price} payoutChancePct={e.chance} jackpotRarity={e.rarity} live={e.live} currency={currency} />",
"            <PackCard key={e.pack.id} pack={e.pack} priceCents={e.price} evCents={e.ev} payoutChancePct={e.chance} jackpotRarity={e.rarity} jackpotCents={e.max} live={e.live} currency={currency} />", 1)
t = t.replace("<span className=\"pill pill-gold\">Allocation d'hiver · 2026</span>",
"<span className=\"pill pill-gold\">Cinq paliers · marge publiée</span>", 1)
t = t.replace("""            Luxe.<span className="h-serif block text-gold2">Dévoilé.</span>""",
"""            Sceau.<span className="h-serif block text-gold2">Ouvert.</span>""", 1)
t = t.replace("Découvrez des pièces de créateurs emblématiques. Une révélation à la fois.",
"Des enveloppes closes sur des pièces de créateurs. Prix calculé, cotes publiées, tirage serveur.", 1)
p.write_text(t); print("  ✓ accueil")
PY

echo "  ✓ interface paquets"