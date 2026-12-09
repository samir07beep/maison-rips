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
