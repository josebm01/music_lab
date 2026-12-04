// Detector de códigos de barras para el escáner (solo navegador).
// Chrome en Android trae `BarcodeDetector` nativo; Safari en iOS no, y ahí se usa el paquete `barcode-detector`
// (ZXing en WebAssembly), que se descarga solo cuando hace falta. Su .wasm viene de jsDelivr por defecto.

import type { BarcodeDetector as BarcodeDetectorPonyfill, BarcodeFormat } from "barcode-detector/ponyfill";

/** Formatos de los discos comerciales: EAN-13 (casi todos), UPC-A (Norteamérica) y EAN-8 (raro). */
const DISC_FORMATS: BarcodeFormat[] = ["ean_13", "upc_a", "ean_8"];

export type DiscBarcodeDetector = Pick<BarcodeDetectorPonyfill, "detect">;

type NativeDetectorClass = {
  new (options: { formats: string[] }): DiscBarcodeDetector;
  getSupportedFormats(): Promise<string[]>;
};

export async function createDiscBarcodeDetector(): Promise<DiscBarcodeDetector> {
  const Native = (globalThis as { BarcodeDetector?: NativeDetectorClass }).BarcodeDetector;
  if (Native) {
    const supported = await Native.getSupportedFormats();
    if (DISC_FORMATS.every((format) => supported.includes(format))) return new Native({ formats: DISC_FORMATS });
  }
  const { BarcodeDetector } = await import("barcode-detector/ponyfill");
  return new BarcodeDetector({ formats: DISC_FORMATS });
}
