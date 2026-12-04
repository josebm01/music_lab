import { ICON_COLORS } from "@/lib/brand";

/**
 * Disco de vinil sobre fondo oscuro, dibujado con estilos en línea para que funcione también dentro de
 * `ImageResponse` (íconos de la app). `size` en px; el disco ocupa el 64 %, dentro de la zona segura de un ícono "maskable".
 */
export function DiscLogo({ size }: { size: number }) {
  const disc = size * 0.64;
  const label = disc * 0.38;
  const hole = Math.max(2, disc * 0.07);
  const center = { display: "flex", alignItems: "center", justifyContent: "center" } as const;

  return (
    <div style={{ ...center, width: size, height: size, background: ICON_COLORS.background }}>
      <div style={{ ...center, width: disc, height: disc, borderRadius: "50%", background: ICON_COLORS.disc }}>
        <div style={{ ...center, width: label, height: label, borderRadius: "50%", background: ICON_COLORS.label }}>
          <div style={{ width: hole, height: hole, borderRadius: "50%", background: ICON_COLORS.hole }} />
        </div>
      </div>
    </div>
  );
}
