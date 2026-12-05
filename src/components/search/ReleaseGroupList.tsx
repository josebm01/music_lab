import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ReleaseGroupCandidate } from "@/lib/releases";
import { CoverArt } from "@/components/shared/CoverArt";
import { releaseSummary, releaseTypeLabel, releaseYear } from "@/lib/format";
import { withSearchTerms, type SearchTerms } from "@/lib/navigation";

/** Álbumes encontrados por nombre: cada uno lleva a la lista de sus ediciones, o directo a la única que tenga. */
export function ReleaseGroupList({ groups, searchTerms }: { groups: ReleaseGroupCandidate[]; searchTerms: SearchTerms }) {
  return (
    <ul className="flex flex-col gap-2">
      {groups.map((group) => (
        <li key={group.id}>
          <Link
            // La búsqueda viaja en la URL para poder volver a estos resultados.
            href={withSearchTerms(
              group.onlyReleaseId ? `/releases/${group.onlyReleaseId}` : `/release-groups/${group.id}`,
              searchTerms,
            )}
            className="flex items-center gap-3 rounded-card bg-surface p-3 shadow-card hover:bg-track"
          >
            <CoverArt
              releaseId={group.id}
              entity="release-group"
              alt={`Portada de ${group.title}`}
              className="size-16 shrink-0 rounded-xl"
            />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p className="truncate font-bold">{group.title}</p>
              <p className="truncate text-sm text-ink-soft">{group.artist}</p>
              <p className="truncate text-xs text-ink-soft">
                {releaseSummary([
                  releaseYear(group.firstReleaseDate),
                  releaseTypeLabel(group.primaryType),
                  ...group.secondaryTypes.map(releaseTypeLabel),
                  group.releaseCount ? (group.releaseCount === 1 ? "1 edición" : `${group.releaseCount} ediciones`) : null,
                ])}
              </p>
              {group.inCollection && (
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
