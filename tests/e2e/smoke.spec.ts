import { expect, test } from "@playwright/test";
import { blockExternalRequests, ROUTES, trackErrors } from "./helpers";

for (const route of ROUTES) {
  test(`${route} renders one h1, no errors, no horizontal scroll`, async ({ page, baseURL }) => {
    const errors = trackErrors(page);
    const network = blockExternalRequests(page, baseURL ?? "");
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    errors.check();
    network.check();
  });
}

test("the skip link moves focus to the main content", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard flow");
  await page.goto("/contacts");
  // the app renders after it has read the database (main.tsx), so the first Tab waits for the page
  await expect(page.locator("h1")).toBeVisible();
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
});

test("the root address opens the contacts", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/contacts$/);
  await expect(page.getByRole("heading", { level: 1, name: "Contacts" })).toBeVisible();
});
