import "@/lib/zod";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import i18n from "@/app/i18n";
import "@/styles/main.css";
import { App } from "@/app/App";
import { loadSettings } from "@/db/settings";
import { primeContacts } from "@/features/contacts/useContacts";
import { primeGroups } from "@/features/groups/useGroups";
import { applyTheme } from "@/lib/theme";
import { store } from "@/store";
import { settingsLoaded } from "@/store/settingsSlice";
import type { Language } from "@/app/i18n";

const root = document.getElementById("root");
if (!root) throw new Error("#root is missing from index.html");

/**
 * The settings, contacts and groups are read before the first render, so the first screen paints once, complete,
 * with the user's region and name order (performance.md: LCP, no layout shift). A database that does not answer
 * within a second (blocked by another tab, private mode) does not hold the app back: the pages load it themselves.
 */
async function prime(): Promise<void> {
  const settings = await loadSettings();
  // the language belongs to this browser (localStorage, read before the first paint), not to the data
  store.dispatch(settingsLoaded({ ...settings, language: i18n.language as Language }));
  applyTheme(settings.theme);
  await Promise.all([primeContacts(), primeGroups(i18n.language)]);
}

void Promise.race([prime().catch(() => undefined), new Promise((r) => setTimeout(r, 1000))]).then(
  () => {
    createRoot(root).render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  },
);
