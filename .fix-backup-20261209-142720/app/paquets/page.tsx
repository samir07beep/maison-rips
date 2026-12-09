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
    const prices = odds.rows.map((r) => r.priceCents);
    const min = prices.length ? Math.min(...prices) : 0;
    const max = prices.length ? Math.max(...prices) : 0;
    return { pack: p, min, max, ev: odds.expectedValueCents, live: odds.liveOutcomes };
  }));

  return (
    <section className="mx-auto max-w-6xl px-5 py-11">
      <span className="pill pill-gold">Les allocations</span>
      <h1 className="h-display mt-3 text-3xl">Cinq paliers <span className="h-serif">scellés</span></h1>
      <p className="mt-2 max-w-xl text-[13px] text-white/50">
        Chaque palier publie l'intégralité de ses issues, la probabilité par ligne et le stock en direct.
        La valeur attendue est calculée à partir de ces chiffres, jamais affirmée.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {enriched.map((e) => (
          <PackCard
            key={e.pack.id}
            pack={e.pack}
            minCents={e.min}
            maxCents={e.max}
            evCents={e.ev}
            live={e.live}
            currency={currency}
          />
        ))}
      </div>

      <p className="mt-5 text-[10.5px] leading-relaxed text-white/30">
        Les prix des paquets sont fixés par la maison, sans lien direct avec les valeurs produits.
        Les prix produits sont des prix de détail indicatifs ou des comparables vérifiés, contrôlés le 09/12/2026.
      </p>
    </section>
  );
}
