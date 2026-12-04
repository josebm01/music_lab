// Códigos de barras de discos (EAN-13, UPC-A, EAN-8). Sin Prisma: lo usan el escáner y el servidor.

/** Deja solo los dígitos; `null` si no tiene la longitud de un EAN-8, UPC-A o EAN-13. */
export function normalizeBarcode(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  return /^(\d{8}|\d{12,13})$/.test(digits) ? digits : null;
}

/**
 * Formas en que MusicBrainz puede tener guardado el mismo código. Un UPC-A (12 dígitos) es un EAN-13 con un 0
 * delante, y según el lector y quien capturó el disco puede aparecer de cualquiera de las dos maneras.
 */
export function barcodeVariants(code: string): string[] {
  if (code.length === 13 && code.startsWith("0")) return [code, code.slice(1)];
  if (code.length === 12) return [code, `0${code}`];
  return [code];
}
