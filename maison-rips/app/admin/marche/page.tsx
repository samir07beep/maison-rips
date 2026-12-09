import { prisma } from "@/lib/db";
import { getCurrency } from "@/lib/currency";
import { formatPrice, formatDate } from "@/lib/format";
import { deleteListingAction } from "@/app/actions";

export const metadata = { title: "Marché" };

export default async function AdminMarketPage() {
  const currency = await getCurrency();
  const listings = await prisma.listing.findMany({ orderBy: { createdAt: "desc" }, include: { product: { include: { brand: true } }, seller: true } });

  return (
    <section className="mx-auto max-w-5xl px-5 py-10">
      <span className="pill pill-gold">Marché</span>
      <h1 className="h-display mt-3 text-2xl">Annonces actives</h1>
      <p className="mt-1 text-[11px] text-white/40">{listings.length} annonce(s)</p>

      {listings.length === 0 ? <p className="mt-6 text-[11px] text-white/30">Aucune annonce.</p> : listings.map((l) => (
        <div key={l.id} className="kv">
          <div><p className="text-[12px]">{l.product.brand.name} — {l.product.name}</p><p className="label">{l.seller.email} · {formatDate(l.createdAt)}</p></div>
          <div className="flex items-center gap-2">
            <span>{formatPrice(l.priceCents, currency)}</span>
            <form action={deleteListingAction}><input type="hidden" name="listingId" value={l.id} /><button className="pill border-rose-400/40 text-rose-300">retirer</button></form>
          </div>
        </div>
      ))}
    </section>
  );
}
