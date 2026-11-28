import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),

    VitePWA({
      registerType: "autoUpdate",

      manifest: {
        name: "Gifario",
        short_name: "Gifario",
        description: "Busca y explora GIFs para compartir el momento perfecto.",
        theme_color: "#fbfaff",
        background_color: "#fbfaff",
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
