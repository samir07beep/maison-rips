import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCurrency } from "@/lib/currency";
import { formatPrice } from "@/lib/format";
import { packOdds } from "@/lib/allocation";
import PackCard from "@/components/PackCard";
import ProductImage from "@/components/ProductImage";
import { candidates, unsplash } from "@/lib/images";

const HERO = ["1490481651871-ab68de25d43d", "1441986300917-64674bd600d8", "1483985988355-763728e1935b"];

export default async function Home() {
  const currency = await getCurrency();
  const [packs, featured, recent] = await Promise.all([
    prisma.pack.findMany({ where: { active: true }, take: 3 }),
    prisma.product.findMany({ where: { priceCents: { gt: 500000 } }, orderBy: { priceCents: "desc" }, take: 3, include: { brand: true } }),
    prisma.item.findMany({ orderBy: { createdAt: "desc" }, take: 4, include: { product: { include: { brand: true } }, user: true } }),
  ]);

  const enriched = await Promise.all(
    packs.map(async (p) => {
      const odds = await packOdds(p.id);
      return {
        pack: p,
        priceCents: odds.priceCents,
        evCents: odds.expectedValueCents,
        payoutChancePct: odds.payoutChancePct,
        jackpotRarity: odds.jackpot?.rarity ?? null,
        jackpotCents: odds.jackpot?.priceCents ?? 0,
        live: odds.liveOutcomes,
      };
    })
  );

  return (
    <>
      <section className="relative flex min-h-[540px] items-end overflow-hidden">
        <ProductImage srcs={HERO.map((h) => unsplash(h, 1400))} alt="" brand="MR" className="absolute inset-0" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(10,9,8,.6),rgba(10,9,8,.2)_32%,rgba(10,9,8,.8)_74%,rgba(10,9,8,.99))]" />
        <div className="absolute right-4 top-4 z-10 flex flex-col items-end gap-2">
          <div className="card rounded-xl px-3 py-2 text-right backdrop-blur">
            <p className="text-sm font-extrabold">100 %</p>
            <p className="text-[7px] uppercase tracking-[.18em] text-white/35">Cotes publiées</p>
          </div>
        </div>
        <div className="relative z-10 w-full px-5 pb-9 pt-8">
          <span className="pill pill-gold">Cinq paliers · marge publiée</span>
          <h1 className="h-display mt-3 text-[46px] sm:text-[58px]">
            Sceau.<span className="h-serif block text-gold2">Ouvert.</span>
          </h1>
          <p className="mt-3 max-w-sm text-[12.5px] text-white/70">
            Des enveloppes closes sur des pièces de créateurs. Prix calculé, cotes publiées, tirage serveur.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/paquets" className="btn">Voir les paliers</Link>
            <Link href="/fonctionnement" className="btn btn-ghost">Comment ça marche</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-11">
        <div className="mb-5 flex items-end justify-between border-b border-white/10 pb-3">
          <div>
            <p className="text-[8px] font-bold uppercase tracking-[.24em] text-gold">01 — Enveloppes closes</p>
            <h2 className="h-display mt-1.5 text-2xl">Paliers <span className="h-serif">en vedette</span></h2>
          </div>
          <Link href="/paquets" className="label hover:text-gold">Voir les cinq</Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {enriched.map((e) => (
            <PackCard
              key={e.pack.id}
              pack={e.pack}
              priceCents={e.priceCents}
              evCents={e.evCents}
              payoutChancePct={e.payoutChancePct}
              jackpotRarity={e.jackpotRarity}
              jackpotCents={e.jackpotCents}
              live={e.live}
              currency={currency}
            />
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-11">
        <div className="mb-5 border-b border-white/10 pb-3">
          <p className="text-[8px] font-bold uppercase tracking-[.24em] text-gold">02 — Dernières révélations</p>
          <h2 className="h-display mt-1.5 text-2xl">Sorties du <span className="h-serif">coffre</span></h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {recent.map((it) => (
            <div key={it.id} className="card flex items-center gap-3 p-2.5">
              <ProductImage srcs={candidates(it.product.imageKeys)} alt={it.product.name} brand={it.product.brand.name} className="h-16 w-14 shrink-0 rounded-lg" />
              <div className="min-w-0">
                <p className="label">{it.user.name.split(" ")[0]} · {it.product.category}</p>
                <p className="mt-0.5 truncate text-[11px]">{it.product.name}</p>
                <p className="text-[11px] font-semibold text-gold">{formatPrice(it.product.priceCents, currency)}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-11">
        <div className="mb-5 border-b border-white/10 pb-3">
          <p className="text-[8px] font-bold uppercase tracking-[.24em] text-gold">03 — Plus hautes valeurs</p>
          <h2 className="h-display mt-1.5 text-2xl">Pièces <span className="h-serif">d'exception</span></h2>
        </div>
        {featured.map((p, i) => (
          <div key={p.id} className="flex items-center justify-between border-b border-white/10 py-3">
            <div className="flex items-center gap-3">
              <span className="w-5 text-[9px] font-bold text-gold">0{i + 1}</span>
              <div>
                <p className="text-[12.5px] font-medium">{p.brand.name} {p.name}</p>
                <p className="label">{p.category} · {p.condition}</p>
              </div>
            </div>
            <span className="text-[12.5px] font-semibold text-gold2">{formatPrice(p.priceCents, currency)}</span>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-6xl px-5 py-11">
        <p className="label-gold mb-3">Le principe</p>
        <h2 className="h-display mb-5 text-2xl">Quatre étapes, <span className="h-serif">entièrement publiées</span></h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            ["01", "Créditer le portefeuille", "Carte ou virement. Solde tenu en EUR, USD ou CAD."],
            ["02", "Choisir un paquet", "Chaque palier publie ses issues et leurs probabilités."],
            ["03", "Ouvrir le paquet", "Tirage côté serveur, stock décrémenté dans la même transaction."],
            ["04", "Conserver, revendre, mettre en vente ou expédier", "Courrier assuré, ou crédit immédiat au taux de rachat annoncé."],
          ].map(([n, t, d]) => (
            <div key={n} className="card p-5">
              <p className="label-gold">{n}</p>
              <p className="mt-2 text-sm font-semibold">{t}</p>
              <p className="mt-1 text-[10.5px] leading-relaxed text-white/35">{d}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}