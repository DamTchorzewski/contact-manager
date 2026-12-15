import { z } from "@/lib/zod";
import { type Address, type ContactFields, type Email, type Phone } from "../contact";
import { contactInputSchema } from "../schema";
import { socialLink } from "../social";
import { splitEscaped, tokenize, unescapeText, type VProperty } from "./tokenize";

/** A contact read from a file: its fields, the names of its groups and its photo, still as bytes. */
export interface ImportedContact {
  fields: ContactFields;
  groups: string[];
  photo?: { bytes: Uint8Array; type: string };
}

export interface ReadResult {
  contacts: ImportedContact[];
  /** Cards that had nothing to call the contact by. */
  skipped: number;
}

/** Properties written again from the fields on export, so they are not kept as extra. */
const handled = new Set([
  "N",
  "FN",
  "NICKNAME",
  "ORG",
  "TITLE",
  "TEL",
  "EMAIL",
  "ADR",
  "URL",
  "BDAY",
  "NOTE",
  "PHOTO",
  "CATEGORIES",
  "X-SOCIALPROFILE",
  "X-ABLABEL",
  "PRODID",
  "REV",
  "UID",
  "LABEL",
  "KIND",
]);

const text = (p: VProperty) => unescapeText(p.value).trim();
const parts = (p: VProperty) => splitEscaped(p.value, ";").map((v) => unescapeText(v).trim());

/** Apple writes its own labels as `_$!<Mobile>!$_`. */
function cleanLabel(label: string | undefined): string | undefined {
  const m = label?.match(/^_\$!<(.+)>!\$_$/);
  const out = (m ? m[1] : label)?.trim();
  return out || undefined;
}

function phoneType(types: string[], label: string | undefined): Phone["type"] {
  const all = [...types, label?.toLowerCase() ?? ""];
  if (all.some((t) => ["cell", "mobile", "iphone"].includes(t))) return "mobile";
  if (all.includes("work")) return "work";
  if (all.includes("home")) return "home";
  return types.length || label ? "other" : "mobile";
}

function emailOrAddressType(types: string[], label: string | undefined): Email["type"] {
  const all = [...types, label?.toLowerCase() ?? ""];
  if (all.includes("work")) return "work";
  if (all.includes("home")) return "home";
  return types.filter((t) => !["internet", "pref", "x400"].includes(t)).length || label
    ? "other"
    : "home";
}

