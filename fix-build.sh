#!/usr/bin/env bash
set -uo pipefail
ROOT="$(pwd)"
B="$ROOT/.fix-backup-$(date +%Y%m%d-%H%M%S)"; mkdir -p "$B"

for T in "." "maison-rips"; do
  [ -f "$ROOT/$T/package.json" ] || continue
  ( cd "$ROOT/$T"
    mkdir -p "$B/$(basename "$ROOT/$T")/app/paquets/[slug]"
    cp "app/paquets/[slug]/page.tsx" "$B/$(basename "$ROOT/$T")/app/paquets/[slug]/page.tsx" 2>/dev/null || true
    cp app/actions.ts "$B/$(basename "$ROOT/$T")/app/actions.ts" 2>/dev/null || true
    echo "── $(pwd)"

# ── l'achat facture le prix calculé, pas la colonne ──
python3 - <<'PY'
import pathlib, re
p = pathlib.Path("app/actions.ts"); t = p.read_text()
m = re.search(r'export async function buyPackAction[\s\S]*?(?=\nexport async function |\Z)', t)
if not m:
    print("  · buyPackAction introuvable")
else:
    body = m.group(0)
    fixed = body.replace("pack.priceCents", "priceCents")
    if "const priceCents = odds.priceCents;" not in fixed:
        fixed = fixed.replace('if (!pack) redirect("/paquets");',
                              'if (!pack) redirect("/paquets");\n\n  const odds = await packOdds(pack.id);\n  const priceCents = odds.priceCents;', 1)
    if fixed != body:
        p.write_text(t[:m.start()] + fixed + t[m.end():]); print("  ✓ achat : prix calculé")
    else:
        print("  = achat déjà correct")
PY

# ── page de détail ──
cat > "app/paquets/[slug]/page.tsx" <<'F_EOF'
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrency } from "@/lib/currency";
import { formatPrice } from "@/lib/format";
import { packOdds } from "@/lib/allocation";
import { currentUser } from "@/lib/auth";
import { buyPackAction } from "@/app/actions";
import { unsplash } from "@/lib/images";
import { RARITY_CLASS, RARITY_LABEL, RARITY_ORDER } from "@/lib/pricing";

const ART: Record<string, string> = {
  sac: "1584917865442-de89df76afd3", montre: "1523170335258-f5ed11844a49",
  acc: "1511499767150-a48a237f0083", pret: "1539533018447-63fcce2678e3",
};

