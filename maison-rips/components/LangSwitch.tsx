"use client";
import { setLocaleAction } from "@/app/actions";

export default function LangSwitch({ current }: { current: string }) {
  return (
    <div className="flex rounded-full border border-white/20 p-0.5">
      {["fr", "en"].map((l) => (
        <form key={l} action={setLocaleAction}>
          <input type="hidden" name="locale" value={l} />
          <button className={`rounded-full px-2 py-1 text-[8px] font-bold uppercase tracking-[.1em] ${current === l ? "bg-gold2 text-bg" : "text-white/45"}`}>{l}</button>
        </form>
      ))}
    </div>
  );
}
