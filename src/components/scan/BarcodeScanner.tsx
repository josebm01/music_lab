"use client";

import { useEffect, useRef, useState } from "react";
import { CameraOff, LoaderCircle } from "lucide-react";
import { normalizeBarcode } from "@/lib/barcode";
import { createDiscBarcodeDetector } from "@/lib/barcode-detector";

/** Cada cuánto se analiza un cuadro del video. Más seguido gasta batería sin leer más rápido. */
const SCAN_INTERVAL_MS = 200;

type Status = "starting" | "scanning" | "error";

function cameraErrorMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError") return "No diste permiso para usar la cámara. Actívalo en los ajustes del navegador.";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "No encontramos una cámara en este dispositivo.";
  if (name === "NotReadableError") return "Otra app está usando la cámara.";
  if (!window.isSecureContext) return "La cámara solo funciona con HTTPS (o en localhost).";
  return "No se pudo abrir la cámara.";
}

/** Abre la cámara trasera y llama a `onDetected` con el primer código de disco que lea. Al desmontarse apaga la cámara. */
export function BarcodeScanner({ onDetected }: { onDetected: (barcode: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onDetectedRef = useRef(onDetected);
  const [status, setStatus] = useState<Status>("starting");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    onDetectedRef.current = onDetected;
  }, [onDetected]);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    function stop() {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    }

    async function start() {
      const video = videoRef.current;
      if (!video) return;
      if (!navigator.mediaDevices?.getUserMedia) throw new DOMException("", "NotSupportedError");

      const [detector, media] = await Promise.all([
        createDiscBarcodeDetector(),
        navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        }),
      ]);
      stream = media;
      if (stopped) return stop();

      video.srcObject = media;
      await video.play();
      setStatus("scanning");

      const scan = async () => {
        if (stopped) return;
        if (video.readyState >= video.HAVE_CURRENT_DATA) {
          const results = await detector.detect(video).catch(() => []);
          const code = results.map((result) => normalizeBarcode(result.rawValue)).find(Boolean);
          if (code && !stopped) {
            stop();
            navigator.vibrate?.(80);
            onDetectedRef.current(code);
            return;
          }
        }
        timer = setTimeout(scan, SCAN_INTERVAL_MS);
      };
      void scan();
    }

    start().catch((err: unknown) => {
      if (stopped) return;
      stop();
      setError(cameraErrorMessage(err));
      setStatus("error");
    });

    return stop;
  }, []);

  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-card bg-black">
      {/* `playsInline` y `muted`: sin ellos iOS abre el video a pantalla completa o no lo reproduce. */}
      <video ref={videoRef} playsInline muted className="size-full object-cover" />

      {status === "scanning" && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="relative h-1/3 w-3/4 rounded-xl border-2 border-white/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]">
            <div className="absolute inset-x-3 top-1/2 h-0.5 -translate-y-1/2 animate-pulse bg-accent-brand" />
          </div>
        </div>
      )}

      {status === "starting" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-sm text-white/80">
          <LoaderCircle className="size-7 animate-spin" aria-hidden />
          Abriendo la cámara…
        </div>
      )}

      {status === "error" && (
        <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-8 text-center text-sm text-white">
          <CameraOff className="size-8" aria-hidden />
          {error}
        </div>
      )}
    </div>
  );
}
