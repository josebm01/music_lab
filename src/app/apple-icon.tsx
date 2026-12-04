import { ImageResponse } from "next/og";
import { DiscLogo } from "@/components/shared/DiscLogo";

// Ícono al agregar la app a la pantalla de inicio del iPhone (iOS redondea las esquinas).
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(<DiscLogo size={180} />, size);
}
