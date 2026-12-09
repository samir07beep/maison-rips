import { prisma } from "@/lib/db";
import { getCurrency } from "@/lib/currency";
import { formatPrice } from "@/lib/format";
import { candidates } from "@/lib/images";
import { buyListingAction } from "@/app/actions";
import ProductImage from "@/components/ProductImage";

export const metadata = { title: "Le marché" };

export default async function MarketPage({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const currency = await getCurrency();
  const listings = await prisma.listing.findMany({
    orderBy: { createdAt: "desc" },
    include: { product: { include: { brand: true } }, seller: true },
  });

  return (
    <section className="mx-auto max-w-6xl px-5 py-11">
      <span className="pill pill-gold">Entre clients</span>
      <h1 className="h-display mt-3 text-3xl">Le <span className="h-serif">marché</span></h1>
      <p className="mt-2 max-w-xl text-[13px] text-white/50">
        Pièces libérées par d'autres clients. Chaque annonce porte son état et la valeur à laquelle elle a été tirée.
      </p>

      {erreur === "solde" && (
        <p className="mt-3 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-[11px]">
          Solde insuffisant. <a href="/portefeuille" className="underline">Recharger</a>.
        </p>
      )}

      {listings.length === 0 ? (
        <div className="mt-7 rounded-2xl border border-dashed border-white/20 p-10 text-center">
          <p className="font-serif text-xl">Aucune annonce en ligne</p>
        </div>
      ) : (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((l) => (
            <div key={l.id} className="card">
              <div className="relative">
                <ProductImage srcs={candidates(l.product.imageKeys)} alt={l.product.name} brand={l.product.brand.name} className="aspect-[4/5]" />
                <span className="absolute left-2.5 top-2.5 rounded-full border border-white/20 bg-black/60 px-2 py-1 text-[7.5px] font-bold uppercase tracking-[.16em] backdrop-blur">
                  {l.seller.name.split(" ")[0]}
                </span>
              </div>
              <div className="border-t border-white/10 p-3">
                <p className="label">{l.product.brand.name} · {l.product.condition}</p>
                <p className="mt-1 text-[12px] font-medium">{l.product.name}</p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="font-semibold">{formatPrice(l.priceCents, currency)}</span>
                  <span className="label">{l.product.category}</span>
                </div>
                <form action={buyListingAction} className="mt-2.5">
                  <input type="hidden" name="listingId" value={l.id} />
                  <button className="btn btn-sm w-full">Acheter</button>
                </form>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
