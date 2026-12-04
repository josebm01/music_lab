import "server-only";
import { prisma } from "./prisma";

/** Discos de la colección, los agregados más recientemente primero, con la duración total de cada uno. */
export async function listCollection() {
  const items = await prisma.collectionItem.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      release: {
        select: {
          id: true,
          title: true,
          artist: true,
          date: true,
          format: true,
          primaryType: true,
          hasCover: true,
          _count: { select: { tracks: true } },
        },
      },
    },
  });

  // Suma de las canciones con duración conocida; 0 si MusicBrainz no tiene ninguna.
  const lengths = await prisma.track.groupBy({
    by: ["releaseId"],
    where: { releaseId: { in: [...new Set(items.map((item) => item.releaseId))] } },
    _sum: { lengthMs: true },
  });
  const totals = new Map(lengths.map((row) => [row.releaseId, row._sum.lengthMs ?? 0]));

  return items.map((item) => ({ ...item, release: { ...item.release, totalMs: totals.get(item.releaseId) ?? 0 } }));
}

export type CollectionEntry = Awaited<ReturnType<typeof listCollection>>[number];

/** El release ya debe estar guardado (se guarda al abrir su detalle). */
export async function addToCollection(releaseId: string): Promise<void> {
  await prisma.collectionItem.create({ data: { releaseId } });
}

/** Quita todas las copias de ese release. */
export async function removeFromCollection(releaseId: string): Promise<void> {
  await prisma.collectionItem.deleteMany({ where: { releaseId } });
}
