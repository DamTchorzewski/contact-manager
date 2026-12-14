import { z } from "zod";
import { db, type ContactsDb } from "./db";

export const settingsSchema = z.object({
  theme: z.enum(["system", "light", "dark"]).default("system"),
  language: z.enum(["en", "pl"]).default("en"),
  /** Default region for phone numbers without a country code (ADR 0005). */
  region: z
    .string()
    .regex(/^[A-Z]{2}$/)
    .default("PL"),
  /** Show "First Last" or "Last, First" and sort by that. */
  nameOrder: z.enum(["firstLast", "lastFirst"]).default("firstLast"),
});

export type Settings = z.output<typeof settingsSchema>;

/** Reads every setting; an unknown or broken value falls back to its default. */
export async function loadSettings(database: ContactsDb = db): Promise<Settings> {
  const rows = await database.settings.toArray();
  const raw = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const parsed = settingsSchema.safeParse(raw);
  if (parsed.success) return parsed.data;
  // keep the valid keys, default the rest
  const fallback = settingsSchema.parse({});
  for (const key of Object.keys(fallback) as (keyof Settings)[]) {
    const one = settingsSchema.shape[key].safeParse(raw[key]);
    if (one.success) Object.assign(fallback, { [key]: one.data });
  }
  return fallback;
}

export async function saveSetting<K extends keyof Settings>(
  key: K,
  value: Settings[K],
  database: ContactsDb = db,
): Promise<void> {
  await database.settings.put({ key, value });
}
