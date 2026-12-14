import { expect, test } from "@playwright/test";
import { blockExternalRequests, trackErrors } from "./helpers";

test("without sync the app says so, sends nothing and shows when it is offline", async ({
  page,
  context,
  baseURL,
}) => {
  const errors = trackErrors(page);
  const network = blockExternalRequests(page, baseURL ?? "");
  await page.goto("/settings");
  // the test build has no Firebase config, so the sign-in is not offered
  await expect(page.getByText("Sync between devices is not set up on this copy")).toBeVisible();
  const indicator = page.getByRole("link", { name: "Only on this device" }).first();
  await expect(indicator).toBeVisible();

  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await expect(page.getByRole("link", { name: "Offline · saved here" }).first()).toBeVisible();
  await context.setOffline(false);
  await expect(indicator).toBeVisible();

  const scripts = await page.evaluate(() =>
    performance.getEntriesByType("resource").map((e) => e.name),
  );
  expect(scripts.some((n) => /firebase|googleapis/.test(n))).toBe(false);
  errors.check();
  network.check();
});
