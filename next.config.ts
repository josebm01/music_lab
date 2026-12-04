import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Solo aplica a `next dev`: permite abrir el servidor local desde un túnel de ngrok (HTTPS para la cámara del celular).
  allowedDevOrigins: ["*.ngrok-free.app", "*.ngrok-free.dev"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
