import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { getCurrency } from "@/lib/currency";
import { formatPrice, formatDate } from "@/lib/format";
import { packOdds } from "@/lib/allocation";
import { dispatchAction, seedAction, updatePackAction, updateStockAction } from "@/app/actions";

export const metadata = { title: "Console" };
export const maxDuration = 60;

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ seed?: string; p?: string; k?: string }> }) {
  const { seed, p: sp, k: sk } = await searchParams;
  const user = await currentUser();
  if (!user) redirect("/connexion");
  if (user.role !== "ADMIN") {
    return (
      <section className="mx-auto max-w-md px-5 py-16 text-center">
        <span className="pill pill-gold">Personnel</span>
        <h1 className="h-display mt-3 text-2xl">Accès refusé</h1>
        <p className="mt-2 text-[12px] text-white/40">
          Connectez-vous avec le compte administrateur :<br />admin@maison-rips.fr / maison-rips
        </p>
        <Link href="/connexion" className="btn mt-4">Changer de compte</Link>
      </section>
    );
  }

  const currency = await getCurrency();
  const [packs, products, shipments, tx, items] = await Promise.all([
    prisma.pack.findMany({ orderBy: { priceCents: "asc" } }),
    prisma.product.findMany({ include: { brand: true }, orderBy: { priceCents: "desc" } }),
    prisma.shipment.findMany({ orderBy: { createdAt: "desc" }, include: { user: true } }),
    prisma.transaction.findMany(),
    prisma.item.findMany(),
  ]);

  const revenue = tx.filter((t) => t.type === "DEBIT" && t.note.startsWith("Sceau")).reduce((a, t) => a + t.amountCents, 0);
  const buyback = tx.filter((t) => t.type === "CREDIT" && t.note.startsWith("Rachat")).reduce((a, t) => a + t.amountCents, 0);

  const oddsByPack = await Promise.all(packs.map((p) => packOdds(p.id)));

  return (
    <section className="mx-auto max-w-5xl px-5 py-10">
      <span className="pill pill-gold">Exploitation</span>
      <h1 className="h-display mt-3 text-2xl">Console</h1>

      {seed === "ok" && <p className="mt-3 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-[11px]">Catalogue régénéré : {sk} paquets, {sp} pièces.</p>}
      {seed === "skip" && <p className="mt-3 rounded-lg border border-gold/30 bg-gold/10 px-3 py-2 text-[11px]">Catalogue déjà présent. Utilise « Régénérer » pour écraser.</p>}

      <div className="mt-4 rounded-xl border border-gold/25 bg-gold/[.045] p-4">
        <p className="label-gold">Catalogue</p>
        <p className="mt-1 text-[11px] text-white/45">47 pièces et 5 paquets, plus les comptes admin et client.</p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <form action={seedAction}><button className="btn btn-sm">Seeder si vide</button></form>
          <form action={seedAction}><input type="hidden" name="force" value="1" /><button className="btn btn-sm btn-ghost">Régénérer (écrase tout)</button></form>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {[["Chiffre d'affaires", formatPrice(revenue, currency)], ["Rachats payés", formatPrice(buyback, currency)], ["Tirages", String(items.length)]].map(([l, v]) => (
          <div key={l} className="card p-4"><p className="label">{l}</p><p className="mt-1 text-lg font-extrabold">{v}</p></div>
        ))}
      </div>
      <div className="kv mt-3"><span className="kv-k">Marge brute estimée</span><span className="font-semibold">{formatPrice(revenue - buyback, currency)}</span></div>

      <h2 className="h-display mt-8 border-b border-white/10 pb-2 text-lg">Allocations</h2>
      <div className="mt-3 space-y-2">
        {packs.map((p, idx) => {
          const odds = oddsByPack[idx];
          const prices = odds.rows.map((r) => r.priceCents);
          return (
            <div key={p.id} className="rounded-xl border border-gold/25 bg-gold/[.045] p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="label-gold">{p.tier}</p>
                  <p className="font-semibold">{p.name}</p>
                </div>
                <div className="text-right text-[11px]">
                  <p className="label">VA / prix</p>
                  <p>{formatPrice(odds.expectedValueCents, currency)} / {formatPrice(p.priceCents, currency)}</p>
                </div>
              </div>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
                <div className="h-full bg-gold" style={{ width: `${Math.min(100, (odds.expectedValueCents / p.priceCents) * 50)}%` }} />
              </div>
              <p className="mt-1.5 text-[10px] text-white/35">
                VA pondérée à {((odds.expectedValueCents / p.priceCents) * 100).toFixed(0)} % du prix · amplitude {formatPrice(Math.min(...prices), currency)} – {formatPrice(Math.max(...prices), currency)}
              </p>
              <form action={updatePackAction} className="mt-2 flex gap-2">
                <input type="hidden" name="packId" value={p.id} />
                <input name="price" type="number" step="0.01" defaultValue={(p.priceCents / 100).toFixed(2)} className="max-w-[130px]" />
                <button className="btn btn-sm btn-ghost">Mettre à jour le prix</button>
              </form>
            </div>
          );
        })}
      </div>

      <h2 className="h-display mt-8 border-b border-white/10 pb-2 text-lg">Inventaire</h2>
      <table className="mt-2 w-full border-collapse text-[11px]">
        <thead><tr className="border-b border-white/20 text-left text-[7.5px] uppercase tracking-[.18em] text-white/30">
          <th className="py-2">Pièce</th><th>Valeur</th><th>Stock</th><th /></tr></thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id} className="border-b border-white/10">
              <td className="py-1.5">{p.brand.name} — {p.name}</td>
              <td>{formatPrice(p.priceCents, currency)}</td>
              <td className="w-14">
                <form action={updateStockAction} id={`s-${p.id}`} className="flex gap-1">
                  <input type="hidden" name="productId" value={p.id} />
                  <input name="stock" type="number" defaultValue={p.stock} className="px-2 py-1" />
                </form>
              </td>
              <td><button form={`s-${p.id}`} className="btn btn-sm btn-ghost">OK</button></td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 className="h-display mt-8 border-b border-white/10 pb-2 text-lg">Expéditions</h2>
      {shipments.length === 0 ? <p className="mt-2 text-[11px] text-white/30">File vide.</p> : shipments.map((s) => (
        <div key={s.id} className="kv">
          <div><p className="text-[12px]">{s.address}</p><p className="label">{s.user.email} · {formatDate(s.createdAt)}</p></div>
          {s.status === "DEMANDE" ? (
            <form action={dispatchAction}>
              <input type="hidden" name="shipmentId" value={s.id} />
              <button className="btn btn-sm">Expédier</button>
            </form>
          ) : <span className="pill pill-gold">{s.status}</span>}
        </div>
      ))}
    </section>
  );
}
