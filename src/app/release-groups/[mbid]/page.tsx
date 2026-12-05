import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { PageContainer } from "@/components/layout/PageContainer";
import { ReleaseCandidateList } from "@/components/scan/ReleaseCandidateList";
import { BackLink } from "@/components/shared/BackLink";
import { CoverArt } from "@/components/shared/CoverArt";
import { requireUser } from "@/lib/auth";
import { releaseSummary, releaseTypeLabel, releaseYear } from "@/lib/format";
import { hasSearchTerms, readSearchTerms, withSearchTerms } from "@/lib/navigation";
import { MusicBrainzError } from "@/lib/musicbrainz";
import { findReleaseGroupEditions, isMbid } from "@/lib/releases";

export const metadata: Metadata = { title: "Ediciones" };

/** Un álbum (release group) con sus ediciones, para elegir cuál es la tuya. No se guarda nada hasta abrir una. */
export default function ReleaseGroupPage({ params, searchParams }: PageProps<"/release-groups/[mbid]">) {
  return (
    <PageContainer>
      <Suspense fallback={<BackLink href="/search" label="Buscar" />}>
        <SearchBackLink searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<EditionsSkeleton />}>
        <EditionsContent params={params} searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}

/** Si se llegó desde una búsqueda, vuelve a sus resultados; si no (p. ej. un enlace pegado), al buscador. */
async function SearchBackLink({ searchParams }: Pick<PageProps<"/release-groups/[mbid]">, "searchParams">) {
  const terms = readSearchTerms(await searchParams);
  return hasSearchTerms(terms) ? (
    <BackLink href={withSearchTerms("/search", terms)} label="Resultados" />
  ) : (
    <BackLink href="/search" label="Buscar" />
  );
}

async function EditionsContent({ params, searchParams }: PageProps<"/release-groups/[mbid]">) {
  const { mbid } = await params;
  const searchTerms = readSearchTerms(await searchParams);
  await requireUser();

  if (!isMbid(mbid)) notFound();

  let group;
  try {
    group = await findReleaseGroupEditions(mbid);
  } catch (error) {
    if (!(error instanceof MusicBrainzError)) throw error;
    return (
      <p role="alert" className="rounded-card bg-surface p-4 text-center text-sm font-semibold text-danger shadow-card">
        {error.message}
      </p>
    );
  }
  
  if (!group) notFound();
  // Con una sola edición no hay nada que elegir.
  if (group.releases.length === 1) redirect(withSearchTerms(`/releases/${group.releases[0].id}`, searchTerms));

  return (
    <>
      <header className="flex items-center gap-4">
        <CoverArt
          releaseId={group.id}
          entity="release-group"
          size={250}
          alt={`Portada de ${group.title}`}
          className="size-24 shrink-0 rounded-2xl shadow-card"
        />
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-2xl leading-tight font-semibold tracking-[-0.01em] text-balance">{group.title}</h1>
          <p className="truncate font-semibold text-ink-soft">{group.artist}</p>
          <p className="text-sm text-ink-soft">
            {releaseSummary([releaseTypeLabel(group.primaryType), releaseYear(group.firstReleaseDate)])}
          </p>
        </div>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold text-ink-soft">
          {group.total} ediciones. Elige la tuya:
          {group.total > group.releases.length && ` (se muestran las primeras ${group.releases.length})`}
        </h2>
        <ReleaseCandidateList releases={group.releases} searchTerms={searchTerms} />
      </section>
    </>
  );
}

function EditionsSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Cargando ediciones">
      <div className="flex items-center gap-4">
        <div className="size-24 shrink-0 animate-pulse rounded-2xl bg-track" />
        <div className="flex flex-1 flex-col gap-2">
          <div className="h-6 w-3/4 animate-pulse rounded bg-track" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-track" />
        </div>
      </div>
      {
        Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="h-22 animate-pulse rounded-card bg-track" />
        ))
      }
    </div>
  );
}
