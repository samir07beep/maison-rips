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
    <section className="border-b border-line10 bg-white">
      <div className="mx-auto grid max-w-6xl gap-9 px-5 py-11 lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:gap-14 lg:py-16">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="pill pill-gold">Boxes scellées</span>
            <span className="pill">cotes publiées</span>
          </div>

          <h1 className="h-display mt-4 text-[clamp(2.3rem,8vw,3.9rem)] leading-[.9]">
            Le sceau<span className="text-gold">.</span>
            <span className="h-serif block text-gold2">tombe.</span>
          </h1>

          <p className="mt-3 max-w-md text-[13px] leading-relaxed text-ink/60 sm:text-[14px]">
            Maroquinerie, horlogerie et pièces de créateur dans des boxes closes.
            Prix calculé, probabilités publiées, tirage serveur.
          </p>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center">
            <Link href="/paquets" className="btn w-full sm:w-auto">Ouvrir une box</Link>
            <Link href="/fonctionnement" className="btn btn-ghost w-full sm:w-auto">Voir les cotes</Link>
          </div>

          <dl className="mt-7 grid max-w-md grid-cols-3 gap-2">
            {[
              ["Ouvertes", opened.toLocaleString("fr-FR")],
              ["Plus gros gain", formatPrice(biggestCents, currency)],
              ["Chance moyenne", `${chancePct.toFixed(1)} %`],
            ].map(([l, v]) => (
              <div key={l} className="rounded-xl border border-line10 bg-white px-2.5 py-2">
                <dt className="text-[6.5px] uppercase tracking-[.16em] text-ink/35">{l}</dt>
                <dd className="mt-0.5 truncate text-[12px] font-bold tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        {main && (
          <div className="grid grid-cols-2 gap-3">
            <Link href="/paquets" className="col-span-2 group block overflow-hidden rounded-2xl border border-line10 bg-white">
              <ProductImage
                srcs={main.srcs}
                alt={`${main.brand} ${main.name}`}
                brand={main.brand}
                className="h-44 w-full sm:h-56"
              />
              <div className="flex items-center justify-between gap-3 border-t border-line10 px-3 py-2.5">
                <div className="min-w-0">
                  <p className="label">{main.brand}</p>
                  <p className="truncate text-[11.5px] font-medium">{main.name}</p>
                </div>
                <span className="shrink-0 text-[11.5px] font-bold text-gold">{formatPrice(main.priceCents, currency)}</span>
              </div>
            </Link>

            {rest.slice(0, 2).map((s, i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-line10 bg-white">
                <ProductImage srcs={s.srcs} alt={`${s.brand} ${s.name}`} brand={s.brand} className="h-24 w-full sm:h-28" />
                <div className="border-t border-line10 px-2.5 py-2">
                  <p className="truncate text-[9.5px] text-ink/50">{s.brand}</p>
                  <p className="truncate text-[10px] font-semibold text-gold">{formatPrice(s.priceCents, currency)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {wins.length > 0 && (
        <div className="relative overflow-hidden border-t border-line10 bg-white py-2">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-white to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-white to-transparent" />
          <div className="flex w-max animate-marquee gap-6 px-4">
            {loop.map((w, i) => (
              <span key={i} className="flex shrink-0 items-center gap-1.5 text-[9px] uppercase tracking-[.14em] text-ink/40">
                <span className="text-gold">◆</span>
                {w.brand} {w.name}
                <span className="font-bold text-ink/70">{formatPrice(w.priceCents, currency)}</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
