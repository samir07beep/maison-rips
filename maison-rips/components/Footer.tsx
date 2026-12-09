import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-10 border-t border-white/10 bg-gradient-to-b from-transparent to-gold/[.045]">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 sm:grid-cols-3">
        <div>
          <p className="max-w-xs text-[10.5px] leading-relaxed text-white/35">
            Une maison à enveloppes scellées pour la mode de créateur, l'horlogerie fine et les accessoires rares.
            Chaque allocation est séquencée côté serveur et publiée intégralement.
          </p>
          <p className="mt-4 text-3xl font-extrabold uppercase leading-[.9] tracking-[-.04em] text-white/10">
            Maison<br />Rips
          </p>
        </div>
        <div>
          <h5 className="label mb-2.5">Maison</h5>
          {[["/maison", "À propos"], ["/paquets", "Collections"], ["/marche", "Marché"], ["/faq", "FAQ"]].map(([h, l]) => (
            <Link key={h} href={h} className="block py-0.5 text-[11px] text-white/50 hover:text-gold">{l}</Link>
          ))}
        </div>
        <div>
          <h5 className="label mb-2.5">Compte</h5>
          {[["/compte", "Tableau de bord"], ["/portefeuille", "Portefeuille"], ["/collection", "Collection"], ["/contact", "Contact"], ["/admin", "Admin"]].map(([h, l]) => (
            <Link key={h} href={h} className="block py-0.5 text-[11px] text-white/50 hover:text-gold">{l}</Link>
          ))}
        </div>
      </div>
      <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 border-t border-white/10 px-5 py-4 text-[8px] uppercase tracking-[.16em] text-white/30">
        <span>© 2026 Maison Rips — démonstration</span>
        <span>Prix indicatifs · vérifiés le 09/12/2026</span>
      </div>
    </footer>
  );
}
