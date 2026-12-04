import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { barcodeVariants } from "./barcode";
import {
  artistCreditText,
  firstLabel,
  getRelease,
  mediaFormat,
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
  const releases = await searchReleasesByBarcode(barcodeVariants(barcode));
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
