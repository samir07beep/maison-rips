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
    setStatus("Réparation des prix publics, des lots, des jackpots et des disponibilités…");
    try {
      const setup = await repairCatalogueAction();
      let offset = 0;
      let updated = 0;
      let failed = 0;
      setStatus(`Boxes corrigées : ${setup.activeBoxes ?? 0} disponibles · ${setup.disabledBoxes ?? 0} anciennes collections désactivées. Vérification des images : 0/${setup.total}`);
      while (offset < setup.total) {
        const batch = await repairCatalogueImagesBatchAction(offset);
        if (batch.processed === 0) break;
        offset = batch.nextOffset;
        updated += batch.updated;
        failed += batch.failed;
        setStatus(`Prix et lots corrigés · Images officielles vérifiées : ${offset}/${setup.total} · ${updated} trouvées · ${failed} introuvables`);
      }
      setStatus(`Terminé : prix catalogue restaurés, lots et jackpots recalculés, ${setup.activeBoxes ?? 0} boxes disponibles, ${setup.disabledBoxes ?? 0} anciennes boxes désactivées. Images : ${updated} mises à jour, ${failed} sans image officielle sur ${setup.total} produits.`);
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
        {busy ? "Réparation en cours…" : "Réparer prix, lots, jackpots et images officielles"}
      </button>
      {status && <p aria-live="polite" className="text-[10px] leading-5 text-emerald-300">{status}</p>}
      {error && <p role="alert" className="text-[10px] leading-5 text-rose-300">{error}</p>}
    </div>
  );
}
