import Link from "next/link";
import { formatPrice, type Currency } from "@/lib/format";
import { unsplash } from "@/lib/images";
import { RARITY_CLASS, RARITY_LABEL } from "@/lib/pricing";

type Props = {
  pack: { slug: string; name: string; tier: string; artKey: string };
  priceCents: number;
  evCents: number;
  payoutChancePct: number;
  jackpotRarity: string | null;
  jackpotCents: number;
  live: number;
  currency: Currency;
};

const ART: Record<string, string> = {
  sac: "1584917865442-de89df76afd3",
  montre: "1523170335258-f5ed11844a49",
  acc: "1511499767150-a48a237f0083",
  pret: "1539533018447-63fcce2678e3",
};

export default function PackCard({ pack, priceCents, evCents, payoutChancePct, jackpotRarity, jackpotCents, live, currency }: Props) {
  const multiple = priceCents > 0 ? jackpotCents / priceCents : 0;

  return (
    <article className="group relative overflow-hidden rounded-[20px] border border-white/10 bg-gradient-to-b from-white/[.07] to-black/50 transition duration-300 hover:-translate-y-1.5 hover:border-gold/50 hover:shadow-[0_40px_70px_-40px_#000]">
      <Link href={`/paquets/${pack.slug}`} className="relative block overflow-hidden">
        <div className="relative grid aspect-[1/.9] place-items-center">
          <img src={unsplash(ART[pack.artKey] ?? ART.acc)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50 saturate-75 transition duration-1000 group-hover:scale-110 group-hover:opacity-65" />
          <span className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/60 to-black/95" />

          <span className="absolute left-3 top-3 pill pill-gold">{pack.tier}</span>
          {jackpotRarity && (
            <span className={`absolute right-3 top-3 rounded-full border bg-black/65 px-2.5 py-1 text-[7px] font-bold uppercase tracking-[.16em] backdrop-blur ${RARITY_CLASS[jackpotRarity]}`}>
              {RARITY_LABEL[jackpotRarity]}
            </span>
          )}

          <div className="relative z-10 px-4 text-center">
            <p className="text-[8px] font-bold uppercase tracking-[.3em] text-gold/70">Gain maximal</p>
            <p className="mt-1 text-[26px] font-extrabold leading-none tracking-[-.04em]">
              ×{multiple.toFixed(0)}
            </p>
            <p className="mt-1 text-[9px] uppercase tracking-[.16em] text-white/40">{formatPrice(jackpotCents, currency)}</p>
          </div>

          <div className="absolute inset-x-0 bottom-0 border-t border-white/10 bg-black/70 px-3 py-2 backdrop-blur">
            <p className="text-[10px] font-bold uppercase tracking-[.2em]">{pack.name}</p>
          </div>
        </div>
      </Link>

      <div className="p-3.5">
        <div className="flex items-end justify-between">
          <div>
            <p className="label">Prix du sceau</p>
            <p className="text-lg font-extrabold tracking-[-.03em]">{formatPrice(priceCents, currency)}</p>
          </div>
          <div className="text-right">
            <p className="label">Retour moyen</p>
            <p className="text-[11px] text-white/55">{formatPrice(evCents, currency)}</p>
          </div>
        </div>

        <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-gradient-to-r from-gold/40 to-gold2" style={{ width: `${Math.min(100, payoutChancePct * 2)}%` }} />
        </div>
        <p className="mt-1.5 text-[8.5px] uppercase tracking-[.12em] text-gold">
          {payoutChancePct.toFixed(1)} % de dépasser le prix
        </p>

        <div className="mt-3 flex gap-1.5">
          <Link href={`/paquets/${pack.slug}`} className="btn btn-sm btn-ghost flex-1">Table</Link>
          <Link href={`/paquets/${pack.slug}`} className="btn btn-sm flex-[1.4]">Sceller</Link>
        </div>
        <p className="mt-1.5 text-center text-[8px] uppercase tracking-[.14em] text-white/25">{live} issues ouvertes</p>
      </div>
    </article>
  );
}
