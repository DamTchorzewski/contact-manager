import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { blockExternalRequests, trackErrors } from "./helpers";

const fixture = (name: string) => readFileSync(`src/domain/vcard/fixtures/${name}`);

test("imports a vCard from Android 2.1 and an iPhone, then shows a QR code", async ({
  page,
  baseURL,
}) => {
  const errors = trackErrors(page);
  const network = blockExternalRequests(page, baseURL ?? "");
  await page.goto("/exchange");
  const input = page.getByLabel("Choose a .vcf, .csv or .json file");

  await input.setInputFiles({
    name: "android.vcf",
    mimeType: "text/vcard",
    buffer: fixture("android-21.vcf"),
  });
  await page.getByRole("button", { name: /^Import \d+ contact/ }).click();
  await expect(page.getByText(/contacts? imported\./)).toBeVisible();

  await input.setInputFiles({
    name: "ios.vcf",
    mimeType: "text/vcard",
    buffer: fixture("ios.vcf"),
  });
  await page.getByRole("button", { name: /^Import \d+ contact/ }).click();

  await page.goto("/contacts");
  await expect(page.getByRole("link", { name: "Łukasz Ziółkowski" })).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "Małgorzata Wiśniewska" }).click();
  // the detail page shows the contact's QR code in its side card
  await expect(page.getByRole("img", { name: /QR code with the contact card/ })).toBeVisible();

  errors.check();
  network.check();
});

test("maps CSV columns and imports the rows", async ({ page }) => {
  await page.goto("/exchange");
  const csv =
    "Name,Mobile,Kolor\nAda Lovelace,600 100 200,blue\nAlan Turing,+44 7700 900456,green\n";
  await page
    .getByLabel("Choose a .vcf, .csv or .json file")
    .setInputFiles({ name: "people.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
  await expect(page.getByLabel("Read the column Name as")).toHaveValue("fullName");
  await page.getByLabel("Read the column Kolor as").selectOption("notes");
  await expect(page.getByText("2 contacts will be added.")).toBeVisible();
  await page.getByRole("button", { name: "Import 2 contacts" }).click();
  await page.goto("/contacts");
  await page.getByRole("link", { name: "Alan Turing" }).click();
  await expect(page.getByText("green")).toBeVisible();
});

test("a backup restores what was there", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByRole("button", { name: "Add sample contacts" }).click();
  await expect(page.getByText("13 contacts")).toBeVisible();

  await page.goto("/exchange");
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download a backup (.json)" }).click();
  const backup = await downloading;
  expect(backup.suggestedFilename()).toMatch(/^contact-manager-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const path = await backup.path();

  await page.goto("/exchange");
  await page.getByLabel("Choose a .vcf, .csv or .json file").setInputFiles(path);
  await expect(page.getByText(/replaces everything on this device/)).toBeVisible();
  await page.getByRole("button", { name: "Replace everything with this backup" }).click();
  await expect(page.getByText("Backup restored: 13 contacts.")).toBeVisible();
});

test("exports vCard and CSV files", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByRole("button", { name: "Add sample contacts" }).click();
  await expect(page.getByText("13 contacts")).toBeVisible();
  await page.goto("/exchange");
  for (const [button, pattern] of [
    ["vCard 3.0 (.vcf)", /\.vcf$/],
    ["CSV (Google layout)", /\.csv$/],
  ] as const) {
    const downloading = page.waitForEvent("download");
    await page.getByRole("button", { name: button }).click();
    const file = await downloading;
    expect(file.suggestedFilename()).toMatch(pattern);
    const text = readFileSync(await file.path(), "utf8");
    expect(text).toContain("Kowalska");
  }
});
