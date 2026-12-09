import Link from "next/link";
import ProductImage from "./ProductImage";
import { candidates } from "@/lib/images";
import { formatPrice, type Currency } from "@/lib/format";

type Props = {
  product: { slug: string; name: string; category: string; condition: string; priceCents: number; stock: number; imageKeys: string; brand: { name: string } };
  currency: Currency;
};

export default function ProductCard({ product, currency }: Props) {
  return (
    <Link href={`/produit/${product.slug}`} className="card group transition hover:-translate-y-1 hover:border-gold/40">
      <div className="relative">
        <ProductImage srcs={candidates(product.imageKeys)} alt={product.name} brand={product.brand.name} className="aspect-[4/5]" />
        <span className="absolute left-2.5 top-2.5 rounded-full border border-white/20 bg-black/60 px-2 py-1 text-[7.5px] font-bold uppercase tracking-[.16em] backdrop-blur">
          {product.brand.name}
        </span>
      </div>
      <div className="border-t border-white/10 p-3">
        <p className="label">{product.category} · {product.condition}</p>
        <p className="mt-1 text-[12px] font-medium">{product.name}</p>
        <div className="mt-2 flex items-center justify-between">
          <span className="text-[12px] font-semibold">{formatPrice(product.priceCents, currency)}</span>
          <span className="label">{product.stock > 0 ? `${product.stock} restants` : "Épuisé"}</span>
        </div>
      </div>
    </Link>
  );
}
