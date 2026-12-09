import { prisma } from "@/lib/db";
import { getSetting } from "@/lib/settings";
import { formatDate } from "@/lib/format";
import { saveSettingsAction } from "@/app/actions";

export const metadata = { title: "Réglages" };

export default async function SettingsPage() {
  const [rate, welcome, logs] = await Promise.all([
    getSetting("buybackRate", "62"),
    getSetting("welcomeCents", "60000"),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 30 }),
  ]);

  return (
    <section className="mx-auto max-w-3xl px-5 py-10">
      <span className="pill pill-gold">Réglages</span>
      <h1 className="h-display mt-3 text-2xl">Paramètres maison</h1>

      <form action={saveSettingsAction} className="card mt-4 space-y-3 p-5">
        <div>
          <p className="label mb-1.5">Taux de rachat (%)</p>
          <input name="buybackRate" type="number" min="0" max="100" defaultValue={rate} />
          <p className="mt-1 text-[10px] text-white/30">Part de la valeur versée au client qui revend.</p>
        </div>
        <div>
          <p className="label mb-1.5">Crédit de bienvenue (€)</p>
          <input name="welcome" type="number" min="0" step="1" defaultValue={Number(welcome) / 100} />
        </div>
        <button className="btn w-full">Enregistrer</button>
      </form>

      <h2 className="h-display mt-8 border-b border-white/10 pb-2 text-lg">Journal</h2>
      {logs.length === 0 ? <p className="mt-2 text-[11px] text-white/30">Vide.</p> : logs.map((l) => (
        <div key={l.id} className="kv">
          <div><p className="text-[11.5px]">{l.action}</p><p className="label">{l.detail}</p></div>
          <span className="label">{formatDate(l.createdAt)}</span>
        </div>
      ))}
    </section>
  );
}
