import type { ContactFields } from "./schema";

export type { Address, Birthday, ContactFields, ContactInput, Email, Phone } from "./schema";

/** The contact model (ADR 0002, ADR 0005). Pure data: no Dexie, no React. */

export const phoneTypes = ["mobile", "home", "work", "other"] as const;
export const emailTypes = ["home", "work", "other"] as const;
export const addressTypes = ["home", "work", "other"] as const;

/** A stored contact: the fields plus identity, timestamps, sync state and the derived index fields. */
export interface Contact extends Omit<ContactFields, "favorite"> {
  id: string;
  /** 1 or 0, because IndexedDB cannot index booleans. */
  favorite: 0 | 1;
  createdAt: number;
  updatedAt: number;
  /** A tombstone for sync (ADR 0004); deleted contacts are hidden everywhere. */
  deletedAt?: number;
  /** 1 while the sync service has not pushed the last change. */
  dirty: 0 | 1;
  /** Derived, for the indexes: every E.164 number, every e-mail lower-cased, `MM-DD` of the birthday. */
  phonesE164: string[];
  emailsLower: string[];
  birthdayKey?: string;
  /** Derived: the name the list sorts and groups by (A–Z index). */
  sortKey: string;
}

export function daysInMonth(month: number, year: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** The fields a contact can be called by. */
export interface NameFields {
  firstName?: string | undefined;
  lastName?: string | undefined;
  nickname?: string | undefined;
  company?: string | undefined;
  emails?: readonly { address: string }[] | undefined;
  phones?: readonly { raw: string }[] | undefined;
}

/** "First Last", falling back to the nickname, the company, then the first e-mail or phone. */
export function displayName(c: NameFields): string {
  const name = [c.firstName, c.lastName]
    .map((s) => s?.trim())
    .filter(Boolean)
    .join(" ");
  return (
    name ||
    c.nickname?.trim() ||
    c.company?.trim() ||
    c.emails?.[0]?.address ||
    c.phones?.[0]?.raw ||
    ""
  );
}

/** Initials for the avatar fallback: up to two letters. */
export function initials(c: NameFields): string {
  const first = c.firstName?.trim()[0] ?? "";
  const last = c.lastName?.trim()[0] ?? "";
  const pair = (first + last).trim();
  if (pair) return pair.toLocaleUpperCase();
  return (displayName(c)[0] ?? "?").toLocaleUpperCase();
}
