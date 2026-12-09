export const metadata = { title: "La maison" };

export default function AboutPage() {
  return (
    <section className="mx-auto max-w-3xl px-5 py-11">
      <span className="pill pill-gold">La maison</span>
      <h1 className="h-display mt-3 text-3xl">Une boutique avec une enveloppe <span className="h-serif">scellée</span></h1>
      <p className="mt-3 text-[13px] leading-relaxed text-white/50">
        Maison Rips est née d'une irritation : le commerce de l'inconnu cache généralement ses propres calculs.
        Nous avons gardé le frisson et publié l'arithmétique.
      </p>

      <div className="mt-6 grid grid-cols-3 gap-2">
        {[["Maisons", "19"], ["Lignes", "47"], ["Probabilités publiées", "100 %"]].map(([l, v]) => (
          <div key={l} className="card p-4">
            <p className="label">{l}</p>
            <p className="mt-1 text-xl font-extrabold">{v}</p>
          </div>
        ))}
      </div>

      <p className="mt-6 text-[13px] leading-relaxed text-white/50">
        L'équipe de réception photographie et note chaque pièce avant son scellage dans un palier. Rien n'entre
        dans une allocation sans rapport d'état ni ligne de provenance. Quand le stock s'épuise, la ligne quitte
        l'ensemble et les probabilités se recalculent publiquement.
      </p>
      <p className="mt-3 text-[13px] leading-relaxed text-white/50">
        Nous ne sommes pas un marché d'inconnus et pas une loterie. Nous sommes une boutique qui vend dans le noir,
        et qui vous dit exactement ce qu'il y a dans le noir.
      </p>

      <h2 className="h-display mt-8 text-lg">Principes</h2>
      <div className="mt-3">
        {[
          ["Publier les calculs", "Probabilités, valeurs et stock sur chaque page, recalculés en direct."],
          ["Sérialiser le tirage", "Côté serveur, transaction unique, aucun override après achat."],
          ["Noter avant de sceller", "Photographies de réception et rapports d'état précèdent l'allocation."],
          ["Prix honnêtes", "Valeurs contrôlées et datées. Aucun chiffre de marché inventé."],
        ].map(([t, d]) => (
          <div key={t} className="kv">
            <span className="kv-k w-40 shrink-0">{t}</span>
            <span className="text-right text-[12px]">{d}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
