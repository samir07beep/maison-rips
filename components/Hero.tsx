import Link from "next/link";
import ProductImage from "./ProductImage";
import { formatPrice, type Currency } from "@/lib/format";

type Shot = { srcs: string[]; brand: string; name: string; priceCents: number };
type Props = {
  shots: Shot[];
  currency: Currency;
  opened: number;
  biggestCents: number;
  wins: { name: string; brand: string; priceCents: number }[];
  chancePct: number;
};

export default function Hero({ shots, currency, opened, biggestCents, wins, chancePct }: Props) {
  const loop = [...wins, ...wins];
  const [main, ...rest] = shots;

  return (
    <section className="relative isolate overflow-hidden border-b border-white/10 bg-[#0C0B12]">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_18%_20%,rgba(124,58,237,.22),transparent_42%),radial-gradient(ellipse_at_88%_5%,rgba(14,165,233,.12),transparent_35%)]" />
      <div className="mx-auto grid max-w-[1440px] gap-8 px-4 py-9 sm:px-6 sm:py-12 lg:grid-cols-[.9fr_1.1fr] lg:items-center lg:gap-12 lg:py-16">
        <div className="relative z-10">
          <div className="flex flex-wrap items-center gap-2">
            <span className="pill pill-gold"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" /> Boxes scellées</span>
            <span className="pill">Probabilités publiées</span>
          </div>
          <h1 className="h-display mt-5 text-[clamp(2.8rem,7vw,5.7rem)] text-white">
            Ouvre.<br/><span className="bg-gradient-to-r from-violet-300 via-fuchsia-300 to-sky-300 bg-clip-text text-transparent">Découvre.</span><br/>Possède.
          </h1>
          <p className="mt-5 max-w-lg text-[13px] leading-7 text-white/55 sm:text-[14px]">
            Des pièces de créateurs, des sneakers et des objets rares. Choisis ton coffre, découvre les issues et tente ta prochaine belle trouvaille.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <Link href="/paquets" className="btn w-full shadow-[0_12px_36px_-14px_rgba(139,92,246,.9)] sm:w-auto">Explorer les boxes <span aria-hidden>↗</span></Link>
            <Link href="/fonctionnement" className="btn btn-ghost w-full sm:w-auto">Voir les probabilités</Link>
          </div>
          <div className="mt-8 grid max-w-lg grid-cols-3 gap-2">
            {[
              ["Ouvertures", opened.toLocaleString("fr-FR")],
              ["Plus gros lot", formatPrice(biggestCents, currency)],
              ["Chance moyenne", `${chancePct.toFixed(1)} %`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-white/10 bg-white/[.035] p-3 backdrop-blur">
                <p className="text-[7px] font-bold uppercase tracking-[.15em] text-white/35">{label}</p>
                <p className="mt-1 truncate text-[13px] font-black text-white sm:text-[15px]">{value}</p>
              </div>
            ))}
          </div>
        </div>

        {main && (
          <div className="relative">
            <div className="pointer-events-none absolute -inset-5 rounded-[35px] bg-violet-600/20 blur-[65px]" />
            <div className="relative grid grid-cols-2 gap-3 sm:gap-4">
              <Link href="/paquets" className="group relative col-span-2 overflow-hidden rounded-[26px] border border-violet-300/20 bg-[#171321] shadow-[0_24px_80px_-36px_rgba(0,0,0,.95)]">
                <div className="absolute inset-0 bg-gradient-to-br from-violet-500/20 via-transparent to-sky-500/10" />
                <div className="relative grid min-h-[270px] grid-cols-[1fr_1fr] items-center sm:min-h-[350px]">
                  <div className="z-10 p-4 sm:p-7">
                    <span className="rounded-full border border-violet-300/30 bg-violet-400/10 px-2.5 py-1 text-[7px] font-black uppercase tracking-[.2em] text-violet-200">À la une</span>
                    <p className="mt-5 text-[9px] font-bold uppercase tracking-[.25em] text-white/45">{main.brand}</p>
                    <h2 className="mt-2 text-xl font-black leading-tight text-white sm:text-3xl">{main.name}</h2>
                    <p className="mt-3 text-[12px] font-extrabold text-violet-200">{formatPrice(main.priceCents, currency)}</p>
                    <span className="mt-5 inline-flex rounded-lg bg-white px-3 py-2 text-[8px] font-black uppercase tracking-[.15em] text-[#171321] transition group-hover:bg-violet-200">Découvrir la box ↗</span>
                  </div>
                  <div className="relative h-full min-h-[270px] overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-r from-[#171321] via-transparent to-transparent" />
                    <ProductImage srcs={main.srcs} alt={`${main.brand} ${main.name}`} brand={main.brand} className="h-full min-h-[270px] bg-transparent [&_img]:p-2 [&_img]:drop-shadow-[0_24px_24px_rgba(0,0,0,.65)] sm:[&_img]:p-5" />
                  </div>
                </div>
              </Link>
              {rest.slice(0, 2).map((shot, i) => (
                <Link key={i} href="/paquets" className="group flex min-w-0 items-center gap-3 overflow-hidden rounded-2xl border border-white/10 bg-white/[.04] p-2.5 transition hover:border-violet-300/40 hover:bg-white/[.07]">
                  <ProductImage srcs={shot.srcs} alt={`${shot.brand} ${shot.name}`} brand={shot.brand} className="h-16 w-16 shrink-0 rounded-xl bg-[#191722] sm:h-20 sm:w-20" />
                  <div className="min-w-0">
                    <p className="truncate text-[8px] font-bold uppercase tracking-[.15em] text-white/40">{shot.brand}</p>
                    <p className="mt-1 line-clamp-2 text-[10px] font-bold text-white sm:text-[11px]">{shot.name}</p>
                    <p className="mt-1 text-[10px] font-black text-violet-200">{formatPrice(shot.priceCents, currency)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {wins.length > 0 && (
        <div className="relative overflow-hidden border-t border-white/10 bg-black/25 py-3">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-[#0C0B12] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-[#0C0B12] to-transparent" />
          <div className="flex w-max animate-marquee gap-7 px-4">
            {loop.map((win, i) => (
              <span key={i} className="flex shrink-0 items-center gap-2 text-[9px] font-semibold uppercase tracking-[.12em] text-white/40">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_9px_#34d399]" />
                Dernière révélation · {win.brand} {win.name}
                <span className="font-black text-violet-200">{formatPrice(win.priceCents, currency)}</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
