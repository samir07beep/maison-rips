"use client";

import { useState } from "react";

export default function ProductImage({
  srcs, alt, brand, className = "",
}: { srcs: string[]; alt: string; brand: string; className?: string }) {
  const [i, setI] = useState(0);
  const dead = i >= srcs.length;

  return (
    <div className={`relative overflow-hidden bg-[#e9e7e2] ${className}`}>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(139,92,246,.12),transparent_68%)]" />
      {!dead && (
        <img src={srcs[i]} alt={alt} loading="lazy" onError={() => setI((v) => v + 1)}
          className="relative h-full w-full object-contain p-4 mix-blend-multiply transition-transform duration-700 group-hover:scale-105" />
      )}
      {dead && (
        <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-[#efede8] to-[#dcd9d2] font-serif text-3xl italic text-[#77716a]/45">
          {brand.slice(0, 2).toUpperCase()}
        </div>
      )}
    </div>
  );
}
