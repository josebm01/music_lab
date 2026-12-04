import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ReleaseCandidate } from "@/lib/releases";
import { CoverArt } from "@/components/shared/CoverArt";
import { countryName, releaseSummary, releaseYear } from "@/lib/format";

/** Ediciones que coinciden con el código: cada una lleva a su detalle. */
export function ReleaseCandidateList({ releases }: { releases: ReleaseCandidate[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {releases.map((release) => (
        <li key={release.id}>
          <Link
            href={`/releases/${release.id}`}
            className="flex items-center gap-3 rounded-card bg-surface p-3 shadow-card hover:bg-track"
          >
            <CoverArt releaseId={release.id} alt={`Portada de ${release.title}`} className="size-16 shrink-0 rounded-xl" />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p className="truncate font-bold">{release.title}</p>
              <p className="truncate text-sm text-ink-soft">{release.artist}</p>
              <p className="truncate text-xs text-ink-soft">
                {releaseSummary([
                  releaseYear(release.date),
                  countryName(release.country),
                  release.format,
                  release.label,
                  release.catalogNumber,
                  release.trackCount ? `${release.trackCount} canciones` : null,
                ])}
              </p>
              {release.inCollection && (
                <span className="mt-1 w-fit rounded-full bg-accent-soft px-2 py-0.5 text-xs font-bold text-accent-brand">
                  En tu colección
                </span>
              )}
            </div>
            <ChevronRight className="size-5 shrink-0 text-ink-soft" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}
