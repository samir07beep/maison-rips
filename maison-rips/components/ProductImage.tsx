"use client";

import { useState } from "react";

export default function ProductImage({
  srcs, alt, brand, className = "",
}: { srcs: string[]; alt: string; brand: string; className?: string }) {
  const [i, setI] = useState(0);
  const dead = i >= srcs.length;

  return (
    <div className={`relative overflow-hidden bg-gradient-to-br from-[#1C1917] to-[#0F0E0D] ${className}`}>
      {!dead && (
        <img
          src={srcs[i]}
          alt={alt}
          loading="lazy"
          onError={() => setI((v) => v + 1)}
          className="h-full w-full object-cover transition-transform duration-1000 hover:scale-105"
        />
      )}
      {dead && (
        <div className="absolute inset-0 grid place-items-center font-serif text-2xl italic text-gold/35">
          {brand.slice(0, 2).toUpperCase()}
        </div>
      )}
    </div>
  );
}
