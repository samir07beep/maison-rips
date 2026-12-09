import Link from "next/link";
import { formatPrice, type Currency } from "@/lib/format";
import { unsplash } from "@/lib/images";

type Props = {
  pack: { slug: string; name: string; tier: string; tagline: string; priceCents: number; artKey: string };
  minCents: number; maxCents: number; evCents: number; live: number; currency: Currency;
};

const ART: Record<string, string> = {
  sac: "1584917865442-de89df76afd3",
  montre: "1523170335258-f5ed11844a49",
  acc: "1511499767150-a48a237f0083",
  pret: "1539533018447-63fcce2678e3",
};

export default function PackCard({ pack, minCents, maxCents, evCents, live, currency }: Props) {
  return (
    <article className="group relative overflow-hidden rounded-[18px] border border-white/10 bg-gradient-to-b from-white/[.06] to-black/40 transition hover:-translate-y-1 hover:border-gold/50 hover:shadow-[0_30px_60px_-34px_rgba(0,0,0,1)]">
      <Link href={`/paquets/${pack.slug}`} className="relative grid aspect-[1/.86] place-items-center overflow-hidden">
        <img src={unsplash(ART[pack.artKey] ?? ART.acc)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-55 saturate-75 transition duration-1000 group-hover:scale-105 group-hover:opacity-70" />
        <span className="absolute inset-0 bg-gradient-to-b from-black/15 via-black/55 to-black/95" />
        <span className="relative z-10 px-3 text-center">
          <span className="block text-[19px] font-extrabold uppercase leading-none tracking-[.06em]">
            {pack.name.replace("L'", "").replace("La ", "")}
          </span>
          <span className="mt-1.5 block font-serif text-xs italic text-gold2">Collection {pack.tier.toLowerCase()}</span>
        </span>
        <span className="pill pill-gold absolute left-2.5 top-2.5 z-10">{pack.tier}</span>
      </Link>

      <div className="border-t border-white/10 p-3.5">
        <div className="flex items-center justify-between">
          <span className="text-base font-semibold">{formatPrice(pack.priceCents, currency)}</span>
          <span className="label">{live} lignes</span>
        </div>
        <p className="mt-1.5 text-[8.5px] uppercase tracking-[.1em] text-white/30">
          {formatPrice(minCents, currency)} – {formatPrice(maxCents, currency)} · VA {formatPrice(evCents, currency)}
        </p>
        <div className="mt-2.5 flex gap-1.5">
          <Link href={`/paquets/${pack.slug}`} className="btn btn-sm btn-ghost flex-1">Probabilités</Link>
          <Link href={`/paquets/${pack.slug}`} className="btn btn-sm flex-[1.3]">Ouvrir</Link>
        </div>
      </div>
    </article>
  );
}
