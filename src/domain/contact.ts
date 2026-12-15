import { z } from "zod";

/** The contact model (ADR 0002, ADR 0005). Pure data: no Dexie, no React. */

export const phoneTypes = ["mobile", "home", "work", "other"] as const;
export const emailTypes = ["home", "work", "other"] as const;
export const addressTypes = ["home", "work", "other"] as const;

export const phoneSchema = z.object({
  /** As typed or imported; never lost, even when it cannot be parsed. */
  raw: z.string().trim().min(1).max(64),
  /** `+48600100200` when libphonenumber-js could parse `raw`. */
  e164: z
    .string()
    .regex(/^\+[1-9]\d{1,14}$/)
    .optional(),
  type: z.enum(phoneTypes),
  label: z.string().max(40).optional(),
});

export const emailSchema = z.object({
  address: z.email().max(254),
  type: z.enum(emailTypes),
});

export const addressSchema = z.object({
  street: z.string().max(200).default(""),
  city: z.string().max(100).default(""),
  postalCode: z.string().max(20).default(""),
  region: z.string().max(100).default(""),
  country: z.string().max(100).default(""),
  type: z.enum(addressTypes),
});

/** A calendar day as `YYYY-MM-DD`, without time and time zone. */
export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(
    (d) => {
      const t = Date.parse(`${d}T00:00:00Z`);
      return !Number.isNaN(t) && new Date(t).toISOString().startsWith(d);
    },
    { error: "invalid date" },
  );

export const birthdaySchema = z
  .object({
    year: z.number().int().min(1900).max(2100).optional(),
    month: z.number().int().min(1).max(12),
    day: z.number().int().min(1).max(31),
  })
  .refine((b) => b.day <= daysInMonth(b.month, b.year ?? 2000), { error: "invalid date" });

/** What the editor and the importers produce: the user's fields only. */
export const contactInputSchema = z
  .object({
    firstName: z.string().trim().max(100).default(""),
    lastName: z.string().trim().max(100).default(""),
    nickname: z.string().trim().max(100).optional(),
    company: z.string().trim().max(200).optional(),
    jobTitle: z.string().trim().max(200).optional(),
    phones: z.array(phoneSchema).max(20).default([]),
    emails: z.array(emailSchema).max(20).default([]),
    addresses: z.array(addressSchema).max(10).default([]),
    website: z.string().trim().max(500).optional(),
    /** Profile links (LinkedIn, GitHub, Instagram…); the service is read from the address. */
    socials: z.array(z.string().trim().min(1).max(500)).max(20).default([]),
    notes: z.string().max(10_000).optional(),
    birthday: birthdaySchema.optional(),
    groupIds: z.array(z.string()).max(50).default([]),
    favorite: z.boolean().default(false),
    avatarId: z.string().optional(),
    /** Keep in touch every this many days (none = no reminder). */
    cadenceDays: z.number().int().min(1).max(730).optional(),
    /** The contact who introduced this one. */
    introducedById: z.string().min(1).max(64).optional(),
    /** The day the user first met this person, `YYYY-MM-DD`. */
    metOn: isoDateSchema.optional(),
    /** vCard properties this app does not edit, kept so an import followed by an export loses nothing (ADR 0006). */
    extra: z.record(z.string(), z.array(z.string())).optional(),
  })
  .refine((c) => displayName(c).length > 0, { error: "name required", path: ["firstName"] });

export type Phone = z.infer<typeof phoneSchema>;
export type Email = z.infer<typeof emailSchema>;
export type Address = z.infer<typeof addressSchema>;
export type Birthday = z.infer<typeof birthdaySchema>;
export type ContactInput = z.input<typeof contactInputSchema>;
export type ContactFields = z.output<typeof contactInputSchema>;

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