export default async function PackDetail({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ erreur?: string }>;
}) {
  const { slug } = await params;
  const { erreur } = await searchParams;
  const [pack, currency, user] = await Promise.all([
    prisma.pack.findUnique({ where: { slug } }),
    getCurrency(),
    currentUser(),
  ]);
  if (!pack) notFound();

  const odds = await packOdds(pack.id);
  const prices = odds.rows.map((r) => r.priceCents);
  const byRarity = RARITY_ORDER.map((r) => ({
    rarity: r,
    share: odds.rows.filter((x) => x.rarity === r).reduce((a, x) => a + x.probability, 0),
    count: odds.rows.filter((x) => x.rarity === r).length,
  })).filter((x) => x.count > 0);

  return (
    <>
      <section className="mx-auto max-w-6xl px-5 py-9">
        <Link href="/paquets" className="label hover:text-gold">← Toutes les allocations</Link>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div className="relative grid aspect-square place-items-center overflow-hidden rounded-[18px] border border-white/10">
            <img src={unsplash(ART[pack.artKey] ?? ART.acc)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-55" />
            <span className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/50 to-black/95" />
            <span className="relative z-10 text-center">
              <span className="block text-[22px] font-extrabold uppercase tracking-[.06em]">{pack.name}</span>
              <span className="mt-1 block font-serif text-xs italic text-gold2">{pack.tier}</span>
            </span>
          </div>

          <div>
            <span className="pill pill-gold">Collection {pack.tier}</span>
            <h1 className="h-display mt-3 text-3xl">{pack.name}</h1>
            <p className="mt-2 text-[13px] text-white/50">{pack.tagline}</p>

            <div className="mt-4">
              <div className="kv">
                <span className="kv-k">Prix{odds.forced ? " (fixé par le bureau)" : ""}</span>
                <span className="font-semibold">{formatPrice(odds.priceCents, currency)}</span>
              </div>
              <div className="kv"><span className="kv-k">Valeur attendue</span><span className="font-semibold text-gold">{formatPrice(odds.expectedValueCents, currency)}</span></div>
              <div className="kv"><span className="kv-k">Marge maison</span><span>{odds.marginPct.toFixed(0)} %</span></div>
              <div className="kv"><span className="kv-k">Chance de dépasser le prix</span><span className="text-gold">{odds.payoutChancePct.toFixed(1)} %</span></div>
              <div className="kv"><span className="kv-k">Amplitude</span><span>{formatPrice(Math.min(...prices), currency)} – {formatPrice(Math.max(...prices), currency)}</span></div>
              <div className="kv"><span className="kv-k">Issues</span><span>{odds.liveOutcomes} en stock</span></div>
            </div>

            {erreur === "solde" && <p className="mt-3 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-[11px]">Solde insuffisant. <Link href="/portefeuille" className="underline">Recharger</Link>.</p>}
            {erreur === "suspendu" && <p className="mt-3 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-[11px]">Compte suspendu. <Link href="/contact" className="underline">Contacter le bureau</Link>.</p>}
            {erreur === "epuise" && <p className="mt-3 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-[11px]">Allocation épuisée.</p>}

            <form action={buyPackAction} className="mt-4">
              <input type="hidden" name="slug" value={pack.slug} />
              {user
                ? <button className="btn w-full">Ouvrir pour {formatPrice(odds.priceCents, currency)}</button>
                : <Link href="/connexion" className="btn w-full">Se connecter pour ouvrir</Link>}
            </form>
            <p className="mt-2 text-center text-[10px] text-white/30">Prix recalculé sur le stock en direct au moment du débit.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {byRarity.map((r) => (
            <div key={r.rarity} className={`rounded-xl border bg-white/[.03] p-3 text-center ${RARITY_CLASS[r.rarity]}`}>
              <p className="text-[7.5px] font-bold uppercase tracking-[.14em]">{RARITY_LABEL[r.rarity]}</p>
              <p className="mt-1 text-base font-extrabold tabular-nums">{r.share.toFixed(2)} %</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-8">
        <div className="mb-3 flex items-end justify-between border-b border-white/10 pb-2">
          <h2 className="h-display text-xl">Table des <span className="h-serif">probabilités</span></h2>
          <span className="label">{odds.rows.length} lignes</span>
        </div>
        <table className="w-full border-collapse text-[11px]">
          <thead>
            <tr className="border-b border-white/20 text-left text-[7.5px] uppercase tracking-[.18em] text-white/30">
              <th className="py-2">Pièce</th><th>Rareté</th><th>Valeur</th><th>Probabilité</th><th>Stock</th>
            </tr>
          </thead>
          <tbody>
            {odds.rows.map((r) => (
              <tr key={r.productId} className={`border-b border-white/10 ${r.priceCents > odds.priceCents ? "bg-gold/[.04]" : ""}`}>
                <td className="py-2">{r.brand} — {r.name}<div className="label">{r.category} · {r.condition}</div></td>
                <td className={`text-[8px] font-bold uppercase tracking-[.12em] ${RARITY_CLASS[r.rarity]}`}>{RARITY_LABEL[r.rarity]}</td>
                <td className="font-semibold">{formatPrice(r.priceCents, currency)}</td>
                <td className="tabular-nums">{r.probability.toFixed(2)} %</td>
                <td className={`tabular-nums ${r.stock ? "" : "text-white/30"}`}>{r.stock}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-[10.5px] leading-relaxed text-white/30">
          Lignes surlignées : valeur supérieure au prix. Les probabilités sont des poids proportionnels sur les lignes en stock.
        </p>
      </section>
    </>
  );
}
F_EOF
    echo "  ✓ page détail : prix calculé + rareté"
  )
done

echo "── purge des prix forcés"
[ -f .env.production ] || vercel env pull .env.production --environment=production --yes >/dev/null
set -a; source .env.production; set +a
node -e '
const { PrismaClient } = require("@prisma/client");
const p = new PrismaClient();
p.pack.updateMany({ data: { priceOverrideCents: null } }).then(r => console.log("  ✓ " + r.count + " palier(s) en prix auto")).finally(() => p.$disconnect());
'