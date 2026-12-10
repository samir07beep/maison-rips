"use client";

import { useState } from "react";

export default function ProductImage({
  srcs, alt, brand, className = "",
}: { srcs: string[]; alt: string; brand: string; className?: string }) {
  const [i, setI] = useState(0);
  const dead = i >= srcs.length;

  return (
    <div className={`relative overflow-hidden bg-[#17151F] ${className}`}>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(139,92,246,.12),transparent_68%)]" />
      {!dead && (
        <img src={srcs[i]} alt={alt} loading="lazy" onError={() => setI((v) => v + 1)}
          className="relative h-full w-full object-contain p-4 transition-transform duration-700 group-hover:scale-105" />
      )}
      {dead && (
        <div className="absolute inset-0 grid place-items-center font-serif text-3xl italic text-violet-300/40">
          {brand.slice(0, 2).toUpperCase()}
        </div>
      )}
    </div>
  );
}
