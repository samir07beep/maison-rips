"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { repairCatalogueAction, repairCatalogueImagesBatchAction } from "@/app/actions";

export default function RepairCatalogueButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  async function run() {
    if (busy) return;
    setBusy(true);
    setError("");
    setStatus("Synchronisation des prix, du stock et des boxes…");
    try {
      const setup = await repairCatalogueAction();
      let offset = 0;
      let updated = 0;
      let failed = 0;
      setStatus(`Catalogue synchronisé. Recherche des images officielles : 0/${setup.total}`);
      while (offset < setup.total) {
        const batch = await repairCatalogueImagesBatchAction(offset);
        if (batch.processed === 0) break;
        offset = batch.nextOffset;
        updated += batch.updated;
        failed += batch.failed;
        setStatus(`Images officielles vérifiées : ${offset}/${setup.total} · ${updated} trouvées · ${failed} introuvables`);
      }
      setStatus(`Terminé : ${updated} images officielles mises à jour, ${failed} références sans image officielle trouvée sur ${setup.total} produits.`);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "La réparation a échoué. Réessayez.");
      setStatus("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button type="button" onClick={run} disabled={busy} className="btn btn-sm disabled:cursor-wait disabled:opacity-60">
        {busy ? "Réparation en cours…" : "Réparer prix, images et stock catalogue"}
      </button>
      {status && <p aria-live="polite" className="text-[10px] leading-5 text-emerald-300">{status}</p>}
      {error && <p role="alert" className="text-[10px] leading-5 text-rose-300">{error}</p>}
    </div>
  );
}
