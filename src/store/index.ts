import { configureStore, createListenerMiddleware } from "@reduxjs/toolkit";
import { saveSetting, type Settings } from "@/db/settings";
import { settingChanged, settingsSlice } from "./settingsSlice";

/** Side effects of UI actions (persisting a setting) live here, so the reducers stay pure. */
const listener = createListenerMiddleware();

listener.startListening({
  actionCreator: settingChanged,
  effect: async (action) => {
    for (const [key, value] of Object.entries(action.payload) as [keyof Settings, never][]) {
      await saveSetting(key, value);
    }
  },
});

export function makeStore() {
  return configureStore({
    reducer: { settings: settingsSlice.reducer },
    middleware: (getDefault) => getDefault().prepend(listener.middleware),
  });
}

export const store = makeStore();

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
