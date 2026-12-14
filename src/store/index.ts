import { configureStore, createListenerMiddleware } from "@reduxjs/toolkit";
import { renormalizePhones } from "@/db/contacts";
import { saveSetting, type Settings } from "@/db/settings";
import { settingChanged, settingsSlice } from "./settingsSlice";
import { syncSlice } from "./syncSlice";
import { uiSlice } from "./uiSlice";

/** Side effects of UI actions (persisting a setting) live here, so the reducers stay pure. */
const listener = createListenerMiddleware();

listener.startListening({
  actionCreator: settingChanged,
  effect: async (action) => {
    for (const [key, value] of Object.entries(action.payload) as [keyof Settings, never][]) {
      await saveSetting(key, value);
    }
    // numbers typed without a country code follow the new default region (ADR 0005)
    if (action.payload.region) await renormalizePhones(action.payload.region);
  },
});

export function makeStore() {
  return configureStore({
    reducer: { settings: settingsSlice.reducer, ui: uiSlice.reducer, sync: syncSlice.reducer },
    middleware: (getDefault) => getDefault().prepend(listener.middleware),
  });
}

export const store = makeStore();

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
