import { useEffect } from "react";
import { Provider } from "react-redux";
import { RouterProvider } from "react-router";
import { loadSettings } from "@/db/settings";
import { purgeTrash } from "@/db/trash";
import { SYNC_FLAG, syncConfigured } from "@/features/sync/config";
import { applyTheme } from "@/lib/theme";
import { store } from "@/store";
import { settingsLoaded } from "@/store/settingsSlice";
import i18n, { type Language } from "./i18n";
import { router } from "./router";

export function App() {
  useEffect(() => {
    // main.tsx reads the settings before the first render; this is the fallback when the database was slow
    if (!store.getState().settings.loaded)
      void loadSettings().then((settings) => {
        // the language belongs to this browser (localStorage, read before the first paint), not to the data
        store.dispatch(settingsLoaded({ ...settings, language: i18n.language as Language }));
        applyTheme(settings.theme);
      });
    // contacts deleted more than 30 days ago leave the trash for good
    void purgeTrash();
    // the Firebase chunk loads only for a user who turned sync on here, or who opens an e-mail sign-in link
    if (
      syncConfigured() &&
      (localStorage.getItem(SYNC_FLAG) === "1" || location.search.includes("oobCode="))
    ) {
      void import("@/features/sync/service").then((s) => s.startSync());
    }
    // birthday and keep-in-touch notifications are checked when the app opens and whenever it comes back to the front
    const remind = () => {
      if (document.visibilityState !== "visible") return;
      void import("@/features/birthdays/reminders").then((m) => m.checkBirthdayReminders());
      void import("@/features/relationships/reminders").then((m) => m.checkKeepInTouchReminders());
    };
    remind();
    document.addEventListener("visibilitychange", remind);
    return () => {
      document.removeEventListener("visibilitychange", remind);
    };
  }, []);

  return (
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>
  );
}
