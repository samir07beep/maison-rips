import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { getCurrency } from "@/lib/currency";
import { formatPrice, formatDate } from "@/lib/format";
import { createCryptoInvoiceAction } from "@/app/actions";

export const metadata = { title: "Portefeuille" };

export default async function WalletPage({ searchParams }: { searchParams: Promise<{ erreur?: string; paiement?: string }> }) {
  const { erreur, paiement } = await searchParams;
  const user = await currentUser();
  if (!user) redirect("/connexion");
  const currency = await getCurrency();

  const tx = await prisma.transaction.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 40 });

  return (
    <section className="mx-auto max-w-3xl px-5 py-11">
      <span className="pill pill-gold">Solde de la maison</span>
      <h1 className="mt-3 text-3xl font-extrabold tracking-[-.04em]">{formatPrice(user.balanceCents, currency)}</h1>
      <p className="mt-1 text-[12px] text-ink/40">Disponible. Crédits de rachat versés instantanément.</p>

      {paiement === "retour" && <p className="mt-3 rounded-lg border border-sky-400/30 bg-sky-400/10 px-3 py-2 text-[11px]">Retour du paiement reçu. Votre solde sera crédité après confirmation sécurisée du prestataire.</p>}
      {paiement === "annule" && <p className="mt-3 rounded-lg border border-white/10 bg-white/[.04] px-3 py-2 text-[11px]">Paiement annulé. Aucun montant n’a été débité.</p>}
      {erreur === "paiement_indisponible" && <p className="mt-3 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-[11px]">Le paiement est temporairement indisponible. Réessayez plus tard.</p>}
      {erreur === "montant" && (
        <p className="mt-3 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-[11px]">
          Montant minimum : 10 €.
        </p>
      )}

      <div className="mt-5 grid grid-cols-3 gap-2">
        {[100, 300, 750].map((a) => (
          <form key={a} action={createCryptoInvoiceAction}>
            <input type="hidden" name="amount" value={a} />
            <button className="card w-full p-4 text-left transition hover:border-gold/40">
              <p className="label">Recharger</p>
              <p className="mt-1 text-lg font-bold">{formatPrice(a * 100, "EUR")}</p>
            </button>
          </form>
        ))}
      </div>

      <form action={createCryptoInvoiceAction} className="card mt-3 p-4">
        <p className="label mb-2">Montant libre · EUR</p>
        <div className="flex gap-2">
          <input name="amount" type="number" min={10} max={5000} step="0.01" placeholder="Montant en euros" required />
          <button className="btn">Ajouter</button>
        </div>
        <p className="mt-2 text-[10px] text-ink/30">
          Paiement en cryptomonnaie via NOWPayments. Le solde est crédité uniquement après confirmation définitive du réseau et du prestataire.
        </p>
      </form>

      <div className="mt-8 border-t border-line10 pt-5">
        <div className="mb-2 flex justify-between">
          <h2 className="h-display text-lg">Transactions</h2>
          <span className="label">{tx.length} lignes</span>
        </div>
        {tx.map((t) => (
          <div key={t.id} className="kv">
            <div>
              <p className="text-[12px]">{t.note}</p>
              <p className="label">{formatDate(t.createdAt)}</p>
            </div>
            <span className={t.type === "CREDIT" ? "text-emerald-400" : ""}>
              {t.type === "CREDIT" ? "+" : "−"}{formatPrice(t.amountCents, currency)}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
