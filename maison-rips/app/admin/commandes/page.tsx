import { prisma } from "@/lib/db";
import { getCurrency } from "@/lib/currency";
import { formatPrice, formatDate } from "@/lib/format";
import { refundOrderAction } from "@/app/actions";

export const metadata = { title: "Commandes" };

export default async function OrdersPage() {
  const currency = await getCurrency();
  const orders = await prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 80, include: { user: true, pack: true } });
  const total = orders.reduce((a, o) => a + o.priceCents, 0);

  return (
    <section className="mx-auto max-w-5xl px-5 py-10">
      <span className="pill pill-gold">Commandes</span>
      <h1 className="h-display mt-3 text-2xl">Sceaux ouverts</h1>
      <p className="mt-1 text-[11px] text-white/40">{orders.length} commande(s) · {formatPrice(total, currency)} encaissés</p>

      {orders.length === 0 ? <p className="mt-6 text-[11px] text-white/30">Aucune commande.</p> : (
        <table className="mt-4 w-full border-collapse text-[11px]">
          <thead><tr className="border-b border-white/20 text-left text-[7.5px] uppercase tracking-[.18em] text-white/30">
            <th className="py-2">Client</th><th>Paquet</th><th>Montant</th><th>Date</th><th /></tr></thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-b border-white/10">
                <td className="py-1.5">{o.user.name}<div className="label">{o.user.email}</div></td>
                <td>{o.pack.name}</td>
                <td>{formatPrice(o.priceCents, currency)}</td>
                <td className="label">{formatDate(o.createdAt)}</td>
                <td><form action={refundOrderAction}><input type="hidden" name="orderId" value={o.id} /><button className="pill">rembourser</button></form></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
