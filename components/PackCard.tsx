import Link from "next/link";
import { formatPrice, type Currency } from "@/lib/format";
import { boxArt } from "@/lib/boxart";
import { RARITY_CLASS, RARITY_LABEL } from "@/lib/pricing";

type Props = {
  pack: { slug: string; name: string; tier: string; artKey: string };
  category?: string;
  priceCents: number;
  evCents: number;
  payoutChancePct: number;
  jackpotRarity: string | null;
  jackpotCents: number;
  live: number;
  currency: Currency;
};

export default function PackCard({ pack, category, priceCents, evCents, payoutChancePct, jackpotRarity, jackpotCents, live, currency }: Props) {
  const multiple = priceCents > 0 ? jackpotCents / priceCents : 0;
  return (
    <article className="group relative overflow-hidden rounded-[22px] border border-white/10 bg-[#111118] transition duration-300 hover:-translate-y-1 hover:border-violet-400/50 hover:shadow-[0_28px_70px_-32px_rgba(124,58,237,.55)]">
      <Link href={`/paquets/${pack.slug}`} className="relative block overflow-hidden">
        <div className="relative grid aspect-[1.18/1] place-items-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_42%,rgba(139,92,246,.24),transparent_58%),linear-gradient(145deg,#20172f,#111118_65%)]">
          <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,.05),transparent_45%,rgba(56,189,248,.06))]" />
          <img src={boxArt(pack.artKey, 700, pack.slug)} alt="" className="absolute inset-0 h-full w-full object-contain p-5 drop-shadow-[0_24px_28px_rgba(0,0,0,.65)] transition duration-700 group-hover:scale-110 group-hover:-rotate-2" />
          <span className="absolute left-3 top-3 rounded-full border border-violet-300/30 bg-black/35 px-2.5 py-1 text-[7px] font-black uppercase tracking-[.17em] text-violet-200 backdrop-blur">{pack.tier}</span>
          {jackpotRarity && <span className={`absolute right-3 top-3 rounded-full border border-white/10 bg-black/45 px-2.5 py-1 text-[7px] font-black uppercase tracking-[.15em] backdrop-blur ${RARITY_CLASS[jackpotRarity] ?? "text-white"}`}>{RARITY_LABEL[jackpotRarity] ?? jackpotRarity}</span>}
          <div className="absolute bottom-3 left-3 rounded-xl border border-white/10 bg-black/45 px-3 py-2 backdrop-blur">
            <p className="text-[7px] font-bold uppercase tracking-[.2em] text-white/45">Jackpot potentiel</p>
            <p className="mt-0.5 text-lg font-black leading-none text-white">×{multiple.toFixed(0)}</p>
            <p className="mt-1 text-[9px] font-bold text-violet-200">{formatPrice(jackpotCents, currency)}</p>
          </div>
          <div className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full border border-emerald-300/20 bg-black/45 px-2.5 py-1.5 text-[7px] font-bold uppercase tracking-wider text-emerald-300 backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> {live} issues
          </div>
        </div>
      </Link>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[8px] font-bold uppercase tracking-[.2em] text-violet-300/70">{category ?? pack.tier} · {pack.tier}</p>
            <h3 className="mt-1 truncate text-[15px] font-black text-white">{pack.name}</h3>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[7px] font-bold uppercase tracking-wider text-white/35">Prix</p>
            <p className="text-lg font-black text-white">{formatPrice(priceCents, currency)}</p>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between text-[9px]">
          <span className="font-bold text-violet-200">{payoutChancePct.toFixed(1)} % de dépasser le prix</span>
          <span className="text-white/40">Retour moyen {formatPrice(evCents, currency)}</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-400" style={{ width: `${Math.min(100, payoutChancePct)}%` }} /></div>
        <Link href={`/paquets/${pack.slug}`} className="btn mt-4 w-full">Découvrir la box <span aria-hidden>↗</span></Link>
      </div>
    </article>
  );
}
