import { expect, test } from "@playwright/test";
import { trackErrors } from "./helpers";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

test("a birthday today shows in the widget and the list, and exports to a calendar", async ({
  page,
  context,
}) => {
  const errors = trackErrors(page);
  // headless Chromium reports notifications as blocked, so the browser API is stubbed as "allowed"
  await context.addInitScript(() => {
    const FakeNotification = Object.assign(function Notification() {}, {
      permission: "granted",
      requestPermission: () => Promise.resolve("granted"),
    });
    Object.defineProperty(window, "Notification", { value: FakeNotification });
    const shown: string[] = [];
    Object.assign(window, { shownNotifications: shown });
    ServiceWorkerRegistration.prototype.showNotification = (title: string) => {
      shown.push(title);
      return Promise.resolve();
    };
  });
  const now = new Date();
  await page.goto("/contacts/new");
  await page.getByLabel("First name").fill("Bea");
  await page.getByLabel("Day", { exact: true }).fill(String(now.getDate()));
  await page.getByLabel("Month").selectOption({ label: MONTHS[now.getMonth()] ?? "" });
  await page.getByLabel("Year (optional)").fill(String(now.getFullYear() - 30));
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Bea" })).toBeVisible();

  await page.goto("/contacts");
  const widget = page.getByRole("main").getByRole("region", { name: "Birthdays coming up" });
  await expect(widget).toContainText("Today:");
  await expect(widget).toContainText("Bea (turns 30)");

  await page.getByRole("link", { name: "All birthdays" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Today" })).toBeVisible();

  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Add to my calendar (.ics)" }).click(),
  ]);
  expect(file.suggestedFilename()).toBe("birthdays.ics");

  const notify = page.getByLabel("Notify me about birthdays");
  await notify.check();
  await expect(notify).toBeChecked();
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as unknown as { shownNotifications: string[] }).shownNotifications,
      ),
    )
    .toEqual(["Bea has a birthday today"]);
  await page.reload();
  await expect(page.getByLabel("Notify me about birthdays")).toBeChecked();
  errors.check();
});
