import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrency } from "@/lib/currency";
import { formatPrice } from "@/lib/format";
import { candidates } from "@/lib/images";
import { buybackRate } from "@/lib/settings";
import { buyListingAction } from "@/app/actions";
import ProductImage from "@/components/ProductImage";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [product, currency] = await Promise.all([
    prisma.product.findUnique({ where: { slug }, include: { brand: true, listings: true } }),
    getCurrency(),
  ]);
  if (!product) notFound();

  const listing = product.listings[0];
  const tier = product.priceCents >= 700000 ? "Exception" : product.priceCents >= 250000 ? "Rare" : product.priceCents >= 70000 ? "Notable" : "Cœur";

  return (
    <section className="mx-auto max-w-6xl px-5 py-9">
      <Link href="/marche" className="label hover:text-gold">← Marché</Link>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div className="card">
          <ProductImage srcs={candidates(product.imageKeys)} alt={product.name} brand={product.brand.name} className="aspect-[4/5]" />
        </div>
        <div>
          <p className="label-gold">{product.brand.name}</p>
          <h1 className="h-display mt-2 text-2xl">{product.name}</h1>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="pill">{product.category}</span>
            <span className="pill">{product.condition}</span>
            <span className="pill pill-gold">{tier}</span>
          </div>

          <div className="mt-4">
            <div className="kv"><span className="kv-k">Valeur vérifiée</span><span className="font-semibold">{formatPrice(product.priceCents, currency)}</span></div>
            <div className="kv"><span className="kv-k">État</span><span>{product.condition}</span></div>
            <div className="kv"><span className="kv-k">Provenance</span><span>{product.condition === "Neuf" ? "Boutique · non porté" : "Propriétaire unique · documenté"}</span></div>
            <div className="kv"><span className="kv-k">Offre de rachat</span><span>{formatPrice(Math.round(product.priceCents * (await buybackRate())), currency)}</span></div>
          </div>

          <div className="mt-4">
            {listing ? (
              <form action={buyListingAction}>
                <input type="hidden" name="listingId" value={listing.id} />
                <button className="btn w-full">Acheter à {formatPrice(listing.priceCents, currency)}</button>
              </form>
            ) : (
              <p className="text-[11px] text-white/35">Aucune annonce active.</p>
            )}
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="pill pill-gold">Courrier assuré</span>
            <span className="pill pill-gold">Carte d'authenticité</span>
            <span className="pill">Retour 14 jours</span>
          </div>
        </div>
      </div>

      <div className="mt-8 border-t border-white/10 pt-6">
        <h2 className="h-display text-lg">Documentation</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {[
            ["Rapport d'état", "Noté à la réception, photographié sous huit angles avant scellage."],
            ["Provenance", "Facture boutique ou trace de revente vérifiée, conservée avec le lot."],
            ["Authentification", "Numéro de série, quincaillerie et matière contrôlés avant libération."],
          ].map(([t, d]) => (
            <div key={t} className="card p-4">
              <p className="text-[12px] font-medium">{t}</p>
              <p className="mt-1 text-[10px] leading-relaxed text-white/35">{d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
