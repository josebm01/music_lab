// Color de lomo a partir de la portada, calculado en el navegador con un <canvas>. Solo para Client Components.

export type Rgb = [number, number, number];

// Con versión: si cambia el cálculo, los colores guardados con el anterior se ignoran.
const CACHE_PREFIX = "mis-discos:spine-color:v2:";
const memoryCache = new Map<string, Rgb>();

/** Colores de la marca para lomos sin portada (o mientras se calcula), elegidos por release para que no cambien. */
const FALLBACK_COLORS: Rgb[] = [
  [90, 31, 44],
  [43, 39, 38],
  [168, 77, 38],
  [140, 127, 120],
  [31, 58, 95],
  [217, 209, 199],
];

function hash(value: string): number {
  let result = 0;
  for (const char of value) result = (result * 31 + char.charCodeAt(0)) | 0;
  return Math.abs(result);
}

export function fallbackColor(releaseId: string): Rgb {
  return FALLBACK_COLORS[hash(releaseId) % FALLBACK_COLORS.length];
}

/** Variante tipográfica fija por release (0, 1 o 2), para que los lomos no se vean todos iguales. */
export function spineVariant(releaseId: string): 0 | 1 | 2 {
  return (hash(releaseId) % 3) as 0 | 1 | 2;
}

export function readCachedColor(releaseId: string): Rgb | null {
  const cached = memoryCache.get(releaseId);
  if (cached) return cached;
  try {
    const stored = localStorage.getItem(CACHE_PREFIX + releaseId);
    if (!stored) return null;
    const color = stored.split(",").map(Number) as Rgb;
    if (color.length !== 3 || color.some(Number.isNaN)) return null;
    memoryCache.set(releaseId, color);
    return color;
  } catch {
    return null;
  }
}

function cacheColor(releaseId: string, color: Rgb): void {
  memoryCache.set(releaseId, color);
  try {
    localStorage.setItem(CACHE_PREFIX + releaseId, color.join(","));
  } catch {
    // Sin almacenamiento: se recalcula la próxima vez.
  }
}

/**
 * Color dominante de la portada: la reduce a 32×32, agrupa los píxeles en tonos parecidos y promedia el grupo que
 * más pesa. Los grupos con color pesan más que los grises, negros y blancos, para que un fondo neutro no le gane
 * al color que identifica el disco; si la portada es casi toda neutra, gana el neutro. La imagen debe venir con `crossOrigin="anonymous"` (el Cover Art Archive lo permite); si no, el
 * canvas queda bloqueado y devuelve `null`.
 */
export function extractCoverColor(releaseId: string, image: HTMLImageElement): Rgb | null {
  const size = 32;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;

  let pixels: Uint8ClampedArray;
  try {
    context.drawImage(image, 0, 0, size, size);
    pixels = context.getImageData(0, 0, size, size).data;
  } catch {
    return null;
  }

  const groups = new Map<number, { count: number; r: number; g: number; b: number }>();
  for (let index = 0; index < pixels.length; index += 4) {
    const [r, g, b] = [pixels[index], pixels[index + 1], pixels[index + 2]];
    const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    const group = groups.get(key) ?? { count: 0, r: 0, g: 0, b: 0 };
    group.count += 1;
    group.r += r;
    group.g += g;
    group.b += b;
    groups.set(key, group);
  }

  let best: { count: number; r: number; g: number; b: number } | undefined;
  let bestScore = 0;
  for (const group of groups.values()) {
    const score = group.count * (0.3 + 1.7 * saturation(group.r / group.count, group.g / group.count, group.b / group.count));
    if (score > bestScore) {
      best = group;
      bestScore = score;
    }
  }
  if (!best) return null;

  const color: Rgb = [best.r, best.g, best.b].map((total) => Math.round(total / best.count)) as Rgb;
  cacheColor(releaseId, color);
  return color;
}

/** Saturación (0–1) estilo HSV; los tonos muy oscuros cuentan como neutros aunque tengan algo de color. */
function saturation(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b);
  if (max < 48) return 0;
  return (max - Math.min(r, g, b)) / max;
}

/** Texto oscuro sobre fondos claros y blanco sobre oscuros (luminancia relativa WCAG). */
export function isLightColor([r, g, b]: Rgb): boolean {
  const linear = (channel: number) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
  // Punto donde el contraste con negro (#1d1a1a) y con blanco es parecido.
  return luminance > 0.18;
}
