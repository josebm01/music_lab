import type { CollectionEntry } from "@/lib/collection";
import { formatKind, formatTotalLength, type FormatKind } from "@/lib/format";
import { cn } from "@/lib/utils";

const KIND_LABELS: Record<FormatKind, string> = { Vinil: "Vinil", CD: "CD", Casete: "Casete", Digital: "Digital", Otro: "Otros" };

/** Números de la colección completa: discos, artistas, horas de música y cuántos hay de cada soporte. */
export function CollectionStats({ items, className }: { items: CollectionEntry[]; className?: string }) {
  const artists = new Set(items.map((item) => item.release.artist.toLocaleLowerCase("es"))).size;
  const totalMs = items.reduce((total, item) => total + item.release.totalMs, 0);

  const byKind = new Map<FormatKind, number>();
  for (const item of items) {
    const kind = formatKind(item.release.format);
    byKind.set(kind, (byKind.get(kind) ?? 0) + 1);
  }
  
  const kinds = [...byKind].sort((a, b) => b[1] - a[1]);

  const stats = [
    {
      label: items.length === 1 ? "disco" : "discos",
      value: String(items.length),
    },
    {
      label: artists === 1 ? "artista" : "artistas",
      value: String(artists),
    },
    ...(totalMs > 0
        ? [{ label: "de música", value: formatTotalLength(totalMs) }]
        : []),
  ];

  return (
    <section className={cn("flex flex-col gap-3", className)}>
      <h2 className="text-[22px] font-semibold">Resumen</h2>
      <div className="flex flex-1 flex-col justify-between gap-5 rounded-card bg-surface p-5 shadow-card">
        <ul className="flex flex-col gap-4">
          {stats.map(({ label, value }) => (
            <li key={label} className="flex items-baseline gap-2">
              <span className="text-[32px] leading-none font-semibold tracking-[-0.02em] tabular-nums">{value}</span>
              <span className="text-sm text-ink-soft">{label}</span>
            </li>
          ))}
        </ul>

        {kinds.length > 0 && (
          <div className="flex flex-col gap-2">
            {/* Barra proporcional por soporte. */}
            <div className="flex h-2 overflow-hidden rounded-full bg-track" aria-hidden>
              {kinds.map(([kind, count], index) => (
                <div
                  key={kind}
                  className={index === 0 ? "bg-accent-brand" : index === 1 ? "bg-ink/70" : "bg-ink-soft/50"}
                  style={{ width: `${(count / items.length) * 100}%` }}
                />
              ))}
            </div>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft tabular-nums">
              {kinds.map(([kind, count]) => (
                <li key={kind}>
                  <span className="font-semibold text-ink">{count}</span> {KIND_LABELS[kind]}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
