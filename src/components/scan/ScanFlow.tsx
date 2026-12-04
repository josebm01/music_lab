"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { LoaderCircle, RotateCcw } from "lucide-react";
import type { LookupResponse } from "@/app/api/lookup/route";
import type { ReleaseCandidate } from "@/lib/releases";
import { BarcodeScanner } from "@/components/scan/BarcodeScanner";
import { ReleaseCandidateList } from "@/components/scan/ReleaseCandidateList";
import { normalizeBarcode } from "@/lib/barcode";

type State =
  | { step: "scanning" }
  | { step: "searching"; barcode: string }
  | { step: "results"; barcode: string; releases: ReleaseCandidate[] }
  | { step: "error"; barcode: string; message: string };

/** Escanear (o escribir) un código → buscarlo en MusicBrainz → elegir la edición. */
export function ScanFlow() {
  const router = useRouter();
  const [state, setState] = useState<State>({ step: "scanning" });
  const [manualCode, setManualCode] = useState("");

  async function lookUp(barcode: string) {
    setState({ step: "searching", barcode });
    try {
      const response = await fetch(`/api/lookup?barcode=${encodeURIComponent(barcode)}`);
      if (response.status === 401) return router.replace("/login");
      const data = (await response.json()) as LookupResponse;
      if ("error" in data) return setState({ step: "error", barcode, message: data.error });

      // Con una sola edición no hay nada que elegir.
      if (data.releases.length === 1) return router.push(`/releases/${data.releases[0].id}`);
      setState({ step: "results", barcode, releases: data.releases });
    } catch {
      setState({ step: "error", barcode, message: "No se pudo buscar el código. Revisa tu conexión." });
    }
  }

  function submitManual(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const barcode = normalizeBarcode(manualCode);
    if (!barcode) return setState({ step: "error", barcode: manualCode, message: "El código debe tener 8, 12 o 13 dígitos." });
    setManualCode("");
    void lookUp(barcode);
  }

  return (
    <div className="flex flex-col gap-5">
      {state.step === "scanning" ? (
        <>
          <BarcodeScanner onDetected={lookUp} />
          <p className="text-center text-sm text-ink-soft">Apunta al código de barras de la contraportada.</p>
        </>
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-card bg-surface p-4 shadow-card">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wide text-ink-soft uppercase">Código</p>
            <p className="truncate font-mono text-lg font-bold tabular-nums">{state.barcode}</p>
          </div>
          <button
            type="button"
            onClick={() => setState({ step: "scanning" })}
            className="flex h-11 shrink-0 items-center gap-2 rounded-control bg-ink px-4 text-sm font-bold text-on-ink hover:opacity-90"
          >
            <RotateCcw className="size-4" aria-hidden />
            Escanear otro
          </button>
        </div>
      )}

      {state.step === "searching" && (
        <p className="flex items-center justify-center gap-2 py-6 text-ink-soft" role="status">
          <LoaderCircle className="size-5 animate-spin" aria-hidden />
          Buscando en MusicBrainz…
        </p>
      )}

      {state.step === "error" && (
        <p role="alert" className="rounded-card bg-surface p-4 text-center text-sm font-semibold text-danger shadow-card">
          {state.message}
        </p>
      )}

      {state.step === "results" &&
        (state.releases.length > 0 ? (
          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold text-ink-soft">
              {state.releases.length} ediciones con este código. Elige la tuya:
            </h2>
            <ReleaseCandidateList releases={state.releases} />
          </section>
        ) : (
          <p className="rounded-card bg-surface p-4 text-center text-sm text-ink-soft shadow-card">
            Este código no está en MusicBrainz. Revisa que sea el código del disco o intenta escribirlo a mano.
          </p>
        ))}

      <form onSubmit={submitManual} className="flex flex-col gap-2">
        <label htmlFor="manual-barcode" className="text-sm font-semibold text-ink-soft">
          ¿No lo lee? Escribe el código
        </label>
        <div className="flex gap-2">
          <input
            id="manual-barcode"
            inputMode="numeric"
            autoComplete="off"
            placeholder="724384260521"
            value={manualCode}
            onChange={(event) => setManualCode(event.target.value)}
            className="h-12 min-w-0 flex-1 rounded-control border border-line-strong bg-surface px-4 font-mono tabular-nums placeholder:text-ink-soft/60"
          />
          <button
            type="submit"
            disabled={state.step === "searching"}
            className="h-12 shrink-0 rounded-control border border-line-strong bg-surface px-5 font-bold hover:bg-track disabled:opacity-50"
          >
            Buscar
          </button>
        </div>
      </form>
    </div>
  );
}
