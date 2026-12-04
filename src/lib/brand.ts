// Nombre y colores fijos de la app: los usan el manifest, los íconos y el layout (no leen CSS).

export const APP_NAME = "Mis Discos";
export const APP_DESCRIPTION = "Escanea tus discos, guárdalos en tu colección y consulta sus canciones.";

/** Igual a `--color-canvas` en claro y oscuro. */
export const THEME_COLORS = { light: "#F3EFE9", dark: "#141112" } as const;

export const ICON_COLORS = { background: "#17161B", disc: "#2C2A33", label: "#E0622B", hole: "#17161B" } as const;
