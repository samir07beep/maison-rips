"use client";
import { setCurrencyAction } from "@/app/actions";

const OPTIONS = ["EUR", "USD", "CAD"] as const;

export default function CurrencySwitch({ current }: { current: string }) {
  return (
    <div className="flex rounded-full border border-white/20 p-0.5">
      {OPTIONS.map((c) => (
        <form key={c} action={setCurrencyAction}>
          <input type="hidden" name="currency" value={c} />
          <button
            className={`rounded-full px-2 py-1 text-[8px] font-bold tracking-[.1em] ${current === c ? "bg-gold2 text-bg" : "text-white/45"}`}
          >
            {c}
          </button>
        </form>
      ))}
    </div>
  );
}
