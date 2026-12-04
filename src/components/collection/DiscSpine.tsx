"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import type { CollectionEntry } from "@/lib/collection";
import { coverUrl, releaseYear } from "@/lib/format";
import { extractCoverColor, fallbackColor, isLightColor, readCachedColor, spineVariant, type Rgb } from "@/lib/cover-color";
import { cn } from "@/lib/utils";

/** Tipografía del título según la variante del release, para que los lomos no se vean todos iguales. */
const TITLE_STYLES = [
  "text-[14px] font-black tracking-[0.06em] uppercase",
  "text-[16px] font-medium tracking-[0.04em]",
  "text-[17px] font-bold tracking-[-0.01em]",
] as const;

/**
 * Un disco como el lomo de su caja de CD: la portada arriba, artista y título en vertical y el año abajo,
 * sobre el color dominante de la portada (calculado una vez y guardado en el navegador).
 */
export function DiscSpine({ release, index }: { release: CollectionEntry["release"]; index: number }) {
  const [color, setColor] = useState<Rgb | null>(() => readCachedColor(release.id));
  const [coverFailed, setCoverFailed] = useState(false);

  const background = color ?? fallbackColor(release.id);
  const light = isLightColor(background);
  const year = releaseYear(release.date);

  return (
    <Link
      href={`/releases/${release.id}`}
      aria-label={`${release.title}, ${release.artist}`}
      // Entran uno tras otro, como si se acomodaran en el estante.
      style={{ animationDelay: `${Math.min(index, 20) * 35}ms` } as CSSProperties}
      className="group block shrink-0 rounded-md outline-offset-4 focus-visible:outline-2 focus-visible:outline-white motion-safe:animate-in motion-safe:fill-mode-both motion-safe:fade-in motion-safe:slide-in-from-bottom-6 motion-safe:duration-500"
    >
      {/* La caja de plástico: un borde translúcido con brillo arriba y abajo. */}
      <div className="h-[420px] w-11 rounded-md bg-linear-to-b from-white/70 via-white/25 to-white/60 p-[3px] shadow-[0_8px_18px_rgba(0,0,0,0.5)] ring-1 ring-white/20 transition-transform duration-300 ease-out group-hover:-translate-y-2 group-active:-translate-y-1 sm:h-[460px] sm:w-12">
        <div
          className={cn(
            "flex h-full flex-col items-center overflow-hidden rounded-[3px] transition-colors duration-500",
            light ? "text-[#1d1a1a]" : "text-white",
          )}
          style={{ backgroundColor: `rgb(${background.join(" ")})` }}
        >
          {release.hasCover && !coverFailed && (
            // eslint-disable-next-line @next/next/no-img-element -- miniatura externa; `crossOrigin` para leer su color
            <img
              src={coverUrl(release.id, 250)}
              alt=""
              crossOrigin="anonymous"
              loading="lazy"
              onLoad={(event) => {
                if (color) return;
                const extracted = extractCoverColor(release.id, event.currentTarget);
                if (extracted) setColor(extracted);
              }}
              onError={() => setCoverFailed(true)}
              className="aspect-square w-full shrink-0 object-cover"
            />
          )}

          <p
            className={cn(
              "mt-3 max-h-[38%] shrink-0 overflow-hidden text-[9px] leading-none font-semibold tracking-[0.2em] text-ellipsis whitespace-nowrap uppercase [writing-mode:vertical-rl]",
              light ? "opacity-70" : "opacity-75",
            )}
          >
            {release.artist}
          </p>

          <p
            className={cn(
              "mt-4 min-h-0 flex-1 overflow-hidden leading-none text-ellipsis whitespace-nowrap [writing-mode:vertical-rl]",
              TITLE_STYLES[spineVariant(release.id)],
            )}
          >
            {release.title}
          </p>

          {year && <p className="shrink-0 py-2.5 text-[9px] font-semibold tabular-nums opacity-70">{year}</p>}
        </div>
      </div>
    </Link>
  );
}
