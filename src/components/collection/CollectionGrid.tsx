"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpDown, AudioLines, CalendarDays, CassetteTape, Clock3, Disc3, MicVocal, type LucideIcon } from "lucide-react";
import type { CollectionEntry } from "@/lib/collection";
import { useCollectionView } from "@/lib/collection-view";
import { CollectionSpines } from "@/components/collection/CollectionSpines";
import { PillSelect } from "@/components/collection/PillSelect";
import { ViewToggle } from "@/components/collection/ViewToggle";
import { CoverArt } from "@/components/shared/CoverArt";
import {
  formatKind,
  formatTotalLength,
  releaseSummary,
  releaseYear,
  trackCountLabel,
  type FormatKind,
} from "@/lib/format";
import { cn } from "@/lib/utils";

const KIND_ORDER: FormatKind[] = ["Vinil", "CD", "Casete", "Digital", "Otro"];
const KIND_LABELS: Record<FormatKind, string> = {
  Vinil: "Vinil",
  CD: "CD",
  Casete: "Casete",
  Digital: "Digital",
  Otro: "Otros",
};
const KIND_ICONS: Record<FormatKind, LucideIcon> = {
  Vinil: Disc3,
  CD: Disc3,
  Casete: CassetteTape,
  Digital: AudioLines,
  Otro: Disc3,
};

type SortOrder =
  | "recent"
  | "longest"
  | "shortest"
  | "artist-year"
  | "artist-asc"
  | "artist-desc"
  | "year-desc"
  | "year-asc";

/** Valor de un selector cuando el orden activo es de otro selector: muestra solo su etiqueta. */
const NONE = "";
type SortChoice = SortOrder | typeof NONE;
type SortOption = { value: SortChoice; label: string; hidden?: boolean };

/**
 * Hay un solo orden activo, repartido en tres selectores: el general, el de artista y el de año.
 * Cada selector muestra su opción si el orden activo es suyo; si no, su etiqueta (opción oculta, no se puede elegir).
 */
const SORT_SELECTS: { label: string; icon: typeof ArrowUpDown; options: SortOption[] }[] = [
  {
    label: "Ordenar por",
    icon: ArrowUpDown,
    options: [
      { value: NONE, label: "Orden", hidden: true },
      { value: "recent", label: "Recientes" },
      { value: "longest", label: "Más largos" },
      { value: "shortest", label: "Más cortos" },
      { value: "artist-year", label: "Artista y año" },
    ],
  },
  {
    label: "Ordenar por artista",
    icon: MicVocal,
    options: [
      { value: NONE, label: "Artista", hidden: true },
      { value: "artist-asc", label: "Artista (A–Z)" },
      { value: "artist-desc", label: "Artista (Z–A)" },
    ],
  },
  {
    label: "Ordenar por año",
    icon: CalendarDays,
    options: [
      { value: NONE, label: "Año", hidden: true },
      { value: "year-desc", label: "Año (más reciente)" },
      { value: "year-asc", label: "Año (más viejo)" },
    ],
  },
];

// Orden alfabético en español: ignora mayúsculas y acentos ("base") y compara los números por su valor ("2" antes que "10").
const collator = new Intl.Collator("es", { sensitivity: "base", numeric: true });

/** Compara dos valores dejando siempre al final los que faltan (sin duración, sin fecha). */
function missingLast<T>(a: T | null | undefined, b: T | null | undefined, compare: (a: T, b: T) => number): number {
  if (!a || !b) return Number(!a) - Number(!b);
  return compare(a, b);
}

// Fechas parciales de MusicBrainz ("1997", "1997-05-21"): como texto ya quedan en orden cronológico.
const byDate = (direction: 1 | -1) => (a: CollectionEntry, b: CollectionEntry) =>
  missingLast(a.release.date, b.release.date, (x, y) => x.localeCompare(y) * direction);

const byArtist = (direction: 1 | -1) => (a: CollectionEntry, b: CollectionEntry) =>
  collator.compare(a.release.artist, b.release.artist) * direction;

const byTitle = (a: CollectionEntry, b: CollectionEntry) => collator.compare(a.release.title, b.release.title);

/**
 * Los empates conservan el orden de llegada (los agregados más recientemente primero).
 * Por artista, los discos de un mismo artista van del más antiguo al más nuevo; por año, los del mismo año van por artista.
 */
function sortItems(items: CollectionEntry[], order: SortOrder): CollectionEntry[] {
  switch (order) {
    case "recent":
      return items;
    case "longest":
    case "shortest": {
      const direction = order === "longest" ? -1 : 1;
      return items.toSorted((a, b) => missingLast(a.release.totalMs, b.release.totalMs, (x, y) => (x - y) * direction));
    }
    case "artist-year":
    case "artist-asc":
      return items.toSorted((a, b) => byArtist(1)(a, b) || byDate(1)(a, b) || byTitle(a, b));
    case "artist-desc":
      return items.toSorted((a, b) => byArtist(-1)(a, b) || byDate(1)(a, b) || byTitle(a, b));
    case "year-desc":
      return items.toSorted((a, b) => byDate(-1)(a, b) || byArtist(1)(a, b) || byTitle(a, b));
    case "year-asc":
      return items.toSorted((a, b) => byDate(1)(a, b) || byArtist(1)(a, b) || byTitle(a, b));
  }
}

