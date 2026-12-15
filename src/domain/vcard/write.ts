import { brand } from "@/lib/brand";
import type { Address, ContactFields } from "../contact";
import { socialLink } from "../social";
import { escapeText } from "./tokenize";

export type VCardVersion = "3.0" | "4.0";

/** What one card is written from: the fields, the group names and the photo as base64. */
export interface VCardSource {
  id?: string;
  fields: Omit<ContactFields, "favorite" | "groupIds"> & { favorite?: unknown };
  groups?: string[];
  photo?: { base64: string; type: string };
}

const encoder = new TextEncoder();

/** Folds a line at 75 octets without splitting a UTF-8 character (RFC 6350 3.2). */
export function fold(line: string): string {
  const out: string[] = [];
  let current = "";
  let size = 0;
  for (const ch of line) {
    const len = encoder.encode(ch).length;
    const limit = out.length === 0 ? 75 : 74;
    if (size + len > limit) {
      out.push(current);
      current = "";
      size = 0;
    }
    current += ch;
    size += len;
  }
  out.push(current);
  return out.join("\r\n ");
}

const pad = (n: number, width = 2) => String(n).padStart(width, "0");

function typeParam(types: string[], version: VCardVersion): string {
  if (!types.length) return "";
  return version === "4.0" ? `;TYPE=${types.join(",")}` : `;TYPE=${types.join(",").toUpperCase()}`;
}

function adr(a: Address): string {
  return ["", "", a.street, a.city, a.region, a.postalCode, a.country].map(escapeText).join(";");
}

/** One contact as a vCard: 3.0 is read by every phone and Google; 4.0 for newer tools. */
export function writeVCard(source: VCardSource, version: VCardVersion = "3.0"): string {
  const f = source.fields;
  const lines: string[] = ["BEGIN:VCARD", `VERSION:${version}`];
  if (version === "4.0") lines.push("KIND:individual");
  const fn =
    [f.firstName, f.lastName].filter(Boolean).join(" ") ||
    f.nickname ||
    f.company ||
    f.emails[0]?.address ||
    f.phones[0]?.raw ||
    "";
  lines.push(`N:${escapeText(f.lastName)};${escapeText(f.firstName)};;;`);
  lines.push(`FN:${escapeText(fn)}`);
  if (f.nickname) lines.push(`NICKNAME:${escapeText(f.nickname)}`);
  if (f.company) lines.push(`ORG:${escapeText(f.company)}`);
  if (f.jobTitle) lines.push(`TITLE:${escapeText(f.jobTitle)}`);

  let item = 0;
  for (const p of f.phones) {
    const types = [p.type === "mobile" ? "cell" : p.type, "voice"];
    const value = p.e164 ?? p.raw;
    const prop =
      version === "4.0"
        ? `TEL;VALUE=${p.e164 ? "uri" : "text"}${typeParam(types, version)}:${p.e164 ? `tel:${p.e164}` : escapeText(p.raw)}`
        : `TEL${typeParam(types, version)}:${escapeText(value)}`;
    if (p.label) {
      item++;
      lines.push(`item${item}.${prop}`, `item${item}.X-ABLabel:${escapeText(p.label)}`);
    } else {
      lines.push(prop);
    }
  }
  for (const e of f.emails) {
    const types = version === "4.0" ? [e.type] : ["internet", e.type];
    lines.push(
      `EMAIL${typeParam(
        types.filter((t) => t !== "other"),
        version,
      )}:${e.address}`,
    );
  }
  for (const a of f.addresses) {
    lines.push(`ADR${typeParam(a.type === "other" ? [] : [a.type], version)}:${adr(a)}`);
  }
  if (f.website) lines.push(`URL:${escapeText(f.website)}`);
  for (const s of f.socials) {
    const link = socialLink(s);
    const service = link.service.toLowerCase();
    lines.push(
      version === "4.0"
        ? `URL;TYPE=${service ? `x-${service.replace(/[^a-z0-9-]/g, "")}` : "x-social"}:${escapeText(link.href ?? s)}`
        : `X-SOCIALPROFILE${service ? `;TYPE=${service.replace(/[^a-z0-9-]/g, "")}` : ""}:${escapeText(link.href ?? s)}`,
    );
  }
  const b = f.birthday;
  if (b) {
    lines.push(
      b.year
        ? `BDAY${version === "4.0" ? "" : ";VALUE=date"}:${pad(b.year, 4)}-${pad(b.month)}-${pad(b.day)}`
        : `BDAY:--${pad(b.month)}${version === "4.0" ? "" : "-"}${pad(b.day)}`,
    );
  }
  if (f.notes) lines.push(`NOTE:${escapeText(f.notes)}`);
  if (source.groups?.length) lines.push(`CATEGORIES:${source.groups.map(escapeText).join(",")}`);
  if (source.photo) {
    const kind = source.photo.type.replace(/^image\//, "");
    lines.push(
      version === "4.0"
        ? `PHOTO:data:${source.photo.type};base64,${source.photo.base64}`
        : `PHOTO;ENCODING=b;TYPE=${kind.toUpperCase()}:${source.photo.base64}`,
    );
  }
  for (const raws of Object.values(f.extra ?? {})) lines.push(...raws);
  if (source.id) lines.push(version === "4.0" ? `UID:urn:uuid:${source.id}` : `UID:${source.id}`);
  lines.push(`PRODID:-//DamReboot//${brand.name}//EN`, "END:VCARD");
  return lines.map(fold).join("\r\n") + "\r\n";
}

export function writeVCards(sources: VCardSource[], version: VCardVersion = "3.0"): string {
  return sources.map((s) => writeVCard(s, version)).join("");
}
