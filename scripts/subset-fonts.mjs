// Cuts Latin Extended-A (Polish, Czech, Hungarian… letters, U+0100–017F) out of the Fontsource latin-ext files, so
// a Polish page loads a ~15 kB file per family instead of the ~90 kB latin-ext one (performance.md, fonts).
// Run after a Fontsource update and commit the result: `node scripts/subset-fonts.mjs`.
// Needs Python with fontTools and brotli: `python -m pip install fonttools brotli`.

import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const families = ["inter-tight", "fraunces"];
const out = "src/assets/fonts";
mkdirSync(out, { recursive: true });

for (const family of families) {
  const source = `node_modules/@fontsource-variable/${family}/files/${family}-latin-ext-wght-normal.woff2`;
  const target = `${out}/${family}-latin-ext-a-wght-normal.woff2`;
  execFileSync(
    process.env.PYTHON ?? "python",
    [
      "-m",
      "fontTools.subset",
      source,
      "--unicodes=U+0100-017F",
      "--flavor=woff2",
      "--layout-features=*",
      `--output-file=${target}`,
    ],
    { stdio: "inherit" },
  );
  console.log(`- ${target}`);
}
