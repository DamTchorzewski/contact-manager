import { expect, test, type Page } from "@playwright/test";
import { blockExternalRequests, trackErrors } from "./helpers";

async function addContact(page: Page, first: string, last: string, phone: string) {
  await page.goto("/contacts/new");
  await page.getByLabel("First name").fill(first);
  await page.getByLabel("Last name").fill(last);
  await page.getByLabel("Number", { exact: true }).fill(phone);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { level: 1, name: `${first} ${last}` })).toBeVisible();
}

test("create, edit, favourite, delete and undo a contact", async ({ page, baseURL }) => {
  const errors = trackErrors(page);
  const network = blockExternalRequests(page, baseURL ?? "");

  await addContact(page, "Ada", "Lovelace", "+48 600-100-200");
  // stored as E.164, shown in the national format of the default region (PL)
  await expect(page.getByRole("link", { name: "600 100 200", exact: true })).toHaveAttribute(
    "href",
    "tel:+48600100200",
  );

  await page.getByRole("link", { name: "Edit" }).click();
  await page.getByLabel("Company").fill("Analytical Engines");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Analytical Engines")).toBeVisible();

  await page.getByRole("button", { name: "Favourite" }).click();
  await expect(page.getByRole("button", { name: "Favourite" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/contacts$/);
  await expect(page.getByText("Contact deleted.")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("link", { name: "Ada Lovelace" }).first()).toBeVisible();

  errors.check();
  network.check();
});

test("the editor explains what is wrong and keeps what was typed", async ({ page }) => {
  await page.goto("/contacts/new");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("alert")).toHaveText("Some fields need a fix before saving.");
  await expect(page.getByLabel("First name")).toBeFocused();

  await page.getByLabel("First name").fill("Bob");
  await page.getByLabel("E-mail", { exact: true }).fill("not-an-email");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("This is not an e-mail address.")).toBeVisible();
  await expect(page.getByLabel("First name")).toHaveValue("Bob");
});

test("sample contacts fill an A–Z list with favourites first", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByRole("button", { name: "Add sample contacts" }).click();
  await expect(page.getByText("13 contacts")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Favourites" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Ł" })).toBeVisible();
  // the birthday widget may link her too; the A–Z list is the one with list items
  await page
    .getByRole("main")
    .getByRole("listitem")
    .getByRole("link", { name: "Claire Dubois" })
    .click();
  await expect(page.getByRole("link", { name: "+33 6 12 34 56 78", exact: true })).toBeVisible();
});

test("contacts can be added with the network off", async ({ page, context }) => {
  await page.goto("/contacts");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);
  await context.setOffline(true);
  await addContact(page, "Offline", "Olga", "512 000 111");
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Offline Olga" })).toBeVisible();
  await context.setOffline(false);
});
