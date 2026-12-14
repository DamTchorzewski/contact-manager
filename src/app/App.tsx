import { useEffect } from "react";
import { Provider } from "react-redux";
import { RouterProvider } from "react-router";
import { loadSettings } from "@/db/settings";
import { purgeTrash } from "@/db/trash";
import { applyTheme } from "@/lib/theme";
import { store } from "@/store";
import { settingsLoaded } from "@/store/settingsSlice";
import i18n, { type Language } from "./i18n";
import { router } from "./router";

export function App() {
  useEffect(() => {
    void loadSettings().then((settings) => {
      // the language belongs to this browser (localStorage, read before the first paint), not to the data
      store.dispatch(settingsLoaded({ ...settings, language: i18n.language as Language }));
      applyTheme(settings.theme);
    });
    // contacts deleted more than 30 days ago leave the trash for good
    void purgeTrash();
  }, []);

  return (
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>
  );
}
