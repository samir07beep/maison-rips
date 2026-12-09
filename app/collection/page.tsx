import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { getCurrency } from "@/lib/currency";
import { formatPrice, STATUS_LABEL } from "@/lib/format";
import { candidates } from "@/lib/images";
import { itemAction } from "@/app/actions";
import ProductImage from "@/components/ProductImage";

export const metadata = { title: "Ma collection" };

export default async function CollectionPage() {
  const user = await currentUser();
  if (!user) redirect("/connexion");
  const currency = await getCurrency();

  const items = await prisma.item.findMany({
    where: { userId: user.id, status: { in: ["KEPT", "LISTED", "SHIPPING"] } },
    orderBy: { createdAt: "desc" },
    include: { product: { include: { brand: true } } },
  });

  const value = items.filter((i) => i.status !== "SHIPPING").reduce((a, i) => a + i.product.priceCents, 0);

  return (
    <section className="mx-auto max-w-6xl px-5 py-11">
      <div className="flex items-end justify-between">
        <div>
          <span className="pill pill-gold">Collection privée</span>
          <h1 className="h-display mt-3 text-3xl">Ma <span className="h-serif">collection</span></h1>
          <p className="mt-1 text-[12px] text-white/40">{items.length} pièce(s) détenue(s)</p>
        </div>
        <div className="text-right">
          <p className="label">Valorisation</p>
          <p className="text-2xl font-extrabold tracking-[-.04em]">{formatPrice(value, currency)}</p>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="mt-7 rounded-2xl border border-dashed border-white/20 p-10 text-center">
          <p className="font-serif text-xl">Votre collection est vide</p>
          <Link href="/paquets" className="btn mt-4">Explorer les paquets</Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((it) => (
            <div key={it.id} className="card">
              <div className="relative">
                <ProductImage srcs={candidates(it.product.imageKeys)} alt={it.product.name} brand={it.product.brand.name} className="aspect-[4/5]" />
                <span className="absolute left-2.5 top-2.5 rounded-full border border-white/20 bg-black/60 px-2 py-1 text-[7.5px] font-bold uppercase tracking-[.16em] backdrop-blur">
                  {STATUS_LABEL[it.status]}
                </span>
              </div>
              <div className="border-t border-white/10 p-3">
                <p className="label">{it.product.brand.name} · {it.product.condition}</p>
                <p className="mt-1 text-[12px] font-medium">{it.product.name}</p>
                <p className="mt-1 font-semibold">{formatPrice(it.product.priceCents, currency)}</p>

                {it.status === "KEPT" && (
                  <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                    <form action={itemAction}>
                      <input type="hidden" name="itemId" value={it.id} /><input type="hidden" name="mode" value="SELL" />
                      <button className="btn btn-sm btn-ghost w-full">Revendre</button>
                    </form>
                    <form action={itemAction}>
                      <input type="hidden" name="itemId" value={it.id} /><input type="hidden" name="mode" value="LIST" />
                      <button className="btn btn-sm btn-ghost w-full">Vendre</button>
                    </form>
                    <form action={itemAction} className="col-span-2">
                      <input type="hidden" name="itemId" value={it.id} /><input type="hidden" name="mode" value="SHIP" />
                      <button className="btn btn-sm btn-ghost w-full">Expédier</button>
                    </form>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
