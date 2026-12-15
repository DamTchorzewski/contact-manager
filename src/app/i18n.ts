import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "@/locales/en.json";
import pl from "@/locales/pl.json";

export const LANG_KEY = "cm.lang";
export const languages = ["en", "pl"] as const;
export type Language = (typeof languages)[number];

/** The stored choice, else the browser's language when it is Polish, else English. */
export function detectLanguage(stored: string | null, browser: readonly string[]): Language {
  if (stored === "en" || stored === "pl") return stored;
  return browser.some((l) => l.toLowerCase().startsWith("pl")) ? "pl" : "en";
}

function storedLanguage(): string | null {
  try {
    return localStorage.getItem(LANG_KEY);
  } catch {
    return null;
  }
}

export function setLanguage(lang: Language): void {
  void i18n.changeLanguage(lang);
  document.documentElement.lang = lang;
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // storage blocked: the language still applies for this visit
  }
}

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, pl: { translation: pl } },
  lng: detectLanguage(storedLanguage(), navigator.languages),
  fallbackLng: "en",
  interpolation: { escapeValue: false },
  returnNull: false,
});

export default i18n;
