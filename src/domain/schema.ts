import { z } from "@/lib/zod";
import { addressTypes, daysInMonth, displayName, emailTypes, phoneTypes } from "./contact";
import { interactionKinds } from "./interaction";

/**
 * The Zod schemas of the data model, apart from the plain helpers in contact.ts and interaction.ts: only the screens
 * that write or import data load Zod, so the first screen does not (performance.md, entry budget).
 */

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
