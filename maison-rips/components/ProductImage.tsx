"use client";

import { useState } from "react";

export default function ProductImage({
  srcs, alt, brand, className = "",
}: { srcs: string[]; alt: string; brand: string; className?: string }) {
  const [i, setI] = useState(0);
  const dead = i >= srcs.length;

  return (
    <div className={`relative overflow-hidden bg-[#F5F3F7] ${className}`}>
      {!dead && (
        <img src={srcs[i]} alt={alt} loading="lazy" onError={() => setI((v) => v + 1)}
          className="h-full w-full object-contain p-4 transition-transform duration-700 hover:scale-105" />
      )}
      {dead && (
        <div className="absolute inset-0 grid place-items-center font-serif text-2xl italic text-gold/40">
          {brand.slice(0, 2).toUpperCase()}
        </div>
      )}
    </div>
  );
}
