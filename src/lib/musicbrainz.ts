import "server-only";
import { connection } from "next/server";

// Cliente mínimo de la API de MusicBrainz (https://musicbrainz.org/doc/MusicBrainz_API).
// Reglas de la API: máximo 1 petición por segundo y un User-Agent que identifique la app; si no se cumplen,
// bloquean la IP. Por eso solo se llama desde el servidor y lo consultado se guarda en la BD (src/lib/releases.ts).

const API_ROOT = "https://musicbrainz.org/ws/2";
/** Un poco más de 1 s entre peticiones para no rozar el límite. */
const MIN_INTERVAL_MS = 1100;
const TIMEOUT_MS = 10_000;
/** Esperas extra antes de cada reintento tras un 503. */
const RETRY_DELAYS_MS = [1000, 2500];

export class MusicBrainzError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MusicBrainzError";
  }
}

// --- Respuestas (solo los campos que usamos) ---

export type MbArtistCredit = { name: string; joinphrase?: string }[];

export interface MbMedium {
  position: number;
  format?: string | null;
  "track-count": number;
  tracks?: MbTrack[];
}

export interface MbTrack {
  position: number;
  /** Como viene impreso: "1", "A1"… */
  number: string;
  title: string;
  length?: number | null;
  "artist-credit"?: MbArtistCredit;
  recording?: { id: string; length?: number | null };
}

export interface MbRelease {
  id: string;
  title: string;
  date?: string;
  country?: string | null;
  barcode?: string | null;
  "artist-credit"?: MbArtistCredit;
  "release-group"?: Partial<MbReleaseGroup> & { id: string };
  "label-info"?: { "catalog-number"?: string | null; label?: { name: string } | null }[];
  media?: MbMedium[];
  "cover-art-archive"?: { front: boolean };
}

/** Álbum abstracto que agrupa sus ediciones (releases). */
export interface MbReleaseGroup {
  id: string;
  title: string;
  "primary-type"?: string | null;
  "secondary-types"?: string[];
  "first-release-date"?: string;
  "artist-credit"?: MbArtistCredit;
  /** Solo en búsquedas: número de ediciones. */
  count?: number;
  /** Solo en búsquedas: relevancia de 0 a 100. */
  score?: number;
  /** Solo en búsquedas: sus ediciones, apenas con id y título. */
  releases?: { id: string }[];
}

// --- Límite de 1 petición por segundo ---

let nextSlot = 0;

/** Reserva el siguiente turno libre y espera a que llegue. Es por proceso: en serverless cada instancia lleva el suyo. */
function waitForTurn(): Promise<void> {
  const now = Date.now();
  const slot = Math.max(now, nextSlot);
  nextSlot = slot + MIN_INTERVAL_MS;
  return new Promise((resolve) => setTimeout(resolve, slot - now));
}

function userAgent(): string {
  return process.env.MUSICBRAINZ_USER_AGENT?.trim() || "MisDiscos/0.1 ( proyecto personal )";
}

