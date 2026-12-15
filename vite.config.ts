import { readFileSync } from "node:fs";
import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";

interface FirebaseHeaders {
  hosting: { headers: { source: string; headers: { key: string; value: string }[] }[] };
}

/**
 * The security headers of the live demo (firebase.json, the one source), also sent by `vite preview`, so the
 * e2e tests run under the same CSP as production. `upgrade-insecure-requests` is dropped locally: the preview
 * is plain http.
 */
function productionHeaders(): Record<string, string> {
  const config = JSON.parse(readFileSync("firebase.json", "utf8")) as FirebaseHeaders;
  const all = config.hosting.headers.find((h) => h.source === "**")?.headers ?? [];
  return Object.fromEntries(
    all
      .filter((h) => h.key !== "Cache-Control")
      .map((h) => [h.key, h.value.replace(/;\s*upgrade-insecure-requests/, "")]),
  );
}

/**
 * Preloads the two Latin font files the first screen paints with (performance.md, fonts), so the text does not
 * wait for the stylesheet to ask for them. Runs on the built HTML, before the service worker is generated.
 */
function preloadFonts(): Plugin {
  return {
    name: "preload-fonts",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(_html, ctx) {
        const fonts = Object.keys(ctx.bundle ?? {}).filter((file) =>
          /\/(inter-tight|fraunces)-latin-wght-normal-[\w-]+\.woff2$/.test(file),
        );
        return fonts.map((file) => ({
          tag: "link",
          attrs: {
            rel: "preload",
            href: `/${file}`,
            as: "font",
            type: "font/woff2",
            crossorigin: "",
          },
          injectTo: "head",
        }));
      },
    },
  };
}

const { version } = JSON.parse(readFileSync("package.json", "utf8")) as { version: string };

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(version) },
  plugins: [
    react(),
    tailwindcss(),
    preloadFonts(),
    VitePWA({
      // The user decides when a new version takes over (UpdatePrompt), so a form is never reloaded mid-edit.
      registerType: "prompt",
      injectRegister: false,
      includeAssets: ["favicon.svg", "apple-touch-icon.png", "robots.txt"],
      manifest: {
        name: "Contact Manager",
        short_name: "Contacts",
        description: "Local-first contact manager that works offline.",
        lang: "en",
        start_url: "/",
        scope: "/",
        display: "standalone",
        background_color: "#f6f1e7",
        theme_color: "#f6f1e7",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "/icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,woff2,webmanifest}"],
        navigateFallback: "/index.html",
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  build: {
    target: "es2023",
    sourcemap: false,
    // the entry chunk is checked by scripts/postbuild.mjs (gzip budget) instead of this raw-size warning
    chunkSizeWarningLimit: 800,
  },
  preview: {
    headers: productionHeaders(),
  },
});