/**
 * Toda la colección, en cuadrícula de portadas o como estante de lomos (vista guardada en el navegador). Se ordena por llegada, duración, artista o año y, si hay más de un soporte,
 * se filtra por formato.
 */
export function CollectionGrid({ items }: { items: CollectionEntry[] }) {
  const [format, setFormat] = useState<FormatKind | null>(null);
  const [order, setOrder] = useState<SortOrder>("recent");
  const [view, setView] = useCollectionView();

  const kinds = new Set(items.map((item) => formatKind(item.release.format)));
  const formats = KIND_ORDER.filter((kind) => kinds.has(kind));
  const filtered = format ? items.filter((item) => formatKind(item.release.format) === format) : items;
  const visible = sortItems(filtered, order);
  const badge = "absolute bottom-2 flex items-center gap-1 rounded-full bg-black/55 px-2 py-1 text-[11px] leading-none font-semibold text-white backdrop-blur-sm";

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col">
          <h2 className="text-[22px] font-semibold">Toda la colección</h2>
          <p className="text-sm text-ink-soft tabular-nums">{visible.length === 1 ? "1 disco" : `${visible.length} discos`}</p>
        </div>
        <ViewToggle view={view} onChange={setView} />
      </div>

      {/* Celular: formato y orden en renglones aparte. Escritorio: un solo renglón, formato a la izquierda y orden a la derecha. */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between lg:gap-6">
        {formats.length > 1 && (
          <div
            className="-mx-5 flex gap-2 overflow-x-auto px-5 scrollbar-none lg:mx-0 lg:px-0"
            role="group"
            aria-label="Filtrar por formato"
          >
            {[null, ...formats].map((kind) => {
              const active = format === kind;
              return (
                <button
                  key={kind ?? "all"}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFormat(kind)}
                  className="flex h-11 shrink-0 items-center"
                >
                  <span
                    className={cn(
                      "flex h-9 items-center rounded-full border px-4 text-sm font-semibold transition-colors",
                      active ? "border-ink bg-ink text-on-ink" : "border-line-strong text-ink hover:bg-track",
                    )}
                  >
                    {kind ? KIND_LABELS[kind] : "Todos"}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-2 lg:ml-auto lg:justify-end">
          {SORT_SELECTS.map(({ label, icon, options }) => {
            const owns = options.some((option) => option.value === order);
            return (
              <PillSelect
                key={label}
                label={label}
                icon={icon}
                value={owns ? order : NONE}
                options={options}
                // "Recientes" es el orden predeterminado: no se marca.
                active={owns && order !== "recent"}
                onChange={(value) => value !== NONE && setOrder(value)}
              />
            );
          })}
        </div>
      </div>

      {view === "spines" ? (
        <CollectionSpines items={visible} />
      ) : (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-8 xl:grid-cols-5 2xl:grid-cols-6">
          {visible.map(({ id, release }) => {
            const kind = formatKind(release.format);
            const KindIcon = KIND_ICONS[kind];
            // Lo que no es vinil, CD, casete ni digital (DVD, Blu-ray, SACD…) muestra el formato tal como viene.
            const kindLabel = kind === "Otro" ? release.format : KIND_LABELS[kind];
            return (
              <li key={id}>
                <Link href={`/releases/${release.id}`} className="group flex flex-col gap-2.5">
                  <div className="relative">
                    <CoverArt
                      releaseId={release.id}
                      hasCover={release.hasCover}
                      alt={`Portada de ${release.title}`}
                      className="rounded-lg shadow-card transition-transform group-hover:-translate-y-0.5"
                    />
                    {kindLabel && (
                      <span className={cn(badge, "left-2 max-w-[calc(50%-12px)]")}>
                        <KindIcon className="size-3 shrink-0" aria-hidden />
                        <span className="sr-only">Formato: </span>
                        <span className="truncate">{kindLabel}</span>
                      </span>
                    )}
                    {release.totalMs > 0 && (
                      <span className={cn(badge, "right-2 tabular-nums")}>
                        <Clock3 className="size-3" aria-hidden />
                        <span className="sr-only">Duración: </span>
                        {formatTotalLength(release.totalMs)}
                      </span>
                    )}
                  </div>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <p className="truncate text-[15px] leading-snug font-semibold">{release.title}</p>
                    <p className="truncate text-[13px] text-ink-soft">{release.artist}</p>
                    <p className="truncate text-xs text-ink-soft tabular-nums">
                      {releaseSummary([
                        releaseYear(release.date),
                        release._count.tracks ? trackCountLabel(release._count.tracks) : null,
                      ])}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
