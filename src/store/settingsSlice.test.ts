import { describe, expect, it } from "vitest";
import { initialSettings, settingChanged, settingsLoaded, settingsSlice } from "./settingsSlice";

const reduce = settingsSlice.reducer;

describe("settingsSlice", () => {
  it("marks the settings loaded", () => {
    const state = reduce(
      initialSettings,
      settingsLoaded({
        theme: "dark",
        language: "pl",
        region: "PL",
        nameOrder: "lastFirst",
        birthdayNotifications: false,
        keepInTouchNotifications: false,
        remindDaysBefore: 1,
      }),
    );
    expect(state).toMatchObject({ theme: "dark", language: "pl", loaded: true });
  });

  it("changes one setting and keeps the rest", () => {
    const state = reduce(initialSettings, settingChanged({ region: "DE" }));
    expect(state.region).toBe("DE");
    expect(state.theme).toBe("system");
  });
});
