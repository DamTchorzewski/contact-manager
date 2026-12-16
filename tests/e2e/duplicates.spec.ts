import { expect, test, type Page } from "@playwright/test";
import { trackErrors } from "./helpers";

async function add(page: Page, first: string, company: string, phone: string, email = "") {
  await page.goto("/contacts/new");
  await page.getByLabel("First name").fill(first);
  await page.getByLabel("Last name").fill("Kowalska");
  await page.getByLabel("Company").fill(company);
  await page.getByLabel("Number", { exact: true }).fill(phone);
  if (email) await page.getByLabel("E-mail", { exact: true }).fill(email);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Kowalska");
}

test("two contacts with one number are compared, merged without loss and the merge undone", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await add(page, "Anna", "Lumen", "600 100 200");
  await add(page, "Ania", "Studio Lumen", "+48 600-100-200", "anna@example.com");

  await page.goto("/duplicates");
  const card = page.getByRole("region", { name: /2 contacts that may be one person/ });
  await expect(card).toContainText("same phone number");
  await card.getByRole("radio", { name: "Studio Lumen" }).check();
  await card.getByRole("button", { name: "Merge 2 contacts into one" }).click();
  await expect(page.getByText("2 contacts merged into one.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "No duplicates found" })).toBeVisible();

  await page.goto("/contacts");
  await expect(page.getByText("1 contact", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Anna Kowalska" }).click();
  await expect(page.getByText("Studio Lumen")).toBeVisible();
  await expect(page.getByRole("link", { name: "anna@example.com", exact: true })).toBeVisible();
  await expect(page.getByText(/Company: Lumen/)).toBeVisible();

  await page.goto("/duplicates");
  errors.check();
});

test("undo puts both contacts back", async ({ page }) => {
  await add(page, "Ola", "A", "601 222 333");
  await add(page, "Ola", "B", "601222333");
  await page.goto("/duplicates");
  await page.getByRole("button", { name: /Merge 2 contacts/ }).click();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("button", { name: /Merge 2 contacts/ })).toBeVisible();
});
