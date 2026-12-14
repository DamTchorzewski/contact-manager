export type ThemeChoice = "system" | "light" | "dark";

/** localStorage key read before the first paint by public/theme-init.js. */
export const THEME_KEY = "cm.theme";

/** The theme to paint for a choice and the system preference. */
export function resolveTheme(choice: ThemeChoice, systemDark: boolean): "light" | "dark" {
  if (choice === "system") return systemDark ? "dark" : "light";
  return choice;
}

/** Applies the choice to <html> and remembers it for the next first paint. */
export function applyTheme(choice: ThemeChoice): void {
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme = resolveTheme(choice, systemDark);
  try {
    if (choice === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, choice);
  } catch {
    // storage blocked (private mode): the theme still applies for this visit
  }
}
