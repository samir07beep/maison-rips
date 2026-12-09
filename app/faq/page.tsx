import Link from "next/link";

export const metadata = { title: "FAQ" };

const QS: [string, string][] = [
  ["Les produits sont-ils réels ?", "Oui. Chaque ligne est une pièce nommée et vérifiable des maisons listées. Les photographies de cette démonstration sont des visuels éditoriaux sous licence, associés par catégorie ; la production se branche sur un flux produit par référence."],
  ["Comment les valeurs sont-elles fixées ?", "Prix de détail indicatifs des maisons, ou comparables de revente vérifiés, contrôlés à la date du pied de page. Ce ne sont pas des expertises."],
  ["Les probabilités sont-elles fixes ?", "Les poids sont fixés par la maison ; les pourcentages évoluent avec le stock. Les deux sont publiés intégralement."],
  ["Quel est le taux de rachat ?", "62 % de la valeur vérifiée, crédités instantanément. Configurable côté admin et annoncé avant la revente."],
  ["Deux clients peuvent-ils obtenir la dernière pièce ?", "Non. L'allocation est sérialisée côté serveur et le compteur décrémente dans la même transaction que le tirage."],
  ["Quels sont les délais d'expédition ?", "Courrier assuré, deux à quatre jours en France, cinq à huit à l'international. Signature requise, valeur déclarée."],
  ["Les pièces arrivent-elles authentifiées ?", "Chaque pièce part avec son rapport d'état et son dossier de provenance. Ce qui échoue à la réception n'est jamais scellé."],
  ["Quelles devises sont acceptées ?", "EUR par défaut, USD et CAD en affichage. Le règlement se fait en EUR."],
  ["Qu'est-ce qui n'est pas inclus ?", "Taxes et droits hors du pays de destination, et ce que la douane restreint."],
];

export default function FaqPage() {
  return (
    <section className="mx-auto max-w-3xl px-5 py-11">
      <span className="pill pill-gold">Support</span>
      <h1 className="h-display mt-3 text-3xl">Questions</h1>
      <p className="mt-2 text-[13px] text-white/45">Les réponses que nous voudrions lire si nous achetions.</p>

      <div className="mt-5">
        {QS.map(([q, a]) => (
          <details key={q} className="group border-b border-white/10">
            <summary className="flex cursor-pointer list-none justify-between gap-4 py-3.5 text-[13px] font-medium">
              {q}<span className="text-gold group-open:hidden">+</span><span className="hidden text-gold group-open:block">–</span>
            </summary>
            <p className="pb-4 text-[12px] leading-relaxed text-white/45">{a}</p>
          </details>
        ))}
      </div>

      <div className="card mt-6 p-5">
        <p className="font-serif text-lg">Toujours sans réponse</p>
        <p className="mt-1 text-[11px] text-white/35">Le bureau répond sous un jour ouvré.</p>
        <Link href="/contact" className="btn btn-sm mt-3">Contacter le bureau</Link>
      </div>
    </section>
  );
}
