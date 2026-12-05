import Link from "next/link";
import type { CollectionEntry } from "@/lib/collection";
import { CoverArt } from "@/components/shared/CoverArt";
import { CoverBackdrop } from "@/components/shared/CoverBackdrop";
import { formatTotalLength, releaseSummary, releaseYear, trackCountLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * El último disco agregado, en grande sobre su propia portada difuminada. La tarjeta crece (`flex-1`) para igualar
 * la altura del resumen cuando van lado a lado en escritorio.
 */
export function FeaturedRelease({ release, className }: { release: CollectionEntry["release"]; className?: string }) {
  return (
    <section className={cn("flex flex-col gap-3", className)}>
      <h2 className="text-[22px] font-semibold">Lo más reciente</h2>
      <Link
        href={`/releases/${release.id}`}
        className="group relative isolate flex flex-1 items-end gap-4 overflow-hidden rounded-card bg-wine p-4 text-on-wine shadow-card sm:p-5 lg:gap-6 lg:p-6"
      >
        <CoverBackdrop releaseId={release.id} hasCover={release.hasCover} />
        <CoverArt
          releaseId={release.id}
          hasCover={release.hasCover}
          size={500}
          alt={`Portada de ${release.title}`}
          className="w-32 shrink-0 rounded-lg shadow-cover transition-transform group-hover:-translate-y-0.5 sm:w-40 lg:w-48"
        />
        <div className="relative flex min-w-0 flex-col gap-1 pb-1">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-on-wine/70 uppercase">Último agregado</p>
          <p className="line-clamp-3 text-2xl leading-tight font-semibold sm:text-[28px] lg:text-[34px]">{release.title}</p>
          <p className="truncate text-sm font-medium text-on-wine/85">{release.artist}</p>
          <p className="text-xs text-on-wine/65">
            {releaseSummary([
              releaseYear(release.date),
              release.format,
              release._count.tracks ? trackCountLabel(release._count.tracks) : null,
              release.totalMs ? formatTotalLength(release.totalMs) : null,
            ])}
          </p>
        </div>
      </Link>
    </section>
  );
}