/** GET a la API en JSON. Devuelve `null` si MusicBrainz responde 404. */
async function request<T>(path: string, params: Record<string, string>): Promise<T | null> {
  // Hablar con MusicBrainz es siempre trabajo de la petición, nunca del prerender. Sin esto, con `cacheComponents`
  // Next detiene el render al ver el `Date.now()` de la cola ("encountered the unstable value Date.now()").
  await connection();

  const url = new URL(`${API_ROOT}${path}`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  url.searchParams.set("fmt", "json");

  let response: Response | undefined;
  // 503 = límite excedido o servidor cargado: se reintenta esperando un poco más cada vez.
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS_MS[attempt - 1]));
    await waitForTurn();
    try {
      response = await fetch(url, {
        headers: { "User-Agent": userAgent(), Accept: "application/json" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      throw new MusicBrainzError("No se pudo conectar con MusicBrainz. Revisa tu conexión e intenta de nuevo.");
    }
    if (response.status !== 503) break;
  }

  if (!response || response.status === 503) {
    throw new MusicBrainzError("MusicBrainz está saturado. Intenta de nuevo en unos segundos.");
  }
  if (response.status === 404) return null;
  if (!response.ok) throw new MusicBrainzError(`MusicBrainz respondió con un error (${response.status}).`);
  return (await response.json()) as T;
}

// --- Consultas ---

/** Releases (ediciones) con alguno de esos códigos de barras. */
export async function searchReleasesByBarcode(barcodes: string[]): Promise<MbRelease[]> {
  const query = barcodes.map((code) => `barcode:${code}`).join(" OR ");
  const result = await request<{ releases: MbRelease[] }>("/release", { query, limit: "25" });
  return result?.releases ?? [];
}

/** Caracteres con significado en la sintaxis de Lucene; se escapan para buscar el texto tal cual. */
const LUCENE_SPECIAL = /[+\-&|!(){}[\]^"~*?:\\/]/g;

function luceneText(text: string): string {
  return text.trim().replace(LUCENE_SPECIAL, "\\$&");
}

/** Álbumes (release groups) por título y/o artista. Basta con uno de los dos. */
export async function searchReleaseGroups({ artist, title }: { artist?: string; title?: string }): Promise<MbReleaseGroup[]> {
  const clauses: string[] = [];
  if (title?.trim()) clauses.push(`releasegroup:(${luceneText(title)})`);
  if (artist?.trim()) clauses.push(`artist:(${luceneText(artist)})`);
  if (clauses.length === 0) return [];

  const result = await request<{ "release-groups": MbReleaseGroup[] }>("/release-group", {
    query: clauses.join(" AND "),
    limit: "50",
  });
  return result?.["release-groups"] ?? [];
}

/** Máximo que la API devuelve por página al listar (browse). */
export const BROWSE_LIMIT = 100;

/** Ediciones de un release group, con formato, sello y el propio grupo. Solo la primera página (100). */
export async function getReleasesInGroup(releaseGroupId: string): Promise<{ releases: MbRelease[]; total: number }> {
  const result = await request<{ releases: MbRelease[]; "release-count": number }>("/release", {
    "release-group": releaseGroupId,
    inc: "media labels artist-credits release-groups",
    limit: String(BROWSE_LIMIT),
  });
  return { releases: result?.releases ?? [], total: result?.["release-count"] ?? 0 };
}

/** Release con sus medios, canciones (con duración), artistas y sello. `null` si el MBID no existe. */
export function getRelease(mbid: string): Promise<MbRelease | null> {
  return request<MbRelease>(`/release/${mbid}`, { inc: "recordings artist-credits labels release-groups" });
}

// --- Ayudas para convertir las respuestas ---

/** "Daft Punk feat. Pharrell Williams": nombres acreditados con sus uniones. */
export function artistCreditText(credit: MbArtistCredit | undefined): string {
  return (credit ?? []).map((part) => `${part.name}${part.joinphrase ?? ""}`).join("").trim();
}

/** "CD", "2×CD", "CD + DVD". */
export function mediaFormat(media: MbMedium[] | undefined): string | null {
  if (!media?.length) return null;
  const counts = new Map<string, number>();
  for (const medium of media) {
    const format = medium.format ?? "Desconocido";
    counts.set(format, (counts.get(format) ?? 0) + 1);
  }
  return [...counts].map(([format, count]) => (count > 1 ? `${count}×${format}` : format)).join(" + ");
}

/** Primer sello y número de catálogo que tenga el release. */
export function firstLabel(release: MbRelease): { label: string | null; catalogNumber: string | null } {
  const info = release["label-info"]?.find((entry) => entry.label?.name) ?? release["label-info"]?.[0];
  return { label: info?.label?.name ?? null, catalogNumber: info?.["catalog-number"] ?? null };
}

export function trackCount(release: MbRelease): number {
  return (release.media ?? []).reduce((total, medium) => total + medium["track-count"], 0);
}
