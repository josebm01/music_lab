import type { ReleaseDetail } from "@/lib/releases";
import { formatDuration } from "@/lib/format";

type Track = ReleaseDetail["tracks"][number];

/** Canciones agrupadas por disco (solo se rotula el disco si hay más de uno), con su duración. */
export function TrackList({ tracks }: { tracks: Track[] }) {
  const discs = Map.groupBy(tracks, (track) => track.discNumber);

  return (
    <div className="flex flex-col gap-6">
      {[...discs].map(([discNumber, discTracks]) => (
        <section key={discNumber} className="flex flex-col">
          {discs.size > 1 && (
            <h3 className="pb-1 text-[11px] font-semibold tracking-[0.14em] text-accent-brand uppercase">Disco {discNumber}</h3>
          )}
          <ol className="divide-y divide-line border-y border-line">
            {discTracks.map((track) => (
              <li key={track.id} className="flex items-center gap-4 py-3">
                <span className="w-7 shrink-0 font-serif text-[15px] text-ink-soft tabular-nums">{track.number}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-medium">{track.title}</p>
                  {track.artist && <p className="truncate text-[13px] text-ink-soft">{track.artist}</p>}
                </div>
                <span className="shrink-0 text-sm text-ink-soft tabular-nums">
                  {track.lengthMs ? formatDuration(track.lengthMs) : "—"}
                </span>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
