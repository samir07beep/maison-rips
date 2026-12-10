import { prisma } from "@/lib/db";
import { getCurrency } from "@/lib/currency";
import { packOdds } from "@/lib/allocation";
import PackCard from "@/components/PackCard";

export const metadata = { title: "Les paquets" };

export default async function PacksPage() {
  const currency = await getCurrency();
  const packs = await prisma.pack.findMany({ where: { active: true } });

  const enriched = await Promise.all(packs.map(async (p) => {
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
  }));

  return (
    <section className="mx-auto max-w-6xl px-5 py-11">
      <span className="pill pill-gold">Les enveloppes</span>
      <h1 className="h-display mt-3 text-3xl">Cinq mystery box <span className="h-serif">scellées</span></h1>
      <p className="mt-2 max-w-xl text-[13px] text-white/50">
        Le prix de chaque palier est calculé sur sa valeur espérée réelle, marge comprise.
        Toutes les issues, leurs raretés et leurs probabilités sont publiées.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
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

      <p className="mt-5 text-[10.5px] leading-relaxed text-white/30">
        Les prix produits sont des prix de détail indicatifs contrôlés le 09/12/2026, pas des expertises.
        Un tirage peut rendre moins que le prix payé : l'espérance est inférieure au prix par construction.
      </p>
    </section>
  );
}