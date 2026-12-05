"use client";

import { useState } from "react";
import { Disc3 } from "lucide-react";
import { coverUrl, type CoverEntity } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Portada del Cover Art Archive, cuadrada. Si el release no tiene portada (404) muestra un disco genérico.
 * Es un <img> normal: el archivo ya sirve miniaturas del tamaño pedido y redirige a archive.org.
 * Mientras llega (archive.org a veces tarda) se ve un disco girando con un brillo que recorre el cuadro, y la
 * portada entra con un fundido. No trae radio: cada lugar pasa el suyo en `className`.
 */
export function CoverArt({
  releaseId,
  entity = "release",
  hasCover = true,
  size = 250,
  alt,
  className,
}: {
  /** MBID del release, o del release group si `entity` es "release-group". */
  releaseId: string;
  entity?: CoverEntity;
  /** Pásalo en `false` si ya se sabe que no hay portada, para no pedirla. */
  hasCover?: boolean;
  size?: 250 | 500 | 1200;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const showImage = hasCover && !failed;

  return (
    <div className={cn("relative aspect-square overflow-hidden bg-track", className)}>
      {showImage ? (
        <>
          {!loaded && <CoverPlaceholder />}
          {/* eslint-disable-next-line @next/next/no-img-element -- miniatura externa ya redimensionada */}
          <img
            // Si ya estaba en caché, terminó de cargar antes de hidratar y `onLoad` no llega a dispararse.
            ref={(img) => {
              if (img?.complete && img.naturalWidth > 0) setLoaded(true);
            }}
            src={coverUrl(releaseId, size, entity)}
            alt={alt}
            loading="lazy"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={cn(
              "relative size-full object-cover transition-[opacity,scale] duration-500 ease-out",
              loaded ? "scale-100 opacity-100" : "opacity-0 motion-safe:scale-[1.04]",
            )}
          />
        </>
      ) : (
        <div className="flex size-full items-center justify-center text-ink-soft" role="img" aria-label={alt}>
          <Disc3 className="size-1/3" strokeWidth={1.5} aria-hidden />
        </div>
      )}
    </div>
  );
}

/** Lo que se ve mientras carga: un disco tenue que gira despacio y un brillo que cruza el cuadro. */
function CoverPlaceholder() {
  return (
    <div className="absolute inset-0 flex items-center justify-center text-ink-soft/35" aria-hidden>
      <Disc3 className="size-1/3 motion-safe:animate-[spin_3s_linear_infinite]" strokeWidth={1.25} />
      <div className="absolute inset-0 -translate-x-full bg-linear-to-r from-transparent via-white/45 to-transparent motion-safe:animate-shimmer dark:via-white/8" />
    </div>
  );
}
