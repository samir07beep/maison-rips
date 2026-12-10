import Link from "next/link";
import ProductImage from "./ProductImage";
import { candidates } from "@/lib/images";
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

  return (
    <section className="relative isolate overflow-hidden border-b border-line10">
      {/* collage */}
      <div className="absolute inset-0 -z-10">
        <div className="grid h-full grid-cols-2 sm:grid-cols-3">
          {shots.slice(0, 3).map((s, i) => (
            <div key={i} className={`relative ${i === 2 ? "hidden sm:block" : ""} ${i === 1 ? "hidden xs:block" : ""}`}>
              <ProductImage srcs={s.srcs} alt={`${s.brand} ${s.name}`} brand={s.brand} className="h-full w-full" />
            </div>
          ))}
        </div>
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(10,9,8,.82),rgba(10,9,8,.55)_40%,rgba(10,9,8,.92))] sm:bg-[linear-gradient(100deg,rgba(255,255,255,.97),rgba(255,255,255,.72)_48%,rgba(255,255,255,.35))]" />
      </div>

      <div className="mx-auto flex min-h-[560px] max-w-6xl flex-col justify-end px-5 pb-8 pt-16 sm:min-h-[640px] sm:justify-center sm:pb-16">
        <div className="max-w-xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="pill pill-gold">Enveloppes scellées</span>
            <span className="pill border-gold/30 bg-gold/5 text-gold2">cotes publiées</span>
          </div>

          <h1 className="h-display mt-4 text-[clamp(2.4rem,9vw,4.2rem)] leading-[.9]">
            Le sceau<span className="text-gold">.</span>
            <span className="h-serif block text-gold2">tombe.</span>
          </h1>

          <p className="mt-3 max-w-md text-[13px] leading-relaxed text-ink/65 sm:text-[14px]">
            Maroquinerie, horlogerie et souliers de créateur dans des enveloppes closes.
            Prix calculé, probabilités intégralement publiées, tirage serveur.
          </p>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center">
            <Link href="/paquets" className="btn w-full sm:w-auto">Ouvrir une mystery box</Link>
            <Link href="/fonctionnement" className="btn btn-ghost w-full sm:w-auto">Voir les cotes</Link>
          </div>

          <dl className="mt-7 grid max-w-md grid-cols-3 gap-2">
            {[
              ["Ouvertes", opened.toLocaleString("fr-FR")],
              ["Plus gros gain", formatPrice(biggestCents, currency)],
              ["Chance moyenne", `${chancePct.toFixed(1)} %`],
            ].map(([l, v]) => (
              <div key={l} className="rounded-lg border border-line10 bg-ink/8545 px-2.5 py-2 backdrop-blur">
                <dt className="text-[6.5px] uppercase tracking-[.16em] text-ink/35">{l}</dt>
                <dd className="mt-0.5 truncate text-[12px] font-bold tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* bandeau de gains */}
      {wins.length > 0 && (
        <div className="relative border-t border-line10 bg-ink/8560 py-2 backdrop-blur">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-bg to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-bg to-transparent" />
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
