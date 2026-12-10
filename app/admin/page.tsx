import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { getCurrency } from "@/lib/currency";
import { formatPrice, formatDate } from "@/lib/format";
import { packOddsMany } from "@/lib/allocation";
import { RARITY_LABEL, RARITY_ORDER } from "@/lib/pricing";
import RepairCatalogueButton from "@/components/RepairCatalogueButton";
import { adjustBalanceAction, clearPriceOverrideAction, dispatchAction, recomputeRarityAction, resetWeightsAction, seedAction, seedProductsOnlyAction, setPackEconomyAction, setPriceOverrideAction, toggleRoleAction, toggleSuspendAction, topUpCatalogueAction, updateStockAction, syncBoxMembershipsAction } from "@/app/actions";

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
  const [packs, products, shipments, tx, items, users] = await Promise.all([
    prisma.pack.findMany({ orderBy: { priceCents: "asc" } }),
    prisma.product.findMany({ include: { brand: true }, orderBy: { priceCents: "desc" } }),
    prisma.shipment.findMany({ orderBy: { createdAt: "desc" }, include: { user: true } }),
    prisma.transaction.findMany(),
    prisma.item.findMany(),
    prisma.user.findMany({ orderBy: { createdAt: "desc" }, take: 60 }),
  ]);

  const revenue = tx.filter((t) => t.type === "DEBIT" && t.note.startsWith("Sceau")).reduce((a, t) => a + t.amountCents, 0);
  const buyback = tx.filter((t) => t.type === "CREDIT" && t.note.startsWith("Rachat")).reduce((a, t) => a + t.amountCents, 0);

  const oddsMap = await packOddsMany(packs.map((p) => p.id));
  const oddsByPack = packs.map((p) => oddsMap.get(p.id)!);

  return (
    <section className="mx-auto max-w-5xl px-5 py-10">
      <span className="pill pill-gold">Exploitation</span>
      <h1 className="h-display mt-3 text-2xl">Console</h1>

      {seed === "ok" && <p className="mt-3 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-[11px]">Catalogue régénéré : {sk} paquets, {sp} pièces.</p>}
      {seed === "skip" && <p className="mt-3 rounded-lg border border-gold/30 bg-gold/10 px-3 py-2 text-[11px]">Catalogue déjà présent. Utilise « Régénérer » pour écraser.</p>}

      <div className="mt-4 rounded-xl border border-gold/25 bg-gold/[.045] p-4">
        <p className="label-gold">Catalogue</p>
        
        <p className="mt-1 text-[11px] text-ink/45">{packs.length} boxes · {products.length} pièces au catalogue.</p>
        <p className="mt-1 text-[10px] leading-5 text-ink/35">La synchronisation restaure le stock de démonstration défini dans le catalogue pour les références importées. Vérifie la disponibilité réelle avant toute vente ou expédition.</p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <RepairCatalogueButton />\n          <form action={syncBoxMembershipsAction}><button className="btn btn-sm btn-ghost">Réparer les affectations des boxes</button></form>
          <form action={seedProductsOnlyAction}><button className="btn btn-sm btn-ghost">Ajouter les pièces manquantes</button></form>
          <form action={recomputeRarityAction}><button className="btn btn-sm btn-ghost">Recalculer les raretés</button></form>
          <form action={seedAction}><input type="hidden" name="force" value="1" /><button className="btn btn-sm btn-ghost">Régénérer (écrase tout)</button></form>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {[["Chiffre d'affaires", formatPrice(revenue, currency)], ["Rachats payés", formatPrice(buyback, currency)], ["Tirages", String(items.length)]].map(([l, v]) => (
          <div key={l} className="card p-4"><p className="label">{l}</p><p className="mt-1 text-lg font-extrabold">{v}</p></div>
        ))}
      </div>
      <div className="kv mt-3"><span className="kv-k">Marge brute estimée</span><span className="font-semibold">{formatPrice(revenue - buyback, currency)}</span></div>

      <h2 className="h-display mt-8 border-b border-white/10 pb-2 text-lg">Économie</h2>
      <p className="mt-2 text-[10.5px] text-white/35">Le RTP fixe la marge : prix = espérance ÷ RTP. Les poids pilotent la distribution.</p>
      <div className="mt-3 space-y-2">
        {packs.map((p, idx) => {
          const odds = oddsByPack[idx];
          let w: Record<string, number> = {};
          try { w = JSON.parse(p.rarityWeights); } catch {}
          return (
            <div key={p.id} className="rounded-xl border border-gold/25 bg-gold/[.045] p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="label-gold">{p.tier}</p>
                  <p className="font-semibold">{p.name}</p>
                </div>
                <div className="text-right text-[11px]">
                  <p className="label">Prix · marge</p>
                  <p className={odds.marginPct < 30 ? "text-rose-300" : ""}>{formatPrice(odds.priceCents, currency)} · {odds.marginPct.toFixed(0)} %</p>
                </div>
              </div>
              <form action={setPackEconomyAction} className="mt-2.5">
                <input type="hidden" name="packId" value={p.id} />
                <div className="flex flex-wrap items-end gap-2">
                  <label className="block">
                    <span className="label">RTP %</span>
                    <input name="rtp" type="number" step="1" min="30" max="95" defaultValue={(p.rtp * 100).toFixed(0)} className="mt-1 w-16 px-2 py-1" />
                  </label>
                  {RARITY_ORDER.map((r) => (
                    <label key={r} className="block">
                      <span className="label">{RARITY_LABEL[r]}</span>
                      <input name={`w_${r}`} type="number" step="0.01" min="0" defaultValue={w[r] ?? 0} className="mt-1 w-16 px-2 py-1" />
                    </label>
                  ))}
                  <label className="flex items-center gap-1.5 pb-2 text-[10px] text-white/50">
                    <input type="checkbox" name="active" value="1" defaultChecked={p.active} className="h-3 w-3" />
                    active
                  </label>
                  <button className="btn btn-sm">Appliquer</button>
                  <button formAction={resetWeightsAction} className="pill">poids par défaut</button>
                </div>
              </form>
              <form action={setPriceOverrideAction} className="mt-2 flex flex-wrap items-end gap-2 border-t border-white/10 pt-2">
                <input type="hidden" name="packId" value={p.id} />
                <label className="block">
                  <span className="label">Prix forcé € (vide = auto)</span>
                  <input name="price" type="number" step="0.01" min="1" defaultValue={odds.forced ? (odds.priceCents / 100).toFixed(2) : ""} placeholder="auto" className="mt-1 w-24 px-2 py-1" />
                </label>
                <button className="btn btn-sm">Fixer</button>
                <button formAction={clearPriceOverrideAction} className="pill">Effacer le prix forcé</button>
                <span className={`pill ${odds.forced ? "border-gold/50 text-gold2" : ""}`}>{odds.forced ? "prix manuel" : `auto ${formatPrice(odds.autoPriceCents, currency)}`}</span>
              </form>
              <p className="mt-1.5 text-[10px] text-white/35">
                Espérance {formatPrice(odds.expectedValueCents, currency)} · chance de dépasser {odds.payoutChancePct.toFixed(1)} %
              </p>
            </div>
          );
        })}
      </div>

      <h2 className="h-display mt-8 border-b border-white/10 pb-2 text-lg">Clients</h2>
      <table className="mt-2 w-full border-collapse text-[11px]">
        <thead><tr className="border-b border-white/20 text-left text-[7.5px] uppercase tracking-[.18em] text-white/30">
          <th className="py-2">Compte</th><th>Solde</th><th>Rôle</th><th>Statut</th><th>Ajuster</th></tr></thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="border-b border-white/10">
              <td className="py-1.5">{u.name}<div className="label">{u.email}</div></td>
              <td className="tabular-nums">{formatPrice(u.balanceCents, currency)}</td>
              <td>
                <form action={toggleRoleAction}>
                  <input type="hidden" name="userId" value={u.id} />
                  <button className="pill">{u.role}</button>
                </form>
              </td>
              <td>{u.suspended ? <span className="pill border-rose-400/40 text-rose-300">suspendu</span> : <span className="pill">actif</span>}</td>
              <td>
                <div className="flex flex-wrap items-center gap-1">
                  <form action={adjustBalanceAction} className="flex gap-1">
                    <input type="hidden" name="userId" value={u.id} />
                    <input name="amount" type="number" step="0.01" placeholder="±€" className="w-20 px-2 py-1" />
                    <button className="btn btn-sm btn-ghost">OK</button>
                  </form>
                  {u.role !== "ADMIN" && (
                    <form action={toggleSuspendAction}>
                      <input type="hidden" name="userId" value={u.id} />
                      <button className="pill">{u.suspended ? "réactiver" : "suspendre"}</button>
                    </form>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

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
