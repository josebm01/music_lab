import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { barcodeVariants } from "./barcode";
import {
  artistCreditText,
  firstLabel,
  getRelease,
  getReleasesInGroup,
  mediaFormat,
  searchReleaseGroups,
  searchReleasesByBarcode,
  trackCount,
  type MbRelease,
} from "./musicbrainz";
import { prisma } from "./prisma";

const MBID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isMbid(value: string): boolean {
  return MBID_PATTERN.test(value);
}

/** Una edición que coincide con el código escaneado, para elegir cuál es el disco que tienes en la mano. */
export interface ReleaseCandidate {
  id: string;
  title: string;
  artist: string;
  date: string | null;
  country: string | null;
  format: string | null;
  label: string | null;
  catalogNumber: string | null;
  trackCount: number;
  inCollection: boolean;
}

/**
 * Ediciones con ese código de barras según MusicBrainz, marcando las que ya están en la colección.
 * Un mismo código puede corresponder a varias ediciones (reediciones, errores de captura), por eso es una lista.
 */
export async function findReleasesByBarcode(barcode: string): Promise<ReleaseCandidate[]> {
  return toCandidates(await searchReleasesByBarcode(barcodeVariants(barcode)));
}

/** Un álbum (release group) encontrado por nombre; luego se elige cuál de sus ediciones es la tuya. */
export interface ReleaseGroupCandidate {
  id: string;
  title: string;
  artist: string;
  primaryType: string | null;
  secondaryTypes: string[];
  firstReleaseDate: string | null;
  releaseCount: number | null;
  /** Si el álbum tiene una sola edición, su MBID: se abre directo sin pasar por la lista de ediciones. */
  onlyReleaseId: string | null;
  /** Alguna de sus ediciones está en la colección. */
  inCollection: boolean;
}

const TYPE_ORDER = ["Album", "EP", "Single"];

function typeRank(type: string | null | undefined): number {
  const index = TYPE_ORDER.indexOf(type ?? "");
  return index === -1 ? TYPE_ORDER.length : index;
}

/**
 * Álbumes por título y/o artista. Ordenados por relevancia y, a igual relevancia (p. ej. al buscar solo el
 * artista), primero álbumes, luego EP y sencillos, y del más reciente al más antiguo.
 */
export async function searchAlbums(query: { artist?: string; title?: string }): Promise<ReleaseGroupCandidate[]> {
  const groups = await searchReleaseGroups(query);
  if (groups.length === 0) return [];

  const owned = await prisma.release.findMany({
    where: { releaseGroupId: { in: groups.map((group) => group.id) }, collectionItems: { some: {} } },
    select: { releaseGroupId: true },
    distinct: ["releaseGroupId"],
  });
  const ownedIds = new Set(owned.map((release) => release.releaseGroupId));

  return groups
    .toSorted(
      (a, b) =>
        (b.score ?? 0) - (a.score ?? 0) ||
        typeRank(a["primary-type"]) - typeRank(b["primary-type"]) ||
        (b["first-release-date"] ?? "").localeCompare(a["first-release-date"] ?? ""),
    )
    .map((group) => ({
      id: group.id,
      title: group.title,
      artist: artistCreditText(group["artist-credit"]),
      primaryType: group["primary-type"] ?? null,
      secondaryTypes: group["secondary-types"] ?? [],
      firstReleaseDate: group["first-release-date"] || null,
      releaseCount: group.count ?? null,
      onlyReleaseId: group.count === 1 && group.releases?.length === 1 ? group.releases[0].id : null,
      inCollection: ownedIds.has(group.id),
    }));
}

/**
 * Ediciones de un álbum, de la más antigua a la más reciente (las que no tienen fecha al final), con los datos del
 * álbum tomados de la primera. `null` si el release group no existe o no tiene ediciones.
 */
export async function findReleaseGroupEditions(releaseGroupId: string) {
  const { releases, total } = await getReleasesInGroup(releaseGroupId);
  if (releases.length === 0) return null;

  const group = releases[0]["release-group"];
  const sorted = releases.toSorted((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));
  return {
    id: releaseGroupId,
    title: group?.title ?? releases[0].title,
    artist: artistCreditText(group?.["artist-credit"] ?? releases[0]["artist-credit"]),
    primaryType: group?.["primary-type"] ?? null,
    firstReleaseDate: group?.["first-release-date"] || null,
    total,
    releases: await toCandidates(sorted),
  };
}

/** Convierte releases de MusicBrainz en candidatos, marcando los que ya están en la colección. */
async function toCandidates(releases: MbRelease[]): Promise<ReleaseCandidate[]> {
  if (releases.length === 0) return [];

  const owned = await prisma.collectionItem.findMany({
    where: { releaseId: { in: releases.map((release) => release.id) } },
    select: { releaseId: true },
    distinct: ["releaseId"],
  });
  const ownedIds = new Set(owned.map((item) => item.releaseId));

  return releases.map((release) => ({
    id: release.id,
    title: release.title,
    artist: artistCreditText(release["artist-credit"]),
    date: release.date || null,
    country: release.country ?? null,
    format: mediaFormat(release.media),
    ...firstLabel(release),
    trackCount: trackCount(release),
    inCollection: ownedIds.has(release.id),
  }));
}

/** Release con canciones y número de copias en la colección. Si no está en la BD lo trae de MusicBrainz y lo guarda. */
export async function getReleaseDetail(mbid: string) {
  const cached = await findStoredRelease(mbid);
  if (cached) return cached;

  const release = await getRelease(mbid);
  if (!release) return null;

  try {
    await storeRelease(release);
  } catch (error) {
    // Otra petición lo guardó al mismo tiempo: basta con leerlo.
    if (!(error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")) throw error;
  }
  return findStoredRelease(mbid);
}

export type ReleaseDetail = NonNullable<Awaited<ReturnType<typeof getReleaseDetail>>>;

function findStoredRelease(id: string) {
  return prisma.release.findUnique({
    where: { id },
    include: {
      tracks: { orderBy: [{ discNumber: "asc" }, { position: "asc" }] },
      _count: { select: { collectionItems: true } },
    },
  });
}

async function storeRelease(release: MbRelease): Promise<void> {
  const artist = artistCreditText(release["artist-credit"]);
  const { label, catalogNumber } = firstLabel(release);

  await prisma.release.create({
    data: {
      id: release.id,
      releaseGroupId: release["release-group"]?.id ?? null,
      title: release.title,
      artist,
      date: release.date || null,
      country: release.country ?? null,
      barcode: release.barcode || null,
      label,
      catalogNumber,
      format: mediaFormat(release.media),
      primaryType: release["release-group"]?.["primary-type"] ?? null,
      hasCover: release["cover-art-archive"]?.front ?? false,
      tracks: {
        createMany: {
          data: (release.media ?? []).flatMap((medium) =>
            (medium.tracks ?? []).map((track) => {
              const trackArtist = artistCreditText(track["artist-credit"]);
              return {
                discNumber: medium.position,
                position: track.position,
                number: track.number,
                title: track.title,
                artist: trackArtist && trackArtist !== artist ? trackArtist : null,
                lengthMs: track.length ?? track.recording?.length ?? null,
                recordingId: track.recording?.id ?? null,
              };
            }),
          ),
        },
      },
    },
  });
}
