import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import path from "path";
import { readFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";
const icons = [180, 192, 512].map((size) => ({
  size,
  fileName: size === 180 ? "apple-touch-icon.png" : "nexora-" + size + ".png",
}));

export default defineConfig({
  plugins: [
    react(),
    {
      name: "nexora-icons",
      apply: "build",
      buildStart() {
        const source = readFileSync(
          path.resolve(__dirname, "public/nexora-icon.svg"),
        );
        for (const { size, fileName } of icons)
          this.emitFile({
            type: "asset",
            fileName,
            source: new Resvg(source, { fitTo: { mode: "width", value: size } })
              .render()
              .asPng(),
          });
      },
    },
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "NEXORA OS",
        short_name: "NEXORA",
        description: "Your life. Your goals. One intelligent system.",
        theme_color: "#090B10",
        background_color: "#090B10",
        display: "standalone",
        start_url: "/",
        scope: "/",
        shortcuts: [
          { name: "Polvonovvs Agent", url: "/assistant" },
          { name: "Bugungi reja", url: "/calendar" },
        ],
        icons: [
          ...icons.slice(1).map(({ fileName, size }) => ({
            src: "/" + fileName,
            sizes: size + "x" + size,
            type: "image/png",
          })),
          {
            src: "/nexora-icon.svg",
            sizes: "any",
            type: "image/svg+xml",
            purpose: "any maskable",
          },
        ],
      },
      workbox: {
        globPatterns: [
          "**/*.{js,css,html,png,svg,webmanifest}",
          "vision/mobilenet.json",
          "vision/weights.txt",
        ],
        // Never cache sensitive API endpoints, financial records, documents, or private conversations
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [],
        importScripts: ["/push.js"],
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("/node_modules/zod/")) return "validation";
          if (id.includes("/node_modules/luxon/")) return "time";
        },
      },
    },
  },
  resolve: {
    dedupe: ["zod"],
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@shared": path.resolve(__dirname, "../../packages/shared"),
    },
  },
  server: {
    port: 5173,
    fs: {
      allow: [__dirname, path.resolve(__dirname, "../../packages/shared")],
    },

    proxy: {
      "/api": {
        target: "http://127.0.0.1:3000",
        changeOrigin: true,
      },
    },
  },
});
