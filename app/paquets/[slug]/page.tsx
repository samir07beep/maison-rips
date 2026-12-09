import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrency } from "@/lib/currency";
import { formatPrice } from "@/lib/format";
import { packOdds } from "@/lib/allocation";
import { currentUser } from "@/lib/auth";
import { buyPackAction } from "@/app/actions";
import { unsplash } from "@/lib/images";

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
              <div className="kv"><span className="kv-k">Prix</span><span className="font-semibold">{formatPrice(pack.priceCents, currency)}</span></div>
              <div className="kv"><span className="kv-k">Valeur attendue</span><span className="font-semibold text-gold">{formatPrice(odds.expectedValueCents, currency)}</span></div>
              <div className="kv"><span className="kv-k">Amplitude</span><span>{formatPrice(Math.min(...prices), currency)} – {formatPrice(Math.max(...prices), currency)}</span></div>
              <div className="kv"><span className="kv-k">Issues</span><span>{odds.liveOutcomes} en stock</span></div>
            </div>

            {erreur === "solde" && <p className="mt-3 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-[11px]">Solde insuffisant. <Link href="/portefeuille" className="underline">Recharger</Link>.</p>}
            {erreur === "suspendu" && <p className="mt-3 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-[11px]">Compte suspendu. <Link href="/contact" className="underline">Contacter le bureau</Link>.</p>}
            {erreur === "epuise" && <p className="mt-3 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-[11px]">Allocation épuisée.</p>}

            <form action={buyPackAction} className="mt-4">
              <input type="hidden" name="slug" value={pack.slug} />
              {user ? (
                <button className="btn w-full">Ouvrir pour {formatPrice(pack.priceCents, currency)}</button>
              ) : (
                <Link href="/connexion" className="btn w-full">Se connecter pour ouvrir</Link>
              )}
            </form>
            <p className="mt-2 text-center text-[10px] text-white/30">Tirages définitifs. Stock réservé côté serveur au tirage.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-12">
        <div className="mb-3 flex items-end justify-between border-b border-white/10 pb-2">
          <h2 className="h-display text-xl">Table des <span className="h-serif">probabilités</span></h2>
          <span className="label">{odds.rows.length} lignes</span>
        </div>
        <table className="w-full border-collapse text-[11px]">
          <thead>
            <tr className="border-b border-white/20 text-left text-[7.5px] uppercase tracking-[.18em] text-white/30">
              <th className="py-2">Pièce</th><th>Valeur</th><th>Probabilité</th><th>Stock</th>
            </tr>
          </thead>
          <tbody>
            {odds.rows.map((r) => (
              <tr key={r.productId} className="border-b border-white/10">
                <td className="py-2">{r.brand} — {r.name}<div className="label">{r.category} · {r.condition}</div></td>
                <td className="font-semibold">{formatPrice(r.priceCents, currency)}</td>
                <td className="tabular-nums">{r.probability.toFixed(2)} %</td>
                <td className={`tabular-nums ${r.stock ? "" : "text-white/30"}`}>{r.stock}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-[10.5px] leading-relaxed text-white/30">
          Les probabilités sont des poids proportionnels sur les lignes en stock. Elles évoluent avec l'inventaire.
          Une ligne à zéro est ignorée, jamais retirée.
        </p>
      </section>
    </>
  );
}
