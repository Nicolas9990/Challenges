import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),

    VitePWA({
      registerType: "autoUpdate",

      manifest: {
        name: "Ruteo · Recorridos inteligentes",
        short_name: "Ruteo",
        description: "Registra y explora tus recorridos con los sensores de tu dispositivo.",
        theme_color: "#f7f9fc",
        background_color: "#f7f9fc",
        display: "standalone",

        icons: [
          {
            src: "/icon192.png",
            sizes: "192x192",
            type: "image/png"
          },
          {
            src: "/icon512.png",
            sizes: "512x512",
            type: "image/png"
          }
        ]
      }
    })
  ]
});
