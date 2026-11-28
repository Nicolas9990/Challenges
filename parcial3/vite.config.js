import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),

    VitePWA({
      registerType: "autoUpdate",

      manifest: {
        name: "Campus Cuida",
        short_name: "Campus Cuida",
        description: "Reportes de atención en el campus",
        theme_color: "#246b4a",
        background_color: "#fbfcfa",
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
