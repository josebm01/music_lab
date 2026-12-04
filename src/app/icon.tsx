import { ImageResponse } from "next/og";
import { DiscLogo } from "@/components/shared/DiscLogo";

// /icon/32 es el favicon; /icon/192 y /icon/512 los pide el manifest para instalar la app.
const SIZES = [32, 192, 512];

export function generateImageMetadata() {
  return SIZES.map((size) => ({ id: String(size), size: { width: size, height: size }, contentType: "image/png" }));
}

export default async function Icon({ id }: { id: Promise<string> }) {
  const size = Number(await id);
  return new ImageResponse(<DiscLogo size={size} />, { width: size, height: size });
}
