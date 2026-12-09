import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { getCurrency } from "@/lib/currency";
import { formatPrice, formatDate, STATUS_LABEL } from "@/lib/format";

export const metadata = { title: "Compte" };

export default async function AccountPage() {
  const user = await currentUser();
  if (!user) redirect("/connexion");
  const currency = await getCurrency();

  const [items, shipments, tx] = await Promise.all([
    prisma.item.findMany({ where: { userId: user.id }, include: { product: true } }),
    prisma.shipment.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, include: { user: true } }),
    prisma.transaction.findMany({ where: { userId: user.id } }),
  ]);

  const spent = tx.filter((t) => t.type === "DEBIT" && t.note.startsWith("Sceau")).reduce((a, t) => a + t.amountCents, 0);
  const value = items.filter((i) => i.status !== "SOLD").reduce((a, i) => a + i.product.priceCents, 0);

  return (
    <section className="mx-auto max-w-4xl px-5 py-11">
      <span className="pill pill-gold">Compte</span>
      <h1 className="h-display mt-3 text-3xl">{user.name}</h1>
      <p className="mt-1 text-[12px] text-white/40">{user.email} · membre depuis {formatDate(user.createdAt)}</p>

      <div className="mt-5 grid grid-cols-3 gap-2">
        {[["Solde", formatPrice(user.balanceCents, currency)], ["Tirages", String(items.length)], ["Dépensé", formatPrice(spent, currency)]].map(([l, v]) => (
          <div key={l} className="card p-4">
            <p className="label">{l}</p>
            <p className="mt-1 text-xl font-extrabold tracking-[-.04em]">{v}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-2 sm:grid-cols-3">
        <Link href="/collection" className="btn btn-ghost btn-sm">Collection</Link>
        <Link href="/portefeuille" className="btn btn-ghost btn-sm">Portefeuille</Link>
        <Link href="/marche" className="btn btn-ghost btn-sm">Marché</Link>
      </div>

      <div className="mt-8 border-t border-white/10 pt-5">
        <h2 className="h-display text-lg">Historique des tirages</h2>
        {items.length === 0 ? <p className="mt-2 text-[11px] text-white/30">Aucun tirage.</p> : items.map((i) => (
          <div key={i.id} className="kv">
            <div>
              <p className="text-[12px]">{i.product.name}</p>
              <p className="label">{formatDate(i.createdAt)} · {STATUS_LABEL[i.status]}</p>
            </div>
            <span>{formatPrice(i.product.priceCents, currency)}</span>
          </div>
        ))}
      </div>

      <div className="mt-8 border-t border-white/10 pt-5">
        <h2 className="h-display text-lg">Expéditions</h2>
        {shipments.length === 0 ? <p className="mt-2 text-[11px] text-white/30">Aucune demande.</p> : shipments.map((s) => (
          <div key={s.id} className="kv">
            <div>
              <p className="text-[12px]">{s.address}</p>
              <p className="label">{formatDate(s.createdAt)}</p>
            </div>
            <span className="pill">{s.status}</span>
          </div>
        ))}
      </div>

      <div className="card mt-8 p-4">
        <p className="label-gold">Code de parrainage</p>
        <p className="mt-1 font-serif text-xl tracking-[.1em]">{user.name.split(" ")[0].toUpperCase()}{user.id.slice(-4).toUpperCase()}</p>
        <p className="mt-1 text-[10.5px] text-white/35">Chaque premier sceau complété crédite 25 € aux deux portefeuilles.</p>
      </div>

      <p className="mt-5 text-[10px] text-white/30">Valorisation du portefeuille : {formatPrice(value, currency)}</p>
    </section>
  );
}
