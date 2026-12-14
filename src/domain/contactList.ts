import type { Settings } from "@/db/settings";
import { displayName, type Contact, type ContactFields, type NameFields } from "./contact";
import { toE164 } from "./phone";

export type NameOrder = Settings["nameOrder"];

/** The derived fields stored next to the user's fields, for the indexes and the A–Z list (ADR 0002). */
export function deriveFields(
  fields: ContactFields,
  region: string,
): Pick<Contact, "phones" | "phonesE164" | "emailsLower" | "birthdayKey" | "sortKey"> {
  const phones = fields.phones.map((p) => {
    const e164 = p.e164 ?? toE164(p.raw, region);
    return e164 ? { ...p, e164 } : { ...p };
  });
  const b = fields.birthday;
  return {
    phones,
    phonesE164: [...new Set(phones.flatMap((p) => (p.e164 ? [p.e164] : [])))],
    emailsLower: [...new Set(fields.emails.map((e) => e.address.toLowerCase()))],
    ...(b ? { birthdayKey: `${pad(b.month)}-${pad(b.day)}` } : {}),
    sortKey: sortName(fields, "lastFirst").toLocaleLowerCase(),
  };
}

/** The name a list shows: "Ada Lovelace" or "Lovelace, Ada". */
export function listName(c: NameFields, order: NameOrder): string {
  const first = c.firstName?.trim() ?? "";
  const last = c.lastName?.trim() ?? "";
  if (order === "lastFirst" && first && last) return `${last}, ${first}`;
  return displayName(c);
}

/** The key a list sorts by: the last name first or the first name first, falling back to the display name. */
export function sortName(c: NameFields, order: NameOrder): string {
  const first = c.firstName?.trim() ?? "";
  const last = c.lastName?.trim() ?? "";
  if (order === "lastFirst" && last) return `${last} ${first}`.trim();
  if (order === "firstLast" && first) return `${first} ${last}`.trim();
  return displayName(c);
}

/** The A–Z index letter: the first letter without accents (Ą → A), keeping letters such as Ł; `#` for the rest. */
export function letterOf(name: string): string {
  const first = name.trim().normalize("NFD").replace(/\p{M}/gu, "")[0]?.toLocaleUpperCase() ?? "";
  return /\p{L}/u.test(first) ? first : "#";
}

export interface LetterSection<T> {
  letter: string;
  contacts: T[];
}

/** Sorts live contacts by the name order and groups them by letter; `#` goes last. */
export function sectionByLetter<T extends Contact>(
  contacts: readonly T[],
  order: NameOrder,
  locale: string,
): LetterSection<T>[] {
  const collator = new Intl.Collator(locale, { sensitivity: "base", numeric: true });
  const sorted = contacts
    .filter((c) => c.deletedAt === undefined)
    .map((c) => ({ c, key: sortName(c, order) }))
    .sort((a, b) => collator.compare(a.key, b.key));
  const sections = new Map<string, T[]>();
  for (const { c, key } of sorted) {
    const letter = letterOf(key);
    const list = sections.get(letter) ?? [];
    list.push(c);
    sections.set(letter, list);
  }
  return [...sections]
    .map(([letter, list]) => ({ letter, contacts: list }))
    .sort((a, b) =>
      a.letter === "#" ? 1 : b.letter === "#" ? -1 : collator.compare(a.letter, b.letter),
    );
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}
