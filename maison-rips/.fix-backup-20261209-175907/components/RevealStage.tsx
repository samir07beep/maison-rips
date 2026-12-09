"use client";

import { useEffect, useState } from "react";
import ProductImage from "./ProductImage";
import { claimAction } from "@/app/actions";
import { formatPrice } from "@/lib/format";

type Props = {
  orderId: string;
  packName: string;
  product: { name: string; brand: string; category: string; condition: string; priceCents: number; imageKeys: string };
  srcs: string[];
  packPriceCents: number;
  buybackCents: number;
  currency: string;
};

export default function RevealStage(p: Props) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const a = setTimeout(() => setStep(1), 1400);
    const b = setTimeout(() => setStep(2), 2000);
    const c = setTimeout(() => setStep(3), 2700);
    return () => { clearTimeout(a); clearTimeout(b); clearTimeout(c); };
  }, []);

  const gain = p.product.priceCents >= p.packPriceCents;

  return (
    <div className="relative flex min-h-[70vh] flex-col items-center justify-center overflow-hidden px-5 py-14">
      <div className="pointer-events-none absolute left-1/2 top-[18%] h-72 w-72 -translate-x-1/2 rounded-full bg-gold/25 blur-[70px]" />
      <div className="pointer-events-none absolute right-[8%] bottom-[12%] h-52 w-52 rounded-full bg-[#8264DC]/20 blur-[70px]" />

      {step < 2 && (
        <div className={`relative z-10 text-center transition duration-700 ${step === 1 ? "scale-90 opacity-0" : ""}`}>
          <div className="relative mx-auto grid h-[196px] w-[150px] place-items-center rounded-[10px] border border-gold/60 bg-gradient-to-br from-gold/15 to-black/85 shadow-[0_30px_70px_-30px_#000,0_0_60px_-20px_rgba(201,169,97,.6)]">
            <span className="font-serif text-[13px] italic leading-relaxed tracking-[.1em] text-gold2">
              {p.packName}<br />Scellé
            </span>
            <span className="absolute -bottom-3.5 grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-gold2 to-gold font-serif text-sm italic text-bg">MR</span>
          </div>
          <p className="label mt-8">{step === 0 ? "Ouverture" : "Enveloppe ouverte"}</p>
        </div>
      )}

      {step >= 2 && (
        <div className="relative z-10 w-full max-w-[340px]">
          <div className={`mx-auto overflow-hidden rounded-[18px] border border-gold/50 bg-[#131110] shadow-[0_50px_90px_-40px_#000,0_0_70px_-26px_rgba(201,169,97,.6)] transition-all duration-1000 ${step === 3 ? "translate-y-0 opacity-100" : "translate-y-7 scale-[.9] opacity-0"}`}>
            <ProductImage srcs={p.srcs} alt={p.product.name} brand={p.product.brand} className="aspect-square" />
            <div className="border-t border-white/10 bg-gradient-to-b from-gold/[.09] to-transparent p-4 text-center">
              <p className="text-[8px] font-bold uppercase tracking-[.32em] text-gold">{p.product.brand}</p>
              <p className="mt-1.5 font-serif text-lg">{p.product.name}</p>
              <p className="mt-1 text-[10.5px] text-white/30">
                {p.product.category} · {p.product.condition} · estimé {formatPrice(p.product.priceCents, p.currency as never)}
              </p>
            </div>
          </div>

          {step === 3 && (
            <div className="mt-5 animate-[fadeUp_.5s_ease-out] text-center">
              <p className="label-gold">Votre pièce</p>
              <p className="mt-1 text-[27px] font-extrabold tracking-[-.04em]">{formatPrice(p.product.priceCents, p.currency as never)}</p>
              <p className="mt-1 text-[10.5px] text-white/30">
                {gain ? `Au-dessus de la valeur du paquet : ${formatPrice(p.packPriceCents, p.currency as never)}` : `Sous la valeur du paquet : ${formatPrice(p.packPriceCents, p.currency as never)}`}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2">
                {[
                  ["KEEP", "Conserver", ""],
                  ["SELL", `Revendre ${formatPrice(p.buybackCents, p.currency as never)}`, "btn-ghost"],
                  ["LIST", "Mettre en vente", "btn-ghost"],
                  ["SHIP", "Expédier", "btn-ghost"],
                ].map(([mode, label, cls]) => (
                  <form key={mode} action={claimAction}>
                    <input type="hidden" name="orderId" value={p.orderId} />
                    <input type="hidden" name="mode" value={mode} />
                    <button className={`btn btn-sm w-full ${cls}`}>{label}</button>
                  </form>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