/** `1990-03-14`, `19900314`, `--0314`, `--03-14`, `1990-03-14T00:00:00Z`; Apple's 1604 means "no year". */
export function parseBirthday(value: string): ContactFields["birthday"] {
  const v = value.trim();
  const full = v.match(/^(\d{4})-?(\d{2})-?(\d{2})/);
  const noYear = v.match(/^--(\d{2})-?(\d{2})/);
  const [y, m, d] = full
    ? [Number(full[1]), Number(full[2]), Number(full[3])]
    : noYear
      ? [undefined, Number(noYear[1]), Number(noYear[2])]
      : [undefined, NaN, NaN];
  const year = y !== undefined && y >= 1900 && y <= 2100 ? y : undefined;
  const parsed = contactInputSchema.shape.birthday.safeParse({
    month: m,
    day: d,
    ...(year ? { year } : {}),
  });
  return parsed.success ? parsed.data : undefined;
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64.replace(/\s/g, ""));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function readPhoto(p: VProperty): ImportedContact["photo"] {
  try {
    const data = p.value.trim().match(/^data:([\w/+.-]+);base64,(.*)$/i);
    if (data?.[1] && data[2]) return { type: data[1], bytes: base64ToBytes(data[2]) };
    const enc = p.params.ENCODING?.[0]?.toUpperCase();
    if (enc === "B" || enc === "BASE64") {
      const kind = (p.params.TYPE?.[0] ?? "jpeg").replace(/^image\//, "");
      return { type: `image/${kind}`, bytes: base64ToBytes(p.value) };
    }
  } catch {
    // a broken photo is dropped, the contact is still imported
  }
  return undefined;
}

const email = z.email();

function readCard(props: VProperty[]): ImportedContact | null {
  const labels = new Map<string, string>();
  for (const p of props) {
    if (p.name === "X-ABLABEL" && p.group) labels.set(p.group, text(p));
  }
  const labelOf = (p: VProperty) => cleanLabel(p.group ? labels.get(p.group) : undefined);

  let firstName = "";
  let lastName = "";
  let fullName = "";
  const phones: Phone[] = [];
  const emails: Email[] = [];
  const addresses: Address[] = [];
  const socials: string[] = [];
  const groups: string[] = [];
  const notes: string[] = [];
  const extra: Record<string, string[]> = {};
  let website: string | undefined;
  let photo: ImportedContact["photo"];
  const fields: Partial<ContactFields> = {};

  for (const p of props) {
    const types = p.params.TYPE ?? [];
    switch (p.name) {
      case "N": {
        const [last = "", first = "", middle = ""] = parts(p);
        lastName = last;
        firstName = [first, middle].filter(Boolean).join(" ");
        break;
      }
      case "FN":
        fullName = text(p);
        break;
      case "NICKNAME":
        fields.nickname = text(p).split(",")[0]?.trim() || undefined;
        break;
      case "ORG":
        fields.company = parts(p).filter(Boolean).join(", ") || undefined;
        break;
      case "TITLE":
        fields.jobTitle = text(p) || undefined;
        break;
      case "TEL": {
        const raw = text(p).replace(/^tel:/i, "");
        const label = labelOf(p);
        if (raw)
          phones.push({
            raw,
            type: phoneType(types, label),
            ...(label && !/^(mobile|home|work|other|cell|iphone)$/i.test(label) ? { label } : {}),
          });
        break;
      }
      case "EMAIL": {
        const address = text(p).replace(/^mailto:/i, "");
        if (email.safeParse(address).success)
          emails.push({ address, type: emailOrAddressType(types, labelOf(p)) });
        break;
      }
      case "ADR": {
        const [, ext = "", street = "", city = "", region = "", postalCode = "", country = ""] =
          parts(p);
        const a = {
          street: [street, ext].filter(Boolean).join(", "),
          city,
          region,
          postalCode,
          country,
          type: emailOrAddressType(types, labelOf(p)),
        };
        if ([a.street, a.city, a.region, a.postalCode, a.country].some(Boolean)) addresses.push(a);
        break;
      }
      case "URL":
      case "X-SOCIALPROFILE": {
        const url = text(p);
        if (!url) break;
        const known = socialLink(url).service;
        const isSocial = p.name === "X-SOCIALPROFILE" || (known !== "" && !known.includes("."));
        if (isSocial) socials.push(url);
        else if (website) socials.push(url);
        else website = url;
        break;
      }
      case "BDAY":
        fields.birthday = parseBirthday(p.value);
        break;
      case "NOTE":
        if (text(p)) notes.push(text(p));
        break;
      case "PHOTO":
        photo = readPhoto(p);
        break;
      case "CATEGORIES":
        groups.push(
          ...splitEscaped(p.value, ",")
            .map((g) => unescapeText(g).trim())
            .filter((g) => g && g.toLowerCase() !== "mycontacts" && g !== "starred"),
        );
        break;
      default:
        if (!handled.has(p.name)) (extra[p.name] ??= []).push(p.raw);
    }
  }

  if (!firstName && !lastName && fullName) firstName = fullName;
  const input = {
    ...fields,
    firstName,
    lastName,
    phones: phones.slice(0, 20),
    emails: emails.slice(0, 20),
    addresses: addresses.slice(0, 10),
    socials: socials.slice(0, 20),
    website,
    notes: notes.join("\n\n") || undefined,
    ...(Object.keys(extra).length ? { extra } : {}),
  };
  const parsed = contactInputSchema.safeParse(input);
  if (!parsed.success) return null;
  return { fields: parsed.data, groups: [...new Set(groups)], ...(photo ? { photo } : {}) };
}

/** Reads every card of a vCard 2.1, 3.0 or 4.0 file. */
export function readVCards(text: string): ReadResult {
  const contacts: ImportedContact[] = [];
  let skipped = 0;
  for (const card of tokenize(text)) {
    const c = readCard(card.props);
    if (c) contacts.push(c);
    else skipped++;
  }
  return { contacts, skipped };
}
