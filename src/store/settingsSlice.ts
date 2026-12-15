import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { Settings } from "@/db/settings";

/**
 * A mirror of the settings stored in Dexie (ADR 0003): read synchronously by the UI, written back by the listener
 * in store/index.ts. `loaded` is false until the stored values arrive.
 */
export interface SettingsState extends Settings {
  loaded: boolean;
}

export const initialSettings: SettingsState = {
  theme: "system",
  language: "en",
  region: "PL",
  nameOrder: "firstLast",
  birthdayNotifications: false,
  keepInTouchNotifications: false,
  remindDaysBefore: 1,
  loaded: false,
};

export const settingsSlice = createSlice({
  name: "settings",
  initialState: initialSettings,
  reducers: {
    settingsLoaded(_state, action: PayloadAction<Settings>) {
      return { ...action.payload, loaded: true };
    },
    settingChanged(state, action: PayloadAction<Partial<Settings>>) {
      Object.assign(state, action.payload);
    },
  },
});

export const { settingsLoaded, settingChanged } = settingsSlice.actions;
