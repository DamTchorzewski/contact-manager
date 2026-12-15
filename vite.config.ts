import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { brand } from "./src/lib/brand";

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
 * Preloads the Latin font file the first screen paints with (performance.md, fonts), so the text does not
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
          /\/inter-tight-latin-wght-normal-[\w-]+\.woff2$/.test(file),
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

const require = createRequire(import.meta.url);
const tesseractDir = path.dirname(require.resolve("tesseract.js/package.json"));
const coreDir = path.dirname(
  require.resolve("tesseract.js-core/package.json", { paths: [tesseractDir] }),
);
const langFile = (lang: string) =>
  path.join(
    path.dirname(require.resolve(`@tesseract.js-data/${lang}/package.json`)),
    "4.0.0_best_int",
    `${lang}.traineddata.gz`,
  );

/**
 * The files of the on-device business-card OCR (Tesseract.js), served from /ocr/ so nothing comes from a CDN and no
 * image leaves the browser: path under /ocr/ → file on disk. One core build (SIMD + LSTM): every browser of the
 * support matrix has WebAssembly SIMD.
 */
const ocrAssets: Record<string, string> = {
  "worker.min.js": path.join(tesseractDir, "dist", "worker.min.js"),
  "tesseract-core-simd-lstm.wasm.js": path.join(coreDir, "tesseract-core-simd-lstm.wasm.js"),
  "lang/eng.traineddata.gz": langFile("eng"),
  "lang/pol.traineddata.gz": langFile("pol"),
};

/**
 * Serves the OCR files at /ocr/ in dev and writes them to dist/ocr/ in the build. They stay
 * out of the precache: they are downloaded the first time a card is scanned, then cached (runtime caching below).
 */
function ocrFiles(): Plugin {
  const types: Record<string, string> = { ".js": "text/javascript", ".gz": "application/gzip" };
  return {
    name: "ocr-files",
    configureServer(server) {
      server.middlewares.use("/ocr/", (req, res, next) => {
        const file = ocrAssets[(req.url ?? "").replace(/^\//, "")];
        if (!file) {
          next();
          return;
        }
        res.setHeader(
          "Content-Type",
          types[file.slice(file.lastIndexOf("."))] ?? "application/octet-stream",
        );
        res.end(readFileSync(file));
      });
    },
    generateBundle() {
      for (const [name, file] of Object.entries(ocrAssets))
        this.emitFile({ type: "asset", fileName: `ocr/${name}`, source: readFileSync(file) });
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
    ocrFiles(),
    VitePWA({
      // The user decides when a new version takes over (UpdatePrompt), so a form is never reloaded mid-edit.
      registerType: "prompt",
      injectRegister: false,
      includeAssets: ["favicon.svg", "apple-touch-icon.png", "robots.txt"],
      manifest: {
        name: brand.name,
        short_name: brand.shortName,
        description: "Local-first contact manager that works offline.",
        lang: "en",
        start_url: "/",
        scope: "/",
        display: "standalone",
        background_color: "#141017",
        theme_color: "#141017",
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
        globIgnores: ["ocr/**"],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith("/ocr/"),
            handler: "CacheFirst",
            options: { cacheName: "ocr", expiration: { maxEntries: 8 } },
          },
        ],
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
