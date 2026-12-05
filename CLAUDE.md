# Mis Discos — colección de discos

PWA para administrar una colección de discos físicos (CD, vinil): se escanea el código de barras con la cámara del celular, se busca la edición en MusicBrainz y se guarda con sus canciones y duraciones. Uso personal (un solo usuario), mobile-first.

## Stack
- Next.js 16 (App Router, `cacheComponents`) + TypeScript, en `src/`
- Tailwind CSS v4 (tokens en `src/app/globals.css`), shadcn/ui configurado (`components.json`) para cuando haga falta un componente base, `lucide-react` para íconos
- PostgreSQL + Prisma 7 (`prisma/schema.prisma`); Neon en producción
- Backend con Server Actions y Route Handlers de Next.js
- Escáner: `BarcodeDetector` nativo cuando existe (Chrome Android); si no (Safari iOS), el paquete `barcode-detector` (ZXing en WebAssembly), cargado bajo demanda en `src/lib/barcode-detector.ts`

## Comandos
- `npm run db:up` / `npm run db:down` — Postgres en Docker (`docker-compose.yml`, puerto **5434** del host). Copiar `.env.example` a `.env` la primera vez.
- `npm run dev` — servidor local en **http://localhost:3001** (el 3000 es de my-expenses)
- `npx prisma migrate dev` — aplicar cambios al schema; luego `npx prisma generate` (Prisma 7 no lo hace solo). El cliente se genera en `src/generated/prisma` (ignorado en git).
- `npm run lint` y `npx tsc --noEmit` — correr antes de dar algo por terminado
- `.env.development.local` gana sobre `.env` en dev. Fuera de `NODE_ENV=production` hay un guard que rechaza bases no locales (`ALLOW_REMOTE_DB=true` lo salta). En Vercel, `build` corre `prisma migrate deploy` solo si `VERCEL_ENV=production`.

## Flujo principal
1. `/scan` (`ScanFlow`): la cámara lee el código (o se escribe a mano) → `GET /api/lookup?barcode=`.
2. `/api/lookup` busca en MusicBrainz todas las ediciones (*releases*) con ese código. Un código puede dar varias (p. ej. la misma edición en Europa, EE. UU. y Canadá): se muestran para elegir; si hay una sola se abre directo.
3. `/releases/[mbid]`: la primera vez trae el release con sus canciones de MusicBrainz y lo guarda en `releases` / `tracks`; después sale de la BD. Desde ahí se agrega o se quita de la colección.
4. `/`: la colección (`collection_items`), lo más reciente primero.

Sin código de barras (ediciones digitales, discos sin capturar): `/search?artist=&album=` busca **release groups** por nombre (`searchAlbums`) → `/release-groups/[mbid]` lista sus ediciones (una sola petición *browse*, hasta 100; si hay una sola edición redirige) → `/releases/[mbid]` como arriba. Pegar un enlace de MusicBrainz (release o release group) en la búsqueda lleva directo. Nada se guarda en la BD hasta abrir una edición.

## MusicBrainz (`src/lib/musicbrainz.ts`)
- Máximo **1 petición por segundo** y `User-Agent` con contacto (`MUSICBRAINZ_USER_AGENT`); si no se cumplen, bloquean la IP. Solo se llama desde el servidor; el cliente nunca habla con MusicBrainz.
- El límite se respeta con una cola por proceso y reintentos ante 503. Cualquier llamada nueva a la API debe pasar por `request()`.
- Lo que se consulta se guarda en la BD; no volver a pedir un release que ya está en `releases`.
- Un **release** es una edición concreta (lo que identifica el código de barras); un **release group** es el álbum abstracto que agrupa sus ediciones. Se guarda el release y su `releaseGroupId`.
- UPC-A (12 dígitos) y EAN-13 con 0 inicial son el mismo código: `barcodeVariants()` busca ambos.
- Portadas: Cover Art Archive (`coverUrl()`), con `<img>` normal porque ya sirve miniaturas de 250/500/1200 px.

## Modelo de datos
- `Release` — copia local de MusicBrainz; su `id` es el MBID.
- `Track` — canciones por disco (`discNumber`) y posición; `lengthMs` puede faltar.
- `CollectionItem` — un disco físico propio; puede haber varias copias del mismo release. Tiene `location`, `notes` y `acquiredAt` (aún sin pantalla para editarlos).

## Convenciones
- UI y textos en español; código (variables, funciones, archivos) en inglés.
- Componentes en `src/components/<dominio>/` (`layout/`, `shared/`, `auth/`, `scan/`, `search/`, `releases/`, `collection/`, `ui/` para shadcn), uno por archivo, PascalCase, importados por su ruta (sin `index.ts`).
- Lógica de datos en `src/lib/`; las páginas no llaman a Prisma directamente. Los módulos con Prisma, sesión o MusicBrainz empiezan con `import "server-only"` (`prisma`, `auth`, `musicbrainz`, `releases`, `collection`); desde Client Components solo se importan sus tipos (`import type`). Lo compartido con el cliente va en módulos sin Prisma (`barcode`, `format`, `brand`). Excepción: `database-guard.ts`, que también usa `prisma.config.ts`.
- Server Components por defecto; `"use client"` solo con estado o eventos. Con `cacheComponents`, los datos por petición (sesión, BD) van en un componente dentro de `<Suspense>`, y los hooks de URL en cliente (`usePathname`) también.
- Touch targets mínimo 44px; respetar `env(safe-area-inset-*)`.
- Celular primero; el escritorio se ajusta solo con variantes `lg:` (≥1024 px), sin cambiar cómo se ve en el celular. En `lg` la navegación es `Sidebar` (barra lateral) en lugar de `BottomNav`; las secciones de ambas viven en `src/lib/navigation.ts`. `PageContainer wide` (hasta `max-w-7xl`) es para pantallas de cuadrícula como la colección; las de lectura o formulario usan el ancho normal (`max-w-3xl`).

## Autenticación
- Login con Google vía Better Auth sin base de datos (`src/lib/auth.ts`); solo entra `ALLOWED_EMAIL`. Cookies con prefijo `mis-discos` para no chocar con my-expenses en localhost.
- `src/proxy.ts` redirige a `/login` sin sesión (y responde 401 en `/api/*`), pero no basta: toda Server Action o Route Handler nuevo debe empezar con `await requireUser()` (o `getSessionUser()` en Route Handlers).
- `AUTH_DISABLED=true` en `.env` entra sin Google como un usuario ficticio, para probar sin OAuth. Solo funciona en desarrollo: `isDeployed()` lo apaga con `NODE_ENV=production` o en Vercel. Cualquier otro atajo de autenticación debe pasar por `getSessionUser()` y respetar esa misma condición.

## Cámara y PWA
- `getUserMedia` exige contexto seguro: funciona en `localhost`, pero en el celular hace falta HTTPS (deploy en Vercel o un túnel). Google OAuth no acepta IPs de la red local como redirect URI.
- Túnel para el celular: `ngrok http 3001`. `next.config.ts` permite `*.ngrok-free.app` / `*.ngrok-free.dev` en `allowedDevOrigins`; otro proveedor de túnel necesita su dominio ahí.
- El `<video>` del escáner necesita `playsInline` y `muted` para iOS.
- Manifest en `src/app/manifest.ts`, íconos generados en `src/app/icon.tsx` (`/icon/32`, `/icon/192`, `/icon/512`) y `apple-icon.tsx`. Aún no hay service worker (sin modo offline).
