import { expect, test } from "@playwright/test";
import { trackErrors } from "./helpers";

// a 4 × 4 red PNG
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAEElEQVR4nGM4Y6wERwzEcQDggxIR2+rIJAAAAABJRU5ErkJggg==",
  "base64",
);

test("search finds a contact by a typo and by digits", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByRole("button", { name: "Add sample contacts" }).click();
  const search = page.getByRole("searchbox", { name: "Search contacts" });

  await search.fill("kowalsak");
  await expect(page.getByRole("list", { name: "Search results" })).toContainText("Anna Kowalska");

  await search.fill("345 678");
  await expect(page.getByRole("list", { name: "Search results" })).toContainText("Anna Kowalska");

  await search.fill("");
  await expect(page.getByText("13 contacts")).toBeVisible();
});

test("groups tag contacts and filter the list", async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto("/contacts/new");
  await page.getByLabel("First name").fill("Gina");
  await page.getByLabel("New group").fill("Climbing");
  await page.getByRole("button", { name: "Add group" }).click();
  await expect(page.getByRole("main").getByRole("button", { name: "Climbing" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("list", { name: "Groups" })).toContainText("Climbing");

  await page.goto("/contacts/new");
  await page.getByLabel("First name").fill("Hugo");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Hugo" })).toBeVisible();

  await page.goto("/contacts");
  await page.getByRole("main").getByRole("button", { name: "Climbing" }).click();
  await expect(page.getByText("1 contact", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Hugo" })).toHaveCount(0);
  errors.check();
});

test("a deleted contact waits in the trash and comes back", async ({ page }) => {
  await page.goto("/contacts/new");
  await page.getByLabel("First name").fill("Trudy");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("Contact deleted.")).toBeVisible();

  await page.getByRole("link", { name: "Trash" }).click();
  await expect(page.getByText(/Removed for good on/)).toBeVisible();
  await page.getByRole("button", { name: "Restore Trudy" }).click();
  await expect(page.getByRole("heading", { name: "The trash is empty" })).toBeVisible();
});

test("a photo is cropped, saved and shown; links and the phone flag appear", async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto("/contacts/new");
  await page.getByLabel("First name").fill("Pia");
  await page.getByLabel("Add a photo", { exact: true }).setInputFiles({
    name: "pia.png",
    mimeType: "image/png",
    buffer: PNG,
  });
  const dialog = page.getByRole("dialog", { name: "Crop the photo" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("img", { name: "Photo crop preview" }).press("ArrowLeft");
  await dialog.getByRole("button", { name: "Use this photo" }).click();
  await expect(page.getByRole("img", { name: "Current photo" })).toBeVisible();

  const number = page.getByLabel("Number", { exact: true });
  await number.pressSequentially("+33612345678");
  await expect(number).toHaveValue("+33 6 12 34 56 78");
  await expect(page.getByRole("img", { name: "France" })).toBeVisible();

  await page.getByRole("button", { name: "Add a profile link" }).click();
  await page.getByLabel("Profile link").fill("github.com/pia");
  await page.getByRole("button", { name: "Add an address" }).click();
  await page.getByLabel("City").fill("Lyon");
  await page.getByRole("button", { name: "Save" }).click();

  await expect(page.getByRole("heading", { level: 1, name: "Pia" })).toBeVisible();
  await expect(page.locator("article img").first()).toHaveAttribute("src", /^blob:/);
  await expect(page.getByRole("link", { name: "pia" })).toHaveAttribute(
    "href",
    "https://github.com/pia",
  );
  await expect(page.getByRole("link", { name: "Open in OpenStreetMap" })).toHaveAttribute(
    "href",
    /openstreetmap\.org\/search\?query=Lyon/,
  );
  errors.check();
});
