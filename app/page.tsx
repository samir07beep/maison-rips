import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCurrency } from "@/lib/currency";
import { formatPrice } from "@/lib/format";
import { packOddsMany } from "@/lib/allocation";
import PackCard from "@/components/PackCard";
import ProductImage from "@/components/ProductImage";
import Hero from "@/components/Hero";
import { candidates } from "@/lib/images";
import { BOXES } from "@/lib/hypedrop-clone";

export default async function Home() {
  const currency = await getCurrency();
  const [packs, featured, recent, openedCount, topWin, winFeed] = await Promise.all([
    prisma.pack.findMany({ where: { active: true }, take: 6 }),
    prisma.product.findMany({ orderBy: { priceCents: "desc" }, take: 4, include: { brand: true } }),
    prisma.item.findMany({ orderBy: { createdAt: "desc" }, take: 6, include: { product: { include: { brand: true } }, user: true } }),
    prisma.item.count(),
    prisma.product.findFirst({ orderBy: { priceCents: "desc" } }),
    prisma.item.findMany({ orderBy: { createdAt: "desc" }, take: 12, include: { product: { include: { brand: true } } } }),
  ]);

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

  const categories = [
    ["Sneakers", "01", "Sneakers"], ["Streetwear", "02", "Streetwear"], ["Montres", "03", "Montres"],
    ["Maroquinerie", "04", "Maroquinerie"], ["Tech & Gaming", "05", "Tech & gaming"],
    ["Collectibles", "06", "Collectibles"], ["Joaillerie", "07", "Joaillerie"], ["Lifestyle", "08", "Lifestyle"],
  ];

  return (
    <>
      <Hero
        shots={featured.slice(0, 3).map((f) => ({ srcs: candidates(f.imageKeys), brand: f.brand.name, name: f.name, priceCents: f.priceCents }))}
        currency={currency} opened={openedCount} biggestCents={topWin?.priceCents ?? 0}
        wins={winFeed.map((w) => ({ name: w.product.name, brand: w.product.brand.name, priceCents: w.product.priceCents }))}
        chancePct={enriched.length ? enriched.reduce((a, e) => a + e.payoutChancePct, 0) / enriched.length : 0}
      />

      <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
        <section className="py-7">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div><p className="label-gold">Explore par univers</p><h2 className="mt-1 text-lg font-black text-white">Trouve ton prochain drop</h2></div>
            <Link href="/marche" className="text-[9px] font-bold uppercase tracking-wider text-violet-300 hover:text-white">Voir le marché ↗</Link>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {categories.map(([name, number, category]) => (
              <Link key={name} href={`/paquets?category=${encodeURIComponent(category)}`} className="group flex items-center justify-between rounded-xl border border-white/10 bg-gradient-to-br from-white/[.07] to-white/[.015] px-3 py-4 transition hover:-translate-y-0.5 hover:border-violet-400/40 hover:bg-violet-500/10">
                <span className="text-[10px] font-extrabold uppercase tracking-[.12em] text-white/75 group-hover:text-white">{name}</span>
                <span className="text-[8px] font-bold text-violet-300/60">{number}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="py-8">
          <div className="mb-5 flex items-end justify-between border-b border-white/10 pb-4">
            <div><p className="label-gold">Sélection Maison Rips</p><h2 className="h-display mt-2 text-3xl text-white sm:text-4xl">Boxes <span className="text-violet-300">en vedette</span></h2><p className="mt-2 text-[11px] text-white/40">Choisis ton coffre et découvre les pièces qui s'y cachent.</p></div>
            <Link href="/paquets" className="hidden rounded-lg border border-white/10 px-4 py-2 text-[8px] font-bold uppercase tracking-[.15em] text-white/65 transition hover:border-violet-300/40 hover:text-white sm:block">Toutes les boxes ↗</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {enriched.map((entry) => (
              <PackCard key={entry.pack.id} pack={entry.pack} category={entry.category} priceCents={entry.priceCents} evCents={entry.evCents}
                payoutChancePct={entry.payoutChancePct} jackpotRarity={entry.jackpotRarity}
                jackpotCents={entry.jackpotCents} live={entry.live} currency={currency} />
            ))}
          </div>
          <Link href="/paquets" className="btn btn-ghost mt-4 w-full sm:hidden">Explorer toutes les boxes</Link>
        </section>

        <section className="py-8">
          <div className="mb-5 flex items-end justify-between border-b border-white/10 pb-4">
            <div><p className="label-gold">La communauté en direct</p><h2 className="h-display mt-2 text-3xl text-white sm:text-4xl">Derniers <span className="text-violet-300">drops</span></h2><p className="mt-2 text-[11px] text-white/40">Les derniers articles attribués sur la plateforme.</p></div>
            <span className="flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-3 py-1.5 text-[8px] font-bold uppercase tracking-wider text-emerald-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Activité récente</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {recent.map((item) => (
              <article key={item.id} className="group overflow-hidden rounded-2xl border border-white/10 bg-[#111118] transition hover:-translate-y-1 hover:border-violet-400/35">
                <div className="relative">
                  <ProductImage srcs={candidates(item.product.imageKeys)} alt={item.product.name} brand={item.product.brand.name} className="aspect-square" />
                  <span className="absolute left-2 top-2 rounded-full border border-white/10 bg-black/55 px-2 py-1 text-[7px] font-bold uppercase tracking-wider text-white/70 backdrop-blur">{item.product.rarity}</span>
                </div>
                <div className="p-3">
                  <p className="truncate text-[8px] font-bold uppercase tracking-[.15em] text-violet-300">{item.product.brand.name}</p>
                  <p className="mt-1 line-clamp-2 min-h-[30px] text-[10px] font-bold text-white">{item.product.name}</p>
                  <div className="mt-2 border-t border-white/[.07] pt-2">
                    <p className="text-[8px] text-white/35">Révélé à {item.user.name.split(" ")[0]}</p>
                    <p className="mt-0.5 text-[11px] font-black text-white">{formatPrice(item.product.priceCents, currency)}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="py-8">
          <div className="mb-5"><p className="label-gold">Objets convoités</p><h2 className="h-display mt-2 text-3xl text-white sm:text-4xl">Graals <span className="text-violet-300">à découvrir</span></h2></div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((product, i) => (
              <article key={product.id} className="group overflow-hidden rounded-2xl border border-white/10 bg-[#111118] transition hover:border-violet-400/40">
                <ProductImage srcs={candidates(product.imageKeys)} alt={product.name} brand={product.brand.name} className="aspect-[1.2/1]" />
                <div className="flex items-center justify-between gap-2 p-3">
                  <div className="min-w-0"><p className="truncate text-[8px] font-bold uppercase tracking-wider text-violet-300">{product.brand.name}</p><p className="mt-1 truncate text-[10px] font-bold text-white">{product.name}</p></div>
                  <span className="shrink-0 text-[10px] font-black text-white">{formatPrice(product.priceCents, currency)}</span>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="my-10 overflow-hidden rounded-[26px] border border-violet-300/20 bg-[radial-gradient(ellipse_at_80%_20%,rgba(139,92,246,.22),transparent_40%),linear-gradient(110deg,#171321,#101018)] p-6 sm:p-9">
          <div className="grid gap-8 lg:grid-cols-[.8fr_1.2fr] lg:items-center">
            <div><p className="label-gold">Simple. Transparent. Immersif.</p><h2 className="h-display mt-3 text-3xl text-white sm:text-4xl">Le prochain <span className="text-violet-300">grand reveal</span> commence ici.</h2><p className="mt-3 max-w-md text-[11px] leading-6 text-white/50">Consulte les issues, vérifie les probabilités et choisis ce que tu souhaites faire de ton article après l'ouverture.</p><Link href="/fonctionnement" className="btn mt-5">Comment ça marche</Link></div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["01", "Choisis ta box", "Compare les coffres et leurs prix."],
                ["02", "Consulte les issues", "Probabilités et raretés affichées."],
                ["03", "Lance l'ouverture", "Le tirage est réalisé côté serveur."],
                ["04", "Décide quoi en faire", "Conserve, revends, liste ou expédie."],
              ].map(([number, title, description]) => (
                <div key={number} className="rounded-xl border border-white/10 bg-black/20 p-4"><p className="text-[9px] font-black text-violet-300">{number}</p><h3 className="mt-2 text-[11px] font-extrabold text-white">{title}</h3><p className="mt-1 text-[9px] leading-5 text-white/40">{description}</p></div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
