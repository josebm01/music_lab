// Secciones de la app: las usan la barra inferior (celular) y la barra lateral (escritorio). Sin Prisma.

import { Library, ScanBarcode, Search, type LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Si la ruta actual pertenece a esta sección (el detalle de un disco cuenta como parte de la colección). */
  isActive: (pathname: string) => boolean;
}

export const NAV_ITEMS: NavItem[] = [
  {
    href: "/",
    label: "Colección",
    icon: Library,
    isActive: (path) => path === "/" || path.startsWith("/releases/"),
  },
  {
    href: "/scan",
    label: "Escanear",
    icon: ScanBarcode,
    isActive: (path) => path === "/scan",
  },
  {
    href: "/search",
    label: "Buscar",
    icon: Search,
    isActive: (path) =>
      path === "/search" || path.startsWith("/release-groups/"),
  },
];

// --- Volver a una búsqueda ---
// Al abrir un álbum o un disco desde /search, la búsqueda viaja en su URL (`/releases/…?artist=nsqk`) para que
// "Resultados" y "Agregar" regresen a esos mismos resultados. Solo se leen `artist` y `album`.

/** Para un texto de búsqueda no hace falta más; también evita URLs absurdas. */
const MAX_SEARCH_LENGTH = 200;

export interface SearchTerms {
  artist: string;
  album: string;
}

function searchParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : (value ?? "")).trim().slice(0, MAX_SEARCH_LENGTH);
}

/** Artista y álbum buscados, a partir de los `searchParams` de una página (vacíos si no vienen). */
export function readSearchTerms(params: Record<string, string | string[] | undefined>): SearchTerms {
  return { artist: searchParam(params.artist), album: searchParam(params.album) };
}

export function hasSearchTerms(terms: SearchTerms): boolean {
  return Boolean(terms.artist || terms.album);
}

/** `path` con la búsqueda en la URL ("/search?artist=name"); sin términos, `path` tal cual. */
export function withSearchTerms(path: string, terms: SearchTerms | undefined): string {
  const query = new URLSearchParams();
  if (terms?.artist) query.set("artist", terms.artist);
  if (terms?.album) query.set("album", terms.album);
  const search = query.toString();
  
  return search ? `${path}?${search}` : path;
}
