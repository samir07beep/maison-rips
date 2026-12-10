import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCurrency } from "@/lib/currency";
import { packOddsMany } from "@/lib/allocation";
import PackCard from "@/components/PackCard";
import { BOXES } from "@/lib/hypedrop-clone";

export const metadata = { title: "Les paquets" };

export default async function PacksPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams;
  const currency = await getCurrency();
  const packs = await prisma.pack.findMany({ where: { active: true } });
  const oddsByPack = await packOddsMany(packs.map((pack) => pack.id));
  const categoryMap = BOXES.reduce((map, box) => { if ("category" in box && typeof box.category === "string") map[box.slug] = box.category; return map; }, {} as Record<string, string>);
  const enriched = packs.map((pack) => {
    const odds = oddsByPack.get(pack.id)!;
    return {
      pack, category: categoryMap[pack.slug], priceCents: odds.priceCents, evCents: odds.expectedValueCents,
      payoutChancePct: odds.payoutChancePct, jackpotRarity: odds.jackpot?.rarity ?? null,
      jackpotCents: odds.jackpot?.priceCents ?? 0, live: odds.liveOutcomes,
    };
  });

  const categoryMap = BOXES.reduce((map, box) => { if ("category" in box && typeof box.category === "string") map[box.slug] = box.category; return map; }, {} as Record<string, string>);
  const categories = [...new Set(Object.values(categoryMap))];
  const visible = enriched.filter((entry) => !category || BOXES.find((box) => box.slug === entry.pack.slug)?.category === category);

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 sm:py-14">
      <div className="relative overflow-hidden rounded-[26px] border border-violet-300/20 bg-[radial-gradient(ellipse_at_80%_20%,rgba(139,92,246,.2),transparent_45%),linear-gradient(110deg,#171321,#101018)] p-6 sm:p-9">
        <span className="pill pill-gold">Catalogue Maison Rips</span>
        <h1 className="h-display mt-4 text-4xl text-white sm:text-6xl">Choisis ton <span className="text-violet-300">coffre.</span></h1>
        <p className="mt-4 max-w-2xl text-[12px] leading-6 text-white/50 sm:text-[13px]">Découvre les collections, compare les jackpots et consulte les issues publiées avant chaque ouverture.</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <span className="pill">Probabilités visibles</span><span className="pill">Tirage côté serveur</span><span className="pill">{packs.length} boxes actives</span>
        </div>
      </div>
      <div className="mb-5 mt-9 flex items-end justify-between border-b border-white/10 pb-4">
        <div><p className="label-gold">Toutes les collections</p><h2 className="mt-1 text-2xl font-black text-white">Mystery boxes <span className="text-violet-300">disponibles</span></h2></div>
        <span className="text-[9px] font-bold uppercase tracking-wider text-white/35">{visible.length} résultats</span>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href="/paquets" className={`rounded-full border px-3 py-2 text-[9px] font-bold uppercase tracking-wider ${!category ? "border-violet-300/50 text-violet-200" : "border-white/10 text-white/50"}`}>Toutes</Link>
        {categories.map((name) => <Link key={name} href={`/paquets?category=${encodeURIComponent(name)}`} className={`rounded-full border px-3 py-2 text-[9px] font-bold uppercase tracking-wider ${category === name ? "border-violet-300/50 text-violet-200" : "border-white/10 text-white/50"}`}>{name}</Link>)}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((entry) => (
          <PackCard key={entry.pack.id} pack={entry.pack} category={entry.category} priceCents={entry.priceCents} evCents={entry.evCents}
            payoutChancePct={entry.payoutChancePct} jackpotRarity={entry.jackpotRarity}
            jackpotCents={entry.jackpotCents} live={entry.live} currency={currency} />
        ))}
      </div>
      <p className="mt-7 rounded-xl border border-white/10 bg-white/[.025] p-4 text-[10px] leading-6 text-white/35">
        Les probabilités et valeurs sont affichées à titre informatif. Une ouverture peut donner un article dont la valeur estimée est inférieure au prix payé. Vérifie les conditions et les issues avant toute transaction.
      </p>
    </section>
  );
}
