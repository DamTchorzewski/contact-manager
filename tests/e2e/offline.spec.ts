import { expect, test } from "@playwright/test";

test("after the first visit the app opens without a network", async ({ page, context }) => {
  await page.goto("/contacts");
  // the service worker precaches the shell on its first install; wait until it controls the page
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);

  await context.setOffline(true);
  await page.goto("/settings");
  await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
  await page.getByRole("link", { name: "Birthdays" }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Birthdays" })).toBeVisible();
  await context.setOffline(false);
});
