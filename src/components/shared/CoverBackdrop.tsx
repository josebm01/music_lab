"use client";

import { useState } from "react";
import { coverUrl } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * La portada ampliada y difuminada como fondo de un bloque en vino (detalle del disco, último agregado).
 * Va dentro de un contenedor `relative overflow-hidden`; si no hay portada queda solo el color de fondo.
 */
export function CoverBackdrop({ releaseId, hasCover }: { releaseId: string; hasCover: boolean }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  if (!hasCover || failed) return null;

  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element -- miniatura externa, solo decorativa */}
      <img
        // Si ya estaba en caché, terminó de cargar antes de hidratar y `onLoad` no llega a dispararse.
        ref={(img) => {
          if (img?.complete && img.naturalWidth > 0) setLoaded(true);
        }}
        src={coverUrl(releaseId, 250)}
        alt=""
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        // Aparece poco a poco sobre el vino, en lugar de saltar de golpe.
        className={cn(
          "size-full scale-125 object-cover blur-2xl saturate-150 transition-opacity duration-700 ease-out",
          loaded ? "opacity-55" : "opacity-0",
        )}
      />
      <div className="absolute inset-0 bg-linear-to-b from-wine/30 via-wine/60 to-wine" />
    </div>
  );
}
