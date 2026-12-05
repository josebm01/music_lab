import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ExternalLink } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { CollectionButton } from "@/components/releases/CollectionButton";
import { TrackList } from "@/components/releases/TrackList";
import { BackLink } from "@/components/shared/BackLink";
import { CoverArt } from "@/components/shared/CoverArt";
import { CoverBackdrop } from "@/components/shared/CoverBackdrop";
import { requireUser } from "@/lib/auth";
import {
  countryName,
  formatDuration,
  formatReleaseDate,
  musicBrainzUrl,
  releaseSummary,
  releaseTypeLabel,
  releaseYear,
  trackCountLabel,
} from "@/lib/format";
import { MusicBrainzError } from "@/lib/musicbrainz";
import { hasSearchTerms, readSearchTerms, withSearchTerms } from "@/lib/navigation";
import { getReleaseDetail, isMbid } from "@/lib/releases";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Disco" };

export default function ReleasePage({ params, searchParams }: PageProps<"/releases/[mbid]">) {
  return (
    <PageContainer>
      {/* Hasta saber de dónde se llegó, solo se reserva el espacio para no mostrar un destino equivocado. */}
      <Suspense fallback={<div className="h-11" aria-hidden />}>
        <ReleaseBackLink searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<ReleaseSkeleton />}>
        <ReleaseContent params={params} searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}

/** Desde una búsqueda (la URL trae `artist`/`album`) vuelve a sus resultados; si no, a la colección. */
async function ReleaseBackLink({ searchParams }: Pick<PageProps<"/releases/[mbid]">, "searchParams">) {
  const terms = readSearchTerms(await searchParams);
  return hasSearchTerms(terms) ? (
    <BackLink href={withSearchTerms("/search", terms)} label="Resultados" />
  ) : (
    <BackLink href="/" label="Colección" />
  );
}

async function ReleaseContent({ params, searchParams }: PageProps<"/releases/[mbid]">) {
  const { mbid } = await params;
  const searchTerms = readSearchTerms(await searchParams);
  await requireUser();
  if (!isMbid(mbid)) notFound();

  let release;
  try {
    // La primera vez lo trae de MusicBrainz y lo guarda; después sale de la BD.
    release = await getReleaseDetail(mbid);
  } catch (error) {
    if (!(error instanceof MusicBrainzError)) throw error;
    return (
      <p role="alert" className="rounded-card bg-surface p-4 text-center text-sm font-semibold text-danger shadow-card">
        {error.message}
      </p>
    );
  }
  if (!release) notFound();

  const totalMs = release.tracks.reduce((total, track) => total + (track.lengthMs ?? 0), 0);
  const details = [
    { 
      label: "Formato", 
      value: release.format 
    },
    { 
      label: "Publicado", 
      value: formatReleaseDate(release.date) 
    },
    { 
      label: "País", 
      value: countryName(release.country) 
    },
    { 
      label: "Sello", 
      value: release.label 
    },
    { 
      label: "Catálogo", 
      value: release.catalogNumber 
    },
    { 
      label: "Código de barras", 
      value: release.barcode, mono: true 
    },
  ].filter((detail) => detail.value);

  return (
    <>
      <section className="relative isolate overflow-hidden rounded-card bg-wine px-5 pt-7 pb-6 text-on-wine shadow-card sm:p-8">
        <CoverBackdrop releaseId={release.id} hasCover={release.hasCover} />
        <div className="relative flex flex-col items-center gap-6 text-center sm:flex-row sm:items-end sm:text-left">
          <CoverArt
            releaseId={release.id}
            hasCover={release.hasCover}
            size={500}
            alt={`Portada de ${release.title}`}
            className="w-full max-w-64 shrink-0 rounded-lg shadow-cover sm:w-52"
          />
          <div className="flex min-w-0 flex-col items-center gap-4 sm:items-start">
            <div className="flex flex-col gap-1.5">
              {release.primaryType && (
                <p className="text-[11px] font-semibold tracking-[0.14em] text-on-wine/70 uppercase">
                  {releaseTypeLabel(release.primaryType)}
                </p>
              )}
              <h1 className="text-[32px] leading-[1.08] font-semibold text-balance sm:text-[38px]">{release.title}</h1>
              <p className="text-base font-medium text-on-wine/85">{release.artist}</p>
              <p className="text-sm text-on-wine/65">
                {releaseSummary([releaseYear(release.date), countryName(release.country), release.format])}
              </p>
            </div>
            <CollectionButton
              releaseId={release.id}
              inCollection={release._count.collectionItems > 0}
              // Desde una búsqueda, al agregar se vuelve a los resultados para seguir agregando.
              returnTo={hasSearchTerms(searchTerms) ? withSearchTerms("/search", searchTerms) : undefined}
            />
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[22px] font-semibold">Canciones</h2>
          <p className="text-sm text-ink-soft tabular-nums">
            {trackCountLabel(release.tracks.length)}
            {totalMs > 0 && ` · ${formatDuration(totalMs)}`}
          </p>
        </div>
        <TrackList tracks={release.tracks} />
      </section>

      {details.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-[22px] font-semibold">La edición</h2>
          <dl className="divide-y divide-line border-y border-line text-sm">
            {details.map((detail) => (
              <div key={detail.label} className="flex items-baseline justify-between gap-4 py-2.5">
                <dt className="shrink-0 text-ink-soft">{detail.label}</dt>
                <dd className={cn("min-w-0 text-right font-medium wrap-break-word", detail.mono && "font-mono tabular-nums")}>
                  {detail.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <a
        href={musicBrainzUrl(release.id)}
        target="_blank"
        rel="noreferrer"
        className="-mt-2 flex h-11 w-fit items-center gap-1 text-xs font-semibold text-ink-soft hover:text-ink"
      >
        Ver en MusicBrainz
        <ExternalLink className="size-3.5" aria-hidden />
      </a>
    </>
  );
}

function ReleaseSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-6" aria-busy="true" aria-label="Cargando disco">
      <div className="flex flex-col items-center gap-6 rounded-card bg-track px-5 pt-7 pb-6 sm:flex-row sm:items-end sm:p-8">
        <div className="aspect-square w-full max-w-64 rounded-lg bg-line sm:w-52" />
        <div className="flex w-full flex-col items-center gap-2 sm:items-start">
          <div className="h-8 w-2/3 rounded-lg bg-line" />
          <div className="h-5 w-1/3 rounded-lg bg-line" />
        </div>
      </div>
      <div className="h-64 rounded-card bg-track" />
    </div>
  );
}
