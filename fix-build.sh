#!/usr/bin/env bash
set -uo pipefail
ROOT="$(pwd)"
for T in "." "maison-rips"; do
  [ -f "$ROOT/$T/package.json" ] || continue
  ( cd "$ROOT/$T"
    echo "── $(pwd)"
    w() { mkdir -p "$(dirname "$1")"; cat > "$1"; }

    python3 - <<'PY'
import pathlib
p = pathlib.Path("app/actions.ts"); t = p.read_text()
need = []
if "importProductsAction" not in t: need.append("import")
if "toggleMembershipAction" not in t: need.append("memb")
if "deleteProductAction" not in t: need.append("delp")
if "deleteUserAction" not in t: need.append("delu")
if not need:
    print("  = actions présentes")
else:
    t = t.rstrip() + '''

export async function importProductsAction(formData: FormData) {
  await logAdmin("import", "catalogue");
  const raw = String(formData.get("rows") || "");
  const { rarityFor } = await import("@/lib/pricing");
  let n = 0;
  for (const line of raw.split("\\n")) {
    const c = line.split("|").map((x) => x.trim());
    if (c.length < 5 || !c[0] || !c[1] || !c[2]) continue;
    const [slug, name, brand, category, eur, stock] = c;
    const price = Number(eur);
    if (!Number.isFinite(price) || price <= 0) continue;
    const b = await prisma.brand.upsert({ where: { name: brand }, update: {}, create: { name: brand } });
    await prisma.product.upsert({
      where: { slug },
      update: { name, category: category || "Accessoires", priceCents: Math.round(price * 100), stock: Math.max(0, Math.floor(Number(stock) || 0)) },
      create: {
        slug, name, category: category || "Accessoires", condition: "Neuf", rarity: rarityFor(price),
        priceCents: Math.round(price * 100), costCents: Math.round(price * 100 * 0.62),
        stock: Math.max(0, Math.floor(Number(stock) || 0)), imageKeys: "[]", brandId: b.id,
      },
    });
    n++;
  }
  revalidatePath("/admin/catalogue");
  redirect(`/admin/catalogue?import=${n}`);
}

export async function toggleMembershipAction(formData: FormData) {
  await logAdmin("affectation", String(formData.get("productId")));
  const productId = String(formData.get("productId"));
  const packIds = formData.getAll("packIds").map(String);
  const packs = await prisma.pack.findMany({ select: { id: true } });
  for (const p of packs) {
    const inIt = packIds.includes(p.id);
    const exists = await prisma.packItem.findUnique({ where: { packId_productId: { packId: p.id, productId } } });
    if (inIt && !exists) await prisma.packItem.create({ data: { packId: p.id, productId, weight: 1 } });
    else if (!inIt && exists) await prisma.packItem.delete({ where: { id: exists.id } });
  }
  revalidatePath("/admin/catalogue");
}

export async function deleteProductAction(formData: FormData) {
  await logAdmin("pièce supprimée", String(formData.get("productId")));
  const id = String(formData.get("productId"));
  await prisma.$transaction([
    prisma.packItem.deleteMany({ where: { productId: id } }),
    prisma.listing.deleteMany({ where: { productId: id } }),
    prisma.item.updateMany({ where: { productId: id }, data: { status: "SOLD" } }),
    prisma.product.delete({ where: { id } }),
  ]);
  revalidatePath("/admin/catalogue");
}

export async function deleteUserAction(formData: FormData) {
  const admin = await logAdmin("compte supprimé", String(formData.get("userId")));
  const id = String(formData.get("userId"));
  if (id === admin.id) redirect("/admin/utilisateurs");
  await prisma.$transaction([
    prisma.shipment.deleteMany({ where: { userId: id } }),
    prisma.listing.deleteMany({ where: { sellerId: id } }),
    prisma.item.deleteMany({ where: { userId: id } }),
    prisma.order.deleteMany({ where: { userId: id } }),
    prisma.transaction.deleteMany({ where: { userId: id } }),
    prisma.user.delete({ where: { id } }),
  ]);
  revalidatePath("/admin/utilisateurs");
}
'''
    p.write_text(t); print("  ✓ actions ajoutées :", ", ".join(need))
PY

    w app/admin/catalogue/page.tsx <<'F_EOF'
import { prisma } from "@/lib/db";
import { getCurrency } from "@/lib/currency";
import { formatPrice } from "@/lib/format";
import { RARITY_CLASS, RARITY_LABEL } from "@/lib/pricing";
import { deleteProductAction, importProductsAction, setProductImageAction, toggleMembershipAction, updateStockAction } from "@/app/actions";

export const metadata = { title: "Catalogue" };

export default async function CataloguePage({ searchParams }: { searchParams: Promise<{ q?: string; import?: string }> }) {
  const { q, import: imported } = await searchParams;
  const currency = await getCurrency();
  const search = (q ?? "").trim();

  const [products, packs] = await Promise.all([
    prisma.product.findMany({
      where: search ? { OR: [{ name: { contains: search } }, { slug: { contains: search } }] } : {},
      include: { brand: true, packItems: true },
      orderBy: { priceCents: "desc" }, take: 150,
    }),
    prisma.pack.findMany({ orderBy: { priceCents: "asc" } }),
  ]);

  return (
    <section className="mx-auto max-w-6xl px-5 py-10">
      <span className="pill pill-gold">Catalogue</span>
      <h1 className="h-display mt-3 text-2xl">Pièces & affectation</h1>

      {imported && <p className="mt-3 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-[11px]">{imported} ligne(s) importée(s).</p>}

      <form className="mt-4 flex gap-2">
        <input name="q" defaultValue={search} placeholder="Rechercher une pièce…" />
        <button className="btn btn-sm">Filtrer</button>
      </form>

      <div className="mt-5 rounded-xl border border-gold/25 bg-gold/[.045] p-4">
        <p className="label-gold">Import en masse</p>
        <p className="mt-1 text-[10.5px] leading-relaxed text-white/40">
          Une pièce par ligne : <code className="text-white/70">slug|nom|marque|catégorie|prix€|stock</code>. La rareté se déduit du prix. Un slug existant met à jour.
        </p>
        <form action={importProductsAction} className="mt-2">
          <textarea name="rows" rows={4} placeholder="sac-vintage-90|Sac vintage 90|Gucci|Sacs|1450|2" className="font-mono text-[11px]" />
          <button className="btn btn-sm mt-2">Importer</button>
        </form>
      </div>

      <p className="mt-6 text-[10px] uppercase tracking-[.18em] text-white/30">{products.length} pièces</p>
      <table className="mt-2 w-full border-collapse text-[11px]">
        <thead><tr className="border-b border-white/20 text-left text-[7.5px] uppercase tracking-[.18em] text-white/30">
          <th className="py-2">Pièce</th><th>Rareté</th><th>Valeur</th><th>Stock</th><th>Paquets</th><th /></tr></thead>
        <tbody>
          {products.map((p) => {
            const inPacks = new Set(p.packItems.map((i) => i.packId));
            return (
              <tr key={p.id} className="border-b border-white/10">
                <td className="py-1.5">{p.brand.name} — {p.name}<div className="label">{p.slug}</div></td>
                <td className={`text-[8px] font-bold uppercase ${RARITY_CLASS[p.rarity]}`}>{RARITY_LABEL[p.rarity]}</td>
                <td>{formatPrice(p.priceCents, currency)}</td>
                <td className="w-20">
                  <form action={updateStockAction} id={`s-${p.id}`} className="flex gap-1">
                    <input type="hidden" name="productId" value={p.id} />
                    <input name="stock" type="number" defaultValue={p.stock} className="px-2 py-1" />
                  </form>
                </td>
                <td>
                  <form action={toggleMembershipAction} className="flex flex-wrap items-center gap-1.5">
                    <input type="hidden" name="productId" value={p.id} />
                    {packs.map((pk) => (
                      <label key={pk.id} className="flex items-center gap-1 text-[9px] text-white/45">
                        <input type="checkbox" name="packIds" value={pk.id} defaultChecked={inPacks.has(pk.id)} className="h-3 w-3" />
                        {pk.tier.slice(0, 4)}
                      </label>
                    ))}
                    <button className="pill">OK</button>
                  </form>
                </td>
                <td>
                  <div className="flex flex-wrap gap-1">
                    <button form={`s-${p.id}`} className="pill">stock</button>
                    <form action={setProductImageAction} className="flex gap-1">
                      <input type="hidden" name="productId" value={p.id} />
                      <input name="url" placeholder="URL image" className="w-28 px-1 py-0.5 text-[9px]" />
                      <button className="pill">img</button>
                    </form>
                    <form action={deleteProductAction}>
                      <input type="hidden" name="productId" value={p.id} />
                      <button className="pill border-rose-400/40 text-rose-300">×</button>
                    </form>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
F_EOF

    w app/admin/utilisateurs/page.tsx <<'F_EOF'
import { prisma } from "@/lib/db";
import { getCurrency } from "@/lib/currency";
import { formatPrice, formatDate } from "@/lib/format";
import { adjustBalanceAction, deleteUserAction, resetPasswordAction, toggleRoleAction, toggleSuspendAction } from "@/app/actions";

export const metadata = { title: "Clients" };

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const currency = await getCurrency();
  const search = (q ?? "").trim();

  const users = await prisma.user.findMany({
    where: search ? { OR: [{ name: { contains: search } }, { email: { contains: search } }] } : {},
    orderBy: { createdAt: "desc" }, take: 100,
    include: { _count: { select: { items: true, orders: true } } },
  });

  return (
    <section className="mx-auto max-w-6xl px-5 py-10">
      <span className="pill pill-gold">Clients</span>
      <h1 className="h-display mt-3 text-2xl">Comptes</h1>
      <p className="mt-1 text-[11px] text-white/40">{users.length} compte(s). Un compte suspendu ne peut plus se connecter ni sceller.</p>

      <form className="mt-4 flex gap-2">
        <input name="q" defaultValue={search} placeholder="Nom ou email…" />
        <button className="btn btn-sm">Filtrer</button>
      </form>

      <table className="mt-4 w-full border-collapse text-[11px]">
        <thead><tr className="border-b border-white/20 text-left text-[7.5px] uppercase tracking-[.18em] text-white/30">
          <th className="py-2">Compte</th><th>Solde</th><th>Sceaux</th><th>Rôle</th><th>Ajuster</th><th /></tr></thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className={`border-b border-white/10 ${u.suspended ? "bg-rose-400/[.04]" : ""}`}>
              <td className="py-1.5">
                {u.name}
                <div className="label">{u.email} · {formatDate(u.createdAt)}</div>
                {u.suspended && <span className="pill mt-1 border-rose-400/40 text-rose-300">suspendu</span>}
              </td>
              <td className="tabular-nums">{formatPrice(u.balanceCents, currency)}</td>
              <td className="tabular-nums">{u._count.items}</td>
              <td>
                <form action={toggleRoleAction}>
                  <input type="hidden" name="userId" value={u.id} />
                  <button className="pill">{u.role}</button>
                </form>
              </td>
              <td>
                <form action={adjustBalanceAction} className="flex gap-1">
                  <input type="hidden" name="userId" value={u.id} />
                  <input name="amount" type="number" step="0.01" placeholder="±€" className="w-20 px-2 py-1" />
                  <button className="btn btn-sm btn-ghost">OK</button>
                </form>
              </td>
              <td>
                <div className="flex flex-wrap gap-1">
                  <form action={toggleSuspendAction}>
                    <input type="hidden" name="userId" value={u.id} />
                    <button className="pill">{u.suspended ? "réactiver" : "suspendre"}</button>
                  </form>
                  <form action={resetPasswordAction} className="flex gap-1">
                    <input type="hidden" name="userId" value={u.id} />
                    <input name="password" placeholder="mot de passe" className="w-24 px-1 py-0.5 text-[9px]" />
                    <button className="pill">mdp</button>
                  </form>
                  <form action={deleteUserAction}>
                    <input type="hidden" name="userId" value={u.id} />
                    <button className="pill border-rose-400/40 text-rose-300">supprimer</button>
                  </form>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
F_EOF
    echo "  ✓ pages créées"
  )
done
echo "Terminé."