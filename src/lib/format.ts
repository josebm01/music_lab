// Formato de datos de discos para la UI. Sin Prisma: se puede importar desde Client Components.

/** "3:07", o "1:02:45" si pasa de una hora. */
export function formatDuration(ms: number): string {
  const totalSeconds = Math.round(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}` : `${minutes}:${seconds}`;
}

/** Duración de un disco completo, redondeada a minutos: "49 min", "1 h 12 min". */
export function formatTotalLength(ms: number): string {
  const minutes = Math.max(1, Math.round(ms / 60_000));
  if (minutes < 60) return `${minutes}\u00a0min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}\u00a0h\u00a0${rest}\u00a0min` : `${hours}\u00a0h`;
}

/** MusicBrainz da fechas parciales ("1997", "1997-05", "1997-05-21"); en listas basta el año. */
export function releaseYear(date: string | null | undefined): string | null {
  return date ? date.slice(0, 4) : null;
}

const MONTH_YEAR = new Intl.DateTimeFormat("es-MX", { month: "long", year: "numeric", timeZone: "UTC" });
const FULL_DATE = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** Fecha parcial de MusicBrainz en texto: "1997", "mayo de 1997" o "21 de mayo de 1997". */
export function formatReleaseDate(date: string | null | undefined): string | null {
  if (!date) return null;
  const [year, month, day] = date.split("-").map(Number);
  if (Number.isNaN(year)) return date;
  if (!month) return String(year);
  const value = new Date(Date.UTC(year, month - 1, day || 1));
  return (day ? FULL_DATE : MONTH_YEAR).format(value);
}

const RELEASE_TYPES: Record<string, string> = {
  Album: "Álbum",
  Single: "Sencillo",
  EP: "EP",
  Broadcast: "Transmisión",
  Other: "Otro",
  // Tipos secundarios.
  Compilation: "Recopilación",
  Live: "En vivo",
  Soundtrack: "Banda sonora",
  Remix: "Remixes",
  "DJ-mix": "DJ mix",
  "Mixtape/Street": "Mixtape",
  Demo: "Demo",
  Interview: "Entrevista",
  Spokenword: "Hablado",
  Audiobook: "Audiolibro",
};

/** Tipo del release group en español ("Album" → "Álbum"). Sirve también para los secundarios ("Live" → "En vivo"). */
export function releaseTypeLabel(type: string | null | undefined): string | null {
  if (!type) return null;
  return RELEASE_TYPES[type] ?? type;
}

const SPECIAL_COUNTRIES: Record<string, string> = { XW: "Mundial", XE: "Europa", XU: "Desconocido" };
const countryNames = new Intl.DisplayNames("es-MX", { type: "region" });

/** Nombre del país a partir del código ISO de MusicBrainz ("MX" → "México"). */
export function countryName(code: string | null | undefined): string | null {
  if (!code) return null;
  if (SPECIAL_COUNTRIES[code]) return SPECIAL_COUNTRIES[code];
  try {
    return countryNames.of(code) ?? code;
  } catch {
    return code;
  }
}

/** Datos de la edición en una línea: "1997 · México · CD · EMI". */
export function releaseSummary(parts: (string | null | undefined)[]): string {
  return parts.filter(Boolean).join(" · ");
}

// Con espacio de no separación (\u00a0) para que "16 canciones" o "59 min" no se partan al saltar de línea.

/** "1 canción", "12 canciones". */
export function trackCountLabel(count: number): string {
  return count === 1 ? "1\u00a0canción" : `${count}\u00a0canciones`;
}

export type FormatKind = "Vinil" | "CD" | "Casete" | "Digital" | "Otro";

/**
 * Tipo de soporte para agrupar la colección, a partir del resumen de medios ("12\" Vinyl", "2×CD + DVD",
 * "Digital Media"). Si una edición mezcla físico y digital, cuenta como física.
 */
export function formatKind(format: string | null | undefined): FormatKind {
  if (!format) return "Otro";
  if (/vinyl/i.test(format)) return "Vinil";
  if (/\bCD\b/.test(format)) return "CD";
  if (/cassette/i.test(format)) return "Casete";
  if (/digital/i.test(format)) return "Digital";
  return "Otro";
}

export type CoverEntity = "release" | "release-group";

/**
 * Portada del Cover Art Archive; `size` es una miniatura que el propio archivo ya sirve redimensionada.
 * La de un release group es la que MusicBrainz eligió como representativa entre sus ediciones.
 */
export function coverUrl(id: string, size: 250 | 500 | 1200 = 500, entity: CoverEntity = "release"): string {
  return `https://coverartarchive.org/${entity}/${id}/front-${size}`;
}

export function musicBrainzUrl(releaseId: string): string {
  return `https://musicbrainz.org/release/${releaseId}`;
}

const MUSICBRAINZ_LINK = /musicbrainz\.org\/(release|release-group)\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i;

/** Enlace a una edición o a un álbum de MusicBrainz → su tipo y MBID; `null` si el texto no es uno. */
export function parseMusicBrainzLink(text: string): { entity: CoverEntity; id: string } | null {
  const match = MUSICBRAINZ_LINK.exec(text);
  return match ? { entity: match[1].toLowerCase() as CoverEntity, id: match[2].toLowerCase() } : null;
}
