import Form from "next/form";
import { Search } from "lucide-react";

const INPUT_CLASS =
  "h-12 w-full min-w-0 rounded-control border border-line-strong bg-surface px-4 placeholder:text-ink-soft/60";

/**
 * Búsqueda por artista y/o álbum. Es un formulario GET a /search: los términos quedan en la URL, así que
 * "atrás" regresa a los resultados. En "Álbum" también se puede pegar un enlace de MusicBrainz.
 */
export function AlbumSearchForm({ artist = "", album = "" }: { artist?: string; album?: string }) {
  return (
    // `key`: al cambiar de búsqueda (p. ej. con "atrás") los campos vuelven a tomar los valores de la URL.
    <Form key={`${artist}\n${album}`} action="/search" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="search-artist" className="text-sm font-semibold text-ink-soft">
          Artista
        </label>
        <input
          id="search-artist"
          name="artist"
          defaultValue={artist}
          autoComplete="off"
          placeholder="Radiohead"
          className={INPUT_CLASS}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="search-album" className="text-sm font-semibold text-ink-soft">
          Álbum
        </label>
        <input
          id="search-album"
          name="album"
          defaultValue={album}
          autoComplete="off"
          placeholder="OK Computer"
          className={INPUT_CLASS}
        />
        <p className="text-xs text-ink-soft">Basta con uno de los dos. También puedes pegar un enlace de MusicBrainz.</p>
      </div>
      <button
        type="submit"
        className="flex h-12 items-center justify-center gap-2 rounded-control bg-ink px-5 font-bold text-on-ink hover:opacity-90"
      >
        <Search className="size-5" aria-hidden />
        Buscar
      </button>
    </Form>
  );
}
