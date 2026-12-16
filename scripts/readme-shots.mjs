// Raw screenshots for the README boards: desktop at 1440x900 scale 2, phone at 390x844 scale 3, dark theme,
// sample contacts. Run: pnpm readme:shots (live site; SITE_URL=http://localhost:4173 for a local preview), then pnpm readme:showcase.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(path.join(process.cwd(), "package.json"));
const { chromium } = require("@playwright/test");
const URL = process.env.SITE_URL ?? "https://contact-manager.damreboot.pl";
const OUT = process.argv[2] ?? ".scratch/readme-shots";
fs.mkdirSync(OUT, { recursive: true });

const desk = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 };
const mob = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
};

const browser = await chromium.launch();
async function session(opts, prefix, shots) {
  const ctx = await browser.newContext({
    ...opts,
    colorScheme: "dark",
    reducedMotion: "reduce",
    locale: "en-GB",
  });
  // headless Chrome reports notifications as blocked; show the page as a new visitor sees it
  await ctx.addInitScript(() =>
    Object.defineProperty(Notification, "permission", { get: () => "default" }),
  );
  const page = await ctx.newPage();
  await page.goto(`${URL}/contacts`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Add sample contacts" }).first().click();
  await page.waitForTimeout(1200);
  for (const [name, go] of shots) {
    await go(page);
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${OUT}/${prefix}-${name}.png` });
    console.log("shot", `${prefix}-${name}`);
  }
  await ctx.close();
}
const route = (r) => (page) => page.goto(URL + r, { waitUntil: "networkidle" });
const contact = (page) =>
  page
    .goto(`${URL}/contacts`, { waitUntil: "networkidle" })
    .then(() => page.getByRole("link", { name: "Anna Kowalska" }).first().click());

await session(desk, "desk", [
  ["contact", contact],
  ["contacts", route("/contacts")],
  ["keep-in-touch", route("/keep-in-touch")],
  ["interactions", route("/interactions")],
  ["birthdays", route("/birthdays")],
  ["duplicates", route("/duplicates")],
]);
await session(mob, "mob", [
  ["contacts", route("/contacts")],
  ["contact", contact],
  ["keep-in-touch", route("/keep-in-touch")],
]);
await browser.close();
