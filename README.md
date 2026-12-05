# Mis Discos

PWA para administrar tu colección de discos: escanea el código de barras con la cámara del celular, encuentra la edición en [MusicBrainz](https://musicbrainz.org) y guárdala con sus canciones, duraciones y portada. Los discos sin código de barras (como las ediciones digitales) se buscan por artista o álbum.

Está pensada primero para el celular; en escritorio usa una barra lateral y aprovecha el ancho de la pantalla.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · shadcn/ui · PostgreSQL 17 + Prisma 7 · Better Auth (Google) · `barcode-detector` (ZXing WASM)

## Requisitos

- Node.js 22 o superior
- Docker (para la base de datos local)
- Un cliente OAuth de Google ([Google Cloud Console](https://console.cloud.google.com/apis/credentials)) con el redirect URI `http://localhost:3001/api/auth/callback/google`

## Primeros pasos

```bash
cp .env.example .env       # y llena BETTER_AUTH_SECRET, GOOGLE_*, ALLOWED_EMAIL y MUSICBRAINZ_USER_AGENT
npm install                # también genera el cliente de Prisma
npm run db:up              # levanta Postgres en Docker (puerto 5434)
npx prisma migrate dev     # crea las tablas
npm run dev
```

Abre [http://localhost:3001](http://localhost:3001).

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo en el puerto 3001 |
| `npm run build` / `npm start` | Build y servidor de producción. En deploys de producción de Vercel, `build` aplica antes las migraciones |
| `npm run lint` | ESLint |
| `npm run db:up` / `npm run db:down` | Levanta / detiene Postgres en Docker |
| `npx prisma migrate dev` | Aplica cambios del schema; después corre `npx prisma generate` |
| `npm run db:migrate:prod` | Migra producción a mano (normalmente lo hace el deploy) |
| `npx prisma studio` | Explorar los datos |

## Probar en el celular

La cámara solo funciona con HTTPS (o en `localhost`), así que para escanear desde el teléfono:

- **Túnel sin login** (lo más rápido para probar): con `AUTH_DISABLED="true"` en `.env`, corre `npm run dev` y en otra terminal `ngrok http 3001`; abre en el celular la URL `https://….ngrok-free.app`. Mientras el túnel esté abierto, cualquiera con esa URL puede usar la app: ciérralo al terminar.
- **Túnel con login**: pon la URL del túnel en `BETTER_AUTH_URL` y como redirect URI en Google.
- **Deploy en Vercel**: agrega las variables de entorno y el redirect URI de producción en Google. Ahí `AUTH_DISABLED` se ignora.

Para instalarla: en iPhone, Safari → Compartir → *Agregar a inicio*; en Android, Chrome → *Instalar app*.

## Cómo funciona

1. **Escanear** (`/scan`): la cámara lee el EAN-13 / UPC-A. Chrome en Android usa el `BarcodeDetector` nativo; en iOS se carga ZXing en WebAssembly. También puedes escribir el código.
2. **Ediciones por código** (`/api/lookup`): el servidor busca en MusicBrainz las ediciones con ese código. Un mismo código puede corresponder a varias ediciones, así que eliges la tuya.
3. **Detalle** (`/releases/[mbid]`): canciones por disco, duración total, sello, país y portada. La primera vez se traen de MusicBrainz y se guardan en la base de datos. Desde aquí lo agregas o lo quitas de la colección.
4. **Colección** (`/`): tus discos con portada, del más reciente al más antiguo. Puedes filtrar por formato (vinil, CD, casete, digital), ordenar por fecha en que los agregaste, duración, artista o año, y cambiar entre la vista de portadas y la de lomos. En escritorio también muestra un resumen: número de discos y artistas, horas de música y cuántos hay de cada formato.

### Sin código de barras

**Buscar** (`/search`): escribe el artista, el álbum o los dos. Los resultados son álbumes (*release groups* de MusicBrainz), y se marcan los que ya están en tu colección. Al elegir uno, `/release-groups/[mbid]` lista sus ediciones para que escojas la tuya; si solo tiene una, abre esa directamente. También puedes pegar un enlace de MusicBrainz (de una edición o de un álbum) para ir directo. La búsqueda queda en la URL: desde el detalle, «Resultados» te regresa a ella, y al agregar un disco vuelves a los resultados para seguir agregando.

MusicBrainz permite **1 petición por segundo** y pide un `User-Agent` que identifique la app con un contacto (`MUSICBRAINZ_USER_AGENT`). El servidor respeta el límite y reintenta si la API está saturada.

## Base de datos local

| Campo | Valor |
|---|---|
| Host | `localhost` |
| Puerto | `5434` |
| Base de datos / usuario / contraseña | `music_app` |

Solo para desarrollo. Si tu `.env` apunta a Neon (producción), pon las URLs del Docker en `.env.development.local`: en dev ganan sobre `.env`. Fuera de producción, la app y Prisma se niegan a conectarse a una base que no sea `localhost` (para hacerlo a propósito: `ALLOW_REMOTE_DB=true`).
