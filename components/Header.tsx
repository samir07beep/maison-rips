import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { getCurrency } from "@/lib/currency";
import { formatPrice } from "@/lib/format";
import CurrencySwitch from "./CurrencySwitch";
import { logoutAction } from "@/app/actions";

const NAV = [
  ["/paquets", "Mystery boxes"], ["/marche", "Marché"], ["/collection", "Collection"],
  ["/fonctionnement", "Équité"], ["/faq", "Aide"],
];

export default async function Header() {
  const [user, currency] = await Promise.all([currentUser(), getCurrency()]);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#09090D]/90 shadow-[0_8px_30px_-22px_rgba(0,0,0,.9)] backdrop-blur-2xl">
      <div className="mx-auto flex min-h-[68px] max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <span className="grid h-9 w-9 rotate-45 place-items-center rounded-xl border border-violet-400/50 bg-gradient-to-br from-violet-500/30 to-fuchsia-500/10 shadow-[0_0_24px_-8px_rgba(139,92,246,.8)]">
            <span className="-rotate-45 font-serif text-base italic text-violet-200">MR</span>
          </span>
          <span className="leading-none">
            <span className="block text-[13px] font-black uppercase tracking-[.13em] text-white">Maison<span className="text-violet-400">Rips</span></span>
            <span className="mt-1 block text-[6.5px] font-semibold uppercase tracking-[.34em] text-white/35">Le luxe, dévoilé</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 xl:flex">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} className="rounded-lg px-3 py-2 text-[9px] font-extrabold uppercase tracking-[.13em] text-white/55 transition hover:bg-white/[.06] hover:text-white">
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {user ? (
            <>
              <Link href="/portefeuille" className="flex h-9 items-center gap-2 rounded-xl border border-violet-400/30 bg-violet-500/10 px-3 text-[11px] font-bold text-white">
                <span className="text-[8px] font-bold uppercase tracking-[.14em] text-violet-300">Solde</span>
                {formatPrice(user.balanceCents, currency)}
              </Link>
              <form action={logoutAction}><button className="hidden rounded-lg border border-white/10 px-3 py-2 text-[8px] font-bold uppercase tracking-wider text-white/60 hover:bg-white/5 sm:block">Sortir</button></form>
            </>
          ) : (
            <Link href="/connexion" className="btn btn-sm">Connexion</Link>
          )}
          <CurrencySwitch current={currency} />
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto border-t border-white/[.06] px-3 py-2 [scrollbar-width:none] xl:hidden">
        {NAV.map(([href, label]) => (
          <Link key={href} href={href} className="whitespace-nowrap rounded-lg px-3 py-1.5 text-[8px] font-bold uppercase tracking-[.14em] text-white/50 hover:bg-white/[.06] hover:text-white">{label}</Link>
        ))}
        <Link href="/portefeuille" className="whitespace-nowrap rounded-lg px-3 py-1.5 text-[8px] font-bold uppercase tracking-[.14em] text-violet-300">Portefeuille</Link>
      </nav>
    </header>
  );
}
