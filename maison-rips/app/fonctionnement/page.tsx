import Link from "next/link";

export const metadata = { title: "Fonctionnement" };

export default function HowPage() {
  return (
    <section className="mx-auto max-w-3xl px-5 py-11">
      <span className="pill pill-gold">Mécanique</span>
      <h1 className="h-display mt-3 text-3xl">Rien de caché, rien de <span className="h-serif">retiré</span></h1>
      <p className="mt-2 text-[13px] leading-relaxed text-white/50">
        Une allocation scellée est un jeu de probabilités publié, attaché à un prix fixe. Le tirage s'exécute côté serveur
        contre le stock réel, et l'enregistrement est écrit avant que vous ne voyiez le résultat.
      </p>

      <div className="mt-6 space-y-2">
        {[
          ["Le tirage", "Chaque paquet stocke un poids par produit. À l'achat, les poids sont sommés sur les seules lignes en stock, une valeur aléatoire est tirée, et la ligne atteinte est décrémentée. Les lignes à zéro sont ignorées, jamais retirées."],
          ["Les probabilités publiées", "Chaque page de paquet liste toutes les issues, avec le pourcentage par ligne et le stock restant. Les pourcentages évoluent avec l'inventaire — c'est la distribution réelle."],
          ["La valeur attendue", "La VA est la moyenne pondérée des valeurs produits sur ces mêmes poids, recalculée à chaque chargement pour ne jamais diverger du tableau."],
          ["Quatre sorties", "Conserver, revendre au taux annoncé, mettre en vente, ou expédier en assuré. Chaque route écrit une transaction."],
        ].map(([t, d]) => (
          <div key={t} className="card p-5">
            <p className="text-sm font-semibold">{t}</p>
            <p className="mt-1 text-[11px] leading-relaxed text-white/35">{d}</p>
          </div>
        ))}
      </div>

      <h2 className="h-display mt-8 text-lg">Ce que nous ne promettons pas</h2>
      <p className="mt-2 text-[12px] leading-relaxed text-white/45">
        Un paquet n'est pas un produit d'investissement et aucun rendement n'est garanti. Les valeurs sont des prix
        de détail indicatifs ou des comparables vérifiés à la date affichée, pas des expertises. Les probabilités
        décrivent une probabilité, pas l'issue d'un sceau particulier.
      </p>

      <div className="mt-6 flex gap-2">
        <Link href="/paquets" className="btn">Explorer les paquets</Link>
        <Link href="/faq" className="btn btn-ghost">Lire la FAQ</Link>
      </div>
    </section>
  );
}
