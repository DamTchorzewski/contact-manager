import { db, type ContactsDb } from "./db";

export type Theme = "system" | "light" | "dark";
export type RemindDays = 0 | 1 | 3 | 7;

export interface Settings {
  theme: Theme;
  language: "en" | "pl";
  /** Default region for phone numbers without a country code (ADR 0005). */
  region: string;
  /** Show "First Last" or "Last, First" and sort by that. */
  nameOrder: "firstLast" | "lastFirst";
  /** Show a system notification on a birthday (needs the browser's permission). */
  birthdayNotifications: boolean;
  /** Show a daily system notification about contacts due by their keep-in-touch cadence. */
  keepInTouchNotifications: boolean;
  /** Also remind this many days before (0 = only on the day). */
  remindDaysBefore: RemindDays;
}

export const defaultSettings: Settings = {
  theme: "system",
  language: "en",
  region: "PL",
  nameOrder: "firstLast",
  birthdayNotifications: false,
  keepInTouchNotifications: false,
  remindDaysBefore: 1,
};

const oneOf =
  <T>(...values: readonly T[]) =>
  (v: unknown): v is T =>
    values.includes(v as T);

/**
 * One check per key. Hand-written instead of a Zod schema: the settings are read before the first paint, and Zod
 * stays out of the entry chunk (performance.md).
 */
const valid: { [K in keyof Settings]: (v: unknown) => v is Settings[K] } = {
  theme: oneOf<Theme>("system", "light", "dark"),
  language: oneOf("en", "pl"),
  region: (v): v is string => typeof v === "string" && /^[A-Z]{2}$/.test(v),
  nameOrder: oneOf("firstLast", "lastFirst"),
  birthdayNotifications: (v): v is boolean => typeof v === "boolean",
  keepInTouchNotifications: (v): v is boolean => typeof v === "boolean",
  remindDaysBefore: oneOf<RemindDays>(0, 1, 3, 7),
};

/** Reads every setting; an unknown or broken value falls back to its default. */
export async function loadSettings(database: ContactsDb = db): Promise<Settings> {
  const rows = await database.settings.toArray();
  const raw = new Map(rows.map((r) => [r.key, r.value]));
  const settings = { ...defaultSettings };
  for (const key of Object.keys(valid) as (keyof Settings)[]) {
    const value = raw.get(key);
    if (valid[key](value)) Object.assign(settings, { [key]: value });
  }
  return settings;
}

export async function saveSetting<K extends keyof Settings>(
  key: K,
  value: Settings[K],
  database: ContactsDb = db,
): Promise<void> {
  await database.settings.put({ key, value });
}
