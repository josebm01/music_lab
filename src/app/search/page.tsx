import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoaderCircle } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { AlbumSearchForm } from "@/components/search/AlbumSearchForm";
import { ReleaseGroupList } from "@/components/search/ReleaseGroupList";
import { requireUser } from "@/lib/auth";
import { parseMusicBrainzLink } from "@/lib/format";
import { readSearchTerms } from "@/lib/navigation";
import { MusicBrainzError } from "@/lib/musicbrainz";
import { searchAlbums } from "@/lib/releases";

export const metadata: Metadata = { title: "Buscar" };

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <PageContainer>
      <header className="flex flex-col gap-1">
        <h1 className="text-[34px] leading-[1.05] font-semibold tracking-[-0.015em]">Buscar disco</h1>
        <p className="text-sm text-ink-soft">Para discos sin código de barras, como las ediciones digitales.</p>
      </header>
      {/* Los términos vienen de la URL: el formulario vacío sirve de fallback mientras se leen. */}
      <Suspense fallback={<AlbumSearchForm />}>
        <SearchContent searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}

async function SearchContent({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const { artist, album } = readSearchTerms(await searchParams);

  return (
    <>
      <AlbumSearchForm artist={artist} album={album} />
      {(artist || album) && (
        // `key`: con cada búsqueda nueva vuelve a mostrarse el "Buscando…" en lugar de los resultados anteriores.
        <Suspense key={`${artist}\n${album}`} fallback={<Searching />}>
          <SearchResults artist={artist} album={album} />
        </Suspense>
      )}
    </>
  );
}

async function SearchResults({ artist, album }: { artist: string; album: string }) {
  await requireUser();

  // Un enlace de MusicBrainz pegado en cualquiera de los campos lleva directo a la edición o al álbum.
  const link = parseMusicBrainzLink(album) ?? parseMusicBrainzLink(artist);
  if (link) redirect(link.entity === "release" ? `/releases/${link.id}` : `/release-groups/${link.id}`);

  let groups;
  try {
    groups = await searchAlbums({ artist, title: album });
  } catch (error) {
    if (!(error instanceof MusicBrainzError)) throw error;
    return (
      <p role="alert" className="rounded-card bg-surface p-4 text-center text-sm font-semibold text-danger shadow-card">
        {error.message}
      </p>
    );
  }

  if (groups.length === 0) {
    return (
      <p className="rounded-card bg-surface p-4 text-center text-sm text-ink-soft shadow-card">
        No encontramos nada en MusicBrainz. Revisa cómo se escribe o busca solo por artista.
      </p>
    );
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold text-ink-soft">
        {groups.length === 1 ? "1 resultado" : `${groups.length} resultados`}. Elige el álbum:
      </h2>
      <ReleaseGroupList groups={groups} searchTerms={{ artist, album }} />
    </section>
  );
}

function Searching() {
  return (
    <p className="flex items-center justify-center gap-2 py-6 text-ink-soft" role="status">
      <LoaderCircle className="size-5 animate-spin" aria-hidden />
      Buscando en MusicBrainz…
    </p>
  );
}
