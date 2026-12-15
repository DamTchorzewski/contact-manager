import { z } from "zod";
import { isoDateSchema, type Contact } from "./contact";

/** The interaction log of a contact (timeline): what happened, when, and how. Pure data: no Dexie, no React. */

export const interactionKinds = ["meeting", "call", "message", "email", "intro", "other"] as const;
export type InteractionKind = (typeof interactionKinds)[number];

export const interactionInputSchema = z.object({
  contactId: z.string().min(1).max(64),
  /** The day it happened, `YYYY-MM-DD`. */
  on: isoDateSchema,
  kind: z.enum(interactionKinds),
  title: z.string().trim().max(120).default(""),
  note: z.string().trim().max(2000).default(""),
});

export type InteractionInput = z.input<typeof interactionInputSchema>;
export type InteractionFields = z.output<typeof interactionInputSchema>;

export interface Interaction extends InteractionFields {
  id: string;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
  dirty: 0 | 1;
}

/** Cadences the editor offers, in days. */
export const cadenceOptions = [7, 14, 30, 60, 90, 180, 365] as const;

const DAY_MS = 24 * 60 * 60 * 1000;

/** `YYYY-MM-DD` of a local day. */
export function isoDay(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const utc = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

/** Whole days from `a` to `b` (both `YYYY-MM-DD`). */
export function daysBetween(a: string, b: string): number {
  return Math.round((utc(b) - utc(a)) / DAY_MS);
}

export function addDays(iso: string, days: number): string {
  return new Date(utc(iso) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Newest first; on the same day, the later entry first. */
export function sortTimeline<T extends Pick<Interaction, "on" | "createdAt">>(
  items: readonly T[],
): T[] {
  return [...items].sort((a, b) => b.on.localeCompare(a.on) || b.createdAt - a.createdAt);
}

export type CadenceState = "ok" | "soon" | "overdue";

export interface CadenceStatus {
  cadenceDays: number;
  /** The day the last contact (or the first meeting, or adding the contact) counts from. */
  since: string;
  due: string;
  /** Negative when overdue. */
  daysLeft: number;
  /** 1 right after a contact, 0 on the due day; never below 0. */
  remaining: number;
  state: CadenceState;
}

/**
 * Where a contact stands against its keep-in-touch cadence. The clock starts at the last interaction, else the day
 * the user met them, else the day the contact was added. "soon" is the last quarter of the period (at least 3 days).
 */
export function cadenceStatus(
  contact: Pick<Contact, "cadenceDays" | "metOn" | "createdAt">,
  lastOn: string | undefined,
  today: string,
): CadenceStatus | null {
  const cadenceDays = contact.cadenceDays;
  if (!cadenceDays) return null;
  const since = lastOn ?? contact.metOn ?? isoDay(new Date(contact.createdAt));
  const due = addDays(since, cadenceDays);
  const daysLeft = daysBetween(today, due);
  const remaining = Math.max(0, Math.min(1, daysLeft / cadenceDays));
  const soonWindow = Math.max(3, Math.ceil(cadenceDays / 4));
  const state: CadenceState = daysLeft < 0 ? "overdue" : daysLeft <= soonWindow ? "soon" : "ok";
  return { cadenceDays, since, due, daysLeft, remaining, state };
}

/** The last interaction day per contact id. */
export function lastInteractionByContact(
  items: readonly Pick<Interaction, "contactId" | "on" | "deletedAt">[],
): Map<string, string> {
  const last = new Map<string, string>();
  for (const i of items) {
    if (i.deletedAt !== undefined) continue;
    const prev = last.get(i.contactId);
    if (!prev || i.on > prev) last.set(i.contactId, i.on);
  }
  return last;
}

export interface Insights {
  /** `YYYY-MM-DD`: the day they met, else the first interaction, else the day the contact was added. */
  firstMet: string;
  daysKnown: number;
  total: number;
  /** The average gap between interactions in days, when there are two or more. */
  averageGap: number | null;
  lastOn: string | null;
}

export function relationshipInsights(
  contact: Pick<Contact, "metOn" | "createdAt">,
  items: readonly Pick<Interaction, "on">[],
  today: string,
): Insights {
  const days = items.map((i) => i.on).sort();
  const first = days[0];
  const last = days.at(-1);
  const firstMet =
    [contact.metOn, first].filter((d): d is string => !!d).sort()[0] ??
    isoDay(new Date(contact.createdAt));
  const averageGap =
    first && last && days.length > 1
      ? Math.round(daysBetween(first, last) / (days.length - 1))
      : null;
  return {
    firstMet,
    daysKnown: Math.max(0, daysBetween(firstMet, today)),
    total: days.length,
    averageGap,
    lastOn: last ?? null,
  };
}

/** Contacts grouped by company (case and spacing ignored), biggest first, then by name. */
export function companiesOf<T extends Pick<Contact, "company">>(
  contacts: readonly T[],
): { name: string; contacts: T[] }[] {
  const map = new Map<string, { name: string; contacts: T[] }>();
  for (const c of contacts) {
    const name = c.company?.trim().replace(/\s+/g, " ");
    if (!name) continue;
    const key = name.toLocaleLowerCase();
    const entry = map.get(key) ?? { name, contacts: [] };
    entry.contacts.push(c);
    map.set(key, entry);
  }
  return [...map.values()].sort(
    (a, b) => b.contacts.length - a.contacts.length || a.name.localeCompare(b.name),
  );
}
