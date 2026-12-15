import { afterEach, describe, expect, it } from "vitest";
import { createDb } from "./db";
import { loadSettings, saveSetting } from "./settings";

const database = createDb("settings-test");
afterEach(async () => {
  await database.settings.clear();
});

describe("settings", () => {
  it("defaults everything on an empty database", async () => {
    expect(await loadSettings(database)).toEqual({
      theme: "system",
      language: "en",
      region: "PL",
      nameOrder: "firstLast",
      birthdayNotifications: false,
      keepInTouchNotifications: false,
      remindDaysBefore: 1,
    });
  });

  it("round-trips a saved value and ignores a broken one", async () => {
    await saveSetting("region", "DE", database);
    await database.settings.put({ key: "theme", value: "purple" });
    const settings = await loadSettings(database);
    expect(settings.region).toBe("DE");
    expect(settings.theme).toBe("system");
  });
});
