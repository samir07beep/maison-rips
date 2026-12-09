import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCurrency } from "@/lib/currency";
import { formatPrice } from "@/lib/format";
import { packOdds } from "@/lib/allocation";
import PackCard from "@/components/PackCard";
import ProductImage from "@/components/ProductImage";
import Hero from "@/components/Hero";
import { candidates, unsplash } from "@/lib/images";

const HERO = ["1490481651871-ab68de25d43d", "1441986300917-64674bd600d8", "1483985988355-763728e1935b"];

export default async function Home() {
  const currency = await getCurrency();
  const [packs, featured, recent, openedCount, topWin, winFeed] = await Promise.all([
    prisma.pack.findMany({ where: { active: true }, take: 3 }),
    prisma.product.findMany({ where: { priceCents: { gt: 500000 } }, orderBy: { priceCents: "desc" }, take: 3, include: { brand: true } }),
    prisma.item.findMany({ orderBy: { createdAt: "desc" }, take: 4, include: { product: { include: { brand: true } }, user: true } }),
    prisma.item.count(),
    prisma.product.findFirst({ orderBy: { priceCents: "desc" } }),
    prisma.item.findMany({ orderBy: { createdAt: "desc" }, take: 12, include: { product: { include: { brand: true } } } }),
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
      <Hero
        shots={featured.map((f) => ({ srcs: candidates(f.imageKeys), brand: f.brand.name, name: f.name, priceCents: f.priceCents }))}
        currency={currency}
        opened={openedCount}
        biggestCents={topWin?.priceCents ?? 0}
        wins={winFeed.map((w) => ({ name: w.product.name, brand: w.product.brand.name, priceCents: w.product.priceCents }))}
        chancePct={enriched.length ? enriched.reduce((a, e) => a + e.payoutChancePct, 0) / enriched.length : 0}
      />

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