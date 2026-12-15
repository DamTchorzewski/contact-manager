import {
  type Address,
  type Contact,
  type ContactFields,
  type Email,
  type Phone,
} from "@/domain/contact";
import { contactInputSchema } from "@/domain/schema";

/** The editor's form state: everything as strings, rows may be empty until saved. */
export interface Draft {
  firstName: string;
  lastName: string;
  nickname: string;
  company: string;
  jobTitle: string;
  phones: { raw: string; type: Phone["type"]; label: string }[];
  emails: { address: string; type: Email["type"] }[];
  addresses: Address[];
  website: string;
  socials: string[];
  notes: string;
  birthDay: string;
  birthMonth: string;
  birthYear: string;
  favorite: boolean;
  groupIds: string[];
  avatarId?: string | undefined;
  extra?: Record<string, string[]> | undefined;
  /** Keep-in-touch period in days, "" for none. */
  cadenceDays: string;
  /** `YYYY-MM-DD` or "". */
  metOn: string;
  introducedById: string;
}

export function emptyDraft(): Draft {
  return {
    firstName: "",
    lastName: "",
    nickname: "",
    company: "",
    jobTitle: "",
    phones: [{ raw: "", type: "mobile", label: "" }],
    emails: [{ address: "", type: "home" }],
    addresses: [],
    website: "",
    socials: [],
    notes: "",
    birthDay: "",
    birthMonth: "",
    birthYear: "",
    favorite: false,
    groupIds: [],
    cadenceDays: "",
    metOn: "",
    introducedById: "",
  };
}

export function draftFromContact(c: Contact): Draft {
  return {
    firstName: c.firstName,
    lastName: c.lastName,
    nickname: c.nickname ?? "",
    company: c.company ?? "",
    jobTitle: c.jobTitle ?? "",
    phones: c.phones.map((p) => ({ raw: p.raw, type: p.type, label: p.label ?? "" })),
    emails: c.emails.map((e) => ({ ...e })),
    addresses: c.addresses.map((a) => ({ ...a })),
    website: c.website ?? "",
    socials: [...c.socials],
    notes: c.notes ?? "",
    birthDay: c.birthday ? String(c.birthday.day) : "",
    birthMonth: c.birthday ? String(c.birthday.month) : "",
    birthYear: c.birthday?.year ? String(c.birthday.year) : "",
    favorite: c.favorite === 1,
    groupIds: [...c.groupIds],
    avatarId: c.avatarId,
    extra: c.extra,
    cadenceDays: c.cadenceDays ? String(c.cadenceDays) : "",
    metOn: c.metOn ?? "",
    introducedById: c.introducedById ?? "",
  };
}

const optional = (s: string) => (s.trim() ? s.trim() : undefined);

export type DraftResult =
  { ok: true; fields: ContactFields } | { ok: false; errors: Partial<Record<string, string>> };

/** Drops empty rows, then validates with the contact schema; errors are keyed by field path (`phones.1.raw`). */
export function parseDraft(d: Draft): DraftResult {
  const hasBirthday = Boolean(d.birthDay || d.birthMonth || d.birthYear);
  const input = {
    firstName: d.firstName,
    lastName: d.lastName,
    nickname: optional(d.nickname),
    company: optional(d.company),
    jobTitle: optional(d.jobTitle),
    phones: d.phones
      .filter((p) => p.raw.trim())
      .map((p) => ({ raw: p.raw, type: p.type, label: optional(p.label) })),
    emails: d.emails
      .filter((e) => e.address.trim())
      .map((e) => ({ ...e, address: e.address.trim() })),
    addresses: d.addresses.filter((a) =>
      [a.street, a.city, a.postalCode, a.region, a.country].some((v) => v.trim()),
    ),
    website: optional(d.website),
    socials: d.socials.map((x) => x.trim()).filter(Boolean),
    notes: optional(d.notes),
    birthday: hasBirthday
      ? {
          day: Number(d.birthDay),
          month: Number(d.birthMonth),
          ...(d.birthYear ? { year: Number(d.birthYear) } : {}),
        }
      : undefined,
    favorite: d.favorite,
    groupIds: d.groupIds,
    avatarId: d.avatarId,
    extra: d.extra,
    cadenceDays: d.cadenceDays ? Number(d.cadenceDays) : undefined,
    metOn: optional(d.metOn),
    introducedById: optional(d.introducedById),
  };
  const result = contactInputSchema.safeParse(input);
  if (result.success) return { ok: true, fields: result.data };
  const errors: Partial<Record<string, string>> = {};
  for (const issue of result.error.issues) {
    const key = issue.path.join(".");
    if (key.startsWith("birthday")) errors.birthday ??= "editor.errorBirthday";
    else if (key.startsWith("emails"))
      errors[key.replace(/\.address$/, "")] ??= "editor.errorEmail";
    else if (key === "firstName") errors.firstName ??= "editor.errorName";
    else if (key === "metOn") errors.metOn ??= "editor.errorDate";
    else errors[key] ??= "editor.errorInvalid";
  }
  return { ok: false, errors };
}
