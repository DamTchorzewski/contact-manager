// Runs after `vite build`: enforces the size budget of dist/ and writes a summary for GitHub Actions.
// Standard: reops/standards/performance.md (size budget)

import { appendFileSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";

/** The whole build: the app, the fonts, the icons and the service worker. */
const BUDGET_BYTES = 3 * 1000 * 1000;
/**
 * The JavaScript the first screen needs (entry chunk), gzipped as Firebase serves it. React, the router, Dexie,
 * Redux Toolkit, i18next and Zod are about 190 kB, the phone metadata of the list about 35 kB; every page but the
 * list is a lazy chunk.
 */
const ENTRY_BUDGET_BYTES = 260 * 1000;

const files = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else
      files.push({
        file: path.relative("dist", full).replaceAll("\\", "/"),
        size: statSync(full).size,
      });
  }
};
walk("dist");

/**
 * The on-device OCR (Tesseract core, worker, English and Polish models) is downloaded only when a card is scanned and
 * is not precached, so it has its own budget.
 */
const OCR_BUDGET_BYTES = 11 * 1000 * 1000;
const isOcr = (f) => f.file.startsWith("ocr/");
const ocrTotal = files.filter(isOcr).reduce((sum, f) => sum + f.size, 0);
const total = files.filter((f) => !isOcr(f)).reduce((sum, f) => sum + f.size, 0);
const entry = files.filter((f) => /^assets\/index-[\w-]+\.js$/.test(f.file));
const entrySize = entry.reduce(
  (sum, f) => sum + gzipSync(readFileSync(path.join("dist", f.file))).length,
  0,
);
const kb = (n) => `${(n / 1000).toFixed(1)} kB`;

console.log(`- Build: ${files.length} files, ${kb(total)} (budget ${kb(BUDGET_BYTES)})`);
console.log(`- OCR files (on demand): ${kb(ocrTotal)} (budget ${kb(OCR_BUDGET_BYTES)})`);
console.log(`- Entry JS (gzip): ${kb(entrySize)} (budget ${kb(ENTRY_BUDGET_BYTES)})`);
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    `### Build size\n\n| | Size | Budget |\n| --- | --- | --- |\n| dist/ | ${kb(total)} | ${kb(BUDGET_BYTES)} |\n| entry JS (gzip) | ${kb(entrySize)} | ${kb(ENTRY_BUDGET_BYTES)} |\n| OCR (on demand) | ${kb(ocrTotal)} | ${kb(OCR_BUDGET_BYTES)} |\n`,
  );
}
if (total > BUDGET_BYTES || entrySize > ENTRY_BUDGET_BYTES || ocrTotal > OCR_BUDGET_BYTES) {
  console.error("Size budget exceeded.");
  process.exit(1);
}
