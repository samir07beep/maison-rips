import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { getCurrency } from "@/lib/currency";
import { formatPrice } from "@/lib/format";
import CurrencySwitch from "./CurrencySwitch";
import { logoutAction } from "@/app/actions";

const NAV = [
  ["/", "Accueil"], ["/paquets", "Mystery box"], ["/marche", "Marché"],
  ["/collection", "Collection"], ["/portefeuille", "Portefeuille"],
  ["/compte", "Compte"], ["/fonctionnement", "Fonctionnement"],
  ["/faq", "FAQ"], ["/maison", "Maison"], ["/admin", "Admin"],
];

export default async function Header() {
  const [user, currency] = await Promise.all([currentUser(), getCurrency()]);

  return (
    <header className="sticky top-0 z-40 border-b border-line10 bg-white/90 backdrop-blur-xl border-line">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 rotate-45 place-items-center border border-gold/50 bg-gradient-to-br from-gold/25 to-transparent">
            <span className="-rotate-45 font-serif text-sm italic text-gold2">MR</span>
          </span>
          <span className="leading-none">
            <span className="block text-sm font-extrabold uppercase tracking-[.14em]">
              Maison<span className="text-gold">Rips</span>
            </span>
            <span className="mt-1 block text-[6.5px] uppercase tracking-[.34em] text-ink/35">
              Le luxe, dévoilé
            </span>
          </span>
        </Link>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Link href="/portefeuille" className="flex h-8 items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-3 text-[11px] font-semibold">
                <span className="text-[7.5px] uppercase tracking-[.18em] text-gold2/60">Solde</span>
                {formatPrice(user.balanceCents, currency)}
              </Link>
              <form action={logoutAction}>
                <button className="pill h-8">Sortir</button>
              </form>
            </>
          ) : (
            <Link href="/connexion" className="btn btn-sm">Connexion</Link>
          )}
          <CurrencySwitch current={currency} />
        </div>
      </div>

      <nav className="flex gap-1.5 overflow-x-auto border-t border-line10 bg-ink/8520 px-4 py-2.5 [scrollbar-width:none]">
        {NAV.map(([href, label]) => (
          <Link key={href} href={href} className="whitespace-nowrap rounded-full border border-transparent px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[.16em] text-ink/50 transition hover:bg-ink/5 hover:text-gold">
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
