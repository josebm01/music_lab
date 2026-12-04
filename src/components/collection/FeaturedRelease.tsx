import Link from "next/link";
import type { CollectionEntry } from "@/lib/collection";
import { CoverArt } from "@/components/shared/CoverArt";
import { CoverBackdrop } from "@/components/shared/CoverBackdrop";
import { formatTotalLength, releaseSummary, releaseYear, trackCountLabel } from "@/lib/format";

/** El último disco agregado, en grande sobre su propia portada difuminada. */
export function FeaturedRelease({ release }: { release: CollectionEntry["release"] }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-serif text-[22px] font-medium">Lo más reciente</h2>
      <Link
        href={`/releases/${release.id}`}
        className="group relative isolate flex items-end gap-4 overflow-hidden rounded-card bg-wine p-4 text-on-wine shadow-card sm:p-5"
      >
        <CoverBackdrop releaseId={release.id} hasCover={release.hasCover} />
        <CoverArt
          releaseId={release.id}
          hasCover={release.hasCover}
          size={500}
          alt={`Portada de ${release.title}`}
          className="w-32 shrink-0 rounded-lg shadow-cover transition-transform group-hover:-translate-y-0.5 sm:w-40"
        />
        <div className="relative flex min-w-0 flex-col gap-1 pb-1">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-on-wine/70 uppercase">Último agregado</p>
          <p className="line-clamp-3 font-serif text-2xl leading-tight font-medium sm:text-[28px]">{release.title}</p>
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
