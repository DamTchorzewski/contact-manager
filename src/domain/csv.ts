import Papa from "papaparse";
import { z } from "@/lib/zod";
import { type Address, type ContactFields, type Email, type Phone } from "./contact";
import { contactInputSchema } from "./schema";
import { formatPhone } from "./phone";
import { parseBirthday, type ImportedContact } from "./vcard/read";

/** What a CSV column can be read as. */
export const csvTargets = [
  "ignore",
  "firstName",
  "lastName",
  "fullName",
  "nickname",
  "company",
  "jobTitle",
  "phoneMobile",
  "phoneHome",
  "phoneWork",
  "phoneOther",
  "emailHome",
  "emailWork",
  "emailOther",
  "street",
  "city",
  "postalCode",
  "region",
  "country",
  "website",
  "social",
  "birthday",
  "notes",
  "groups",
] as const;
export type CsvTarget = (typeof csvTargets)[number];

export interface CsvTable {
  headers: string[];
  rows: string[][];
}

/** Reads a CSV file (any delimiter Papa can detect); the first row is the header. */
export function parseCsv(text: string): CsvTable {
  const result = Papa.parse<string[]>(text.replace(/^\uFEFF/, ""), { skipEmptyLines: "greedy" });
  const [headers = [], ...rows] = result.data;
  return { headers: headers.map((h) => h.trim()), rows };
}

/**
 * Guesses the target of a header from Google Contacts, Outlook and plain English or Polish names, so a usual export
 * needs no manual mapping.
 */
export function guessTarget(header: string): CsvTarget {
  const h = header.toLowerCase().replace(/\s+/g, " ").trim();
  const rules: [RegExp, CsvTarget][] = [
    [/ - label$|^e-mail \d+ - type$|^phone \d+ - type$/, "ignore"],
    [/^(first name|given name|imię|imie)$/, "firstName"],
    [/^(last name|family name|surname|nazwisko)$/, "lastName"],
    [/^(name|full name|display name|nazwa)$/, "fullName"],
    [/^(nickname|pseudonim)$/, "nickname"],
    [/^(organization name|organization 1 - name|company|firma)$/, "company"],
    [/^(organization title|organization 1 - title|job title|title|stanowisko)$/, "jobTitle"],
    [/^(mobile phone|cell phone|mobile|telefon komórkowy|komórka)$/, "phoneMobile"],
    [/^(home phone|telefon domowy)$/, "phoneHome"],
    [/^(business phone|work phone|telefon służbowy)$/, "phoneWork"],
    [/^(phone \d+ - value|phone|telefon|other phone|primary phone)$/, "phoneMobile"],
    [/^(e-mail address|email address|e-mail \d+ - value|email|e-mail)$/, "emailHome"],
    [/^(e-mail 2 address|e-mail 3 address)$/, "emailOther"],
    [/^(home street|business street|street|address 1 - street|ulica|adres)$/, "street"],
    [/^(home city|business city|city|address 1 - city|miasto)$/, "city"],
    [
      /^(home postal code|business postal code|postal code|zip|address 1 - postal code|kod pocztowy)$/,
      "postalCode",
    ],
    [/^(home state|business state|region|state|address 1 - region|województwo)$/, "region"],
    [
      /^(home country\/region|business country\/region|country|address 1 - country|kraj)$/,
      "country",
    ],
    [/^(web page|website|website 1 - value|url|strona)$/, "website"],
    [/^(birthday|urodziny|data urodzenia)$/, "birthday"],
    [/^(notes|note|notatki|notatka)$/, "notes"],
    [/^(labels|group membership|categories|groups|grupy)$/, "groups"],
  ];
  return rules.find(([re]) => re.test(h))?.[1] ?? "ignore";
}

/** For Google's paired columns (`Phone 1 - Label` next to `Phone 1 - Value`): the label column of a value column. */
function labelColumn(headers: string[], index: number): number {
  const m = headers[index]?.match(/^(.*) - value$/i);
  if (!m) return -1;
  return headers.findIndex((h) => h.toLowerCase() === `${m[1]} - label`.toLowerCase());
}

const email = z.email();

function phoneTypeOf(target: CsvTarget, label: string): Phone["type"] {
  const l = label.toLowerCase();
  if (/mobile|cell|komór/.test(l)) return "mobile";
  if (/work|służb|praca/.test(l)) return "work";
  if (/home|dom/.test(l)) return "home";
  if (l) return "other";
  return target === "phoneHome"
    ? "home"
    : target === "phoneWork"
      ? "work"
      : target === "phoneOther"
        ? "other"
        : "mobile";
}

/** Turns the rows into contacts with the chosen mapping; rows with nothing to call the contact by are skipped. */
export function mapCsv(
  table: CsvTable,
  mapping: CsvTarget[],
): { contacts: ImportedContact[]; skipped: number } {
  const contacts: ImportedContact[] = [];
  let skipped = 0;
  for (const row of table.rows) {
    const f: Record<string, string> = {};
    const phones: Phone[] = [];
    const emails: Email[] = [];
    const socials: string[] = [];
    const groups: string[] = [];
    const address: Omit<Address, "type"> = {
      street: "",
      city: "",
      postalCode: "",
      region: "",
      country: "",
    };
    let fullName = "";
    let birthday: ContactFields["birthday"];

    mapping.forEach((target, i) => {
      const value = (row[i] ?? "").trim();
      if (!value || target === "ignore") return;
      const labelIndex = labelColumn(table.headers, i);
      const label = labelIndex >= 0 ? (row[labelIndex] ?? "").replace(/^\* ?/, "").trim() : "";
      if (target.startsWith("phone")) {
        // Google joins several numbers of one label with " ::: "
        for (const raw of value
          .split(":::")
          .map((v) => v.trim())
          .filter(Boolean))
          phones.push({ raw, type: phoneTypeOf(target, label) });
      } else if (target.startsWith("email")) {
        for (const address of value.split(":::").map((v) => v.trim())) {
          if (!email.safeParse(address).success) continue;
          const type: Email["type"] =
            /work/i.test(label) || target === "emailWork"
              ? "work"
              : target === "emailOther"
                ? "other"
                : "home";
          emails.push({ address, type });
        }
      } else if (target in address) {
        address[target as keyof typeof address] = value;
      } else if (target === "fullName") {
        fullName = value;
      } else if (target === "social") {
        socials.push(value);
      } else if (target === "groups") {
        groups.push(
          ...value
            .split(/:::|;|,/)
            .map((g) => g.replace(/^\* ?/, "").trim())
            .filter((g) => g && !/^mycontacts$|^starred$/i.test(g)),
        );
      } else if (target === "birthday") {
        birthday = parseBirthday(value) ?? parseDayMonthYear(value);
      } else {
        f[target] = f[target] ? `${f[target]}\n${value}` : value;
      }
    });

    let firstName = f.firstName ?? "";
    let lastName = f.lastName ?? "";
    if (!firstName && !lastName && fullName) {
      const parts = fullName.split(/\s+/);
      lastName = parts.length > 1 ? (parts.pop() ?? "") : "";
      firstName = parts.join(" ");
    }
    const input = {
      firstName,
      lastName,
      nickname: f.nickname,
      company: f.company,
      jobTitle: f.jobTitle,
      website: f.website,
      notes: f.notes,
      phones: phones.slice(0, 20),
      emails: emails.slice(0, 20),
      addresses: Object.values(address).some(Boolean)
        ? [{ ...address, type: "home" as const }]
        : [],
      socials,
      birthday,
    };
    const parsed = contactInputSchema.safeParse(input);
    if (parsed.success) contacts.push({ fields: parsed.data, groups: [...new Set(groups)] });
    else skipped++;
  }
  return { contacts, skipped };
}

/** `14.03.1990` or `14/03/1990` (day first, as in Poland and most of Europe). */
function parseDayMonthYear(value: string): ContactFields["birthday"] {
  const m = value.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/);
  if (!m) return undefined;
  return parseBirthday(`${m[3]}-${m[2]?.padStart(2, "0")}-${m[1]?.padStart(2, "0")}`);
}

const MAX = { phones: 3, emails: 3 };

/** Writes contacts in the Google Contacts CSV layout, which Outlook and most tools import too. */
export function writeCsv(
  contacts: { fields: ContactFields; groups: string[] }[],
  region: string,
): string {
  const headers = [
    "First Name",
    "Last Name",
    "Nickname",
    "Organization Name",
    "Organization Title",
    "Birthday",
    "Notes",
    "Labels",
    ...Array.from({ length: MAX.emails }, (_, i) => [
      `E-mail ${i + 1} - Label`,
      `E-mail ${i + 1} - Value`,
    ]).flat(),
    ...Array.from({ length: MAX.phones }, (_, i) => [
      `Phone ${i + 1} - Label`,
      `Phone ${i + 1} - Value`,
    ]).flat(),
    "Address 1 - Label",
    "Address 1 - Street",
    "Address 1 - City",
    "Address 1 - Postal Code",
    "Address 1 - Region",
    "Address 1 - Country",
    "Website 1 - Value",
  ];
  const label = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  const rows = contacts.map(({ fields: c, groups }) => {
    const b = c.birthday;
    const a = c.addresses[0];
    const extraPhones = c.phones.slice(MAX.phones);
    const extraEmails = c.emails.slice(MAX.emails);
    const overflow = [
      ...extraPhones.map((p) => `${label(p.type)}: ${formatPhone(p, region)}`),
      ...extraEmails.map((e) => `E-mail: ${e.address}`),
      ...c.socials,
    ];
    return [
      c.firstName,
      c.lastName,
      c.nickname ?? "",
      c.company ?? "",
      c.jobTitle ?? "",
      b
        ? b.year
          ? `${b.year}-${pad(b.month)}-${pad(b.day)}`
          : `--${pad(b.month)}-${pad(b.day)}`
        : "",
      [c.notes, ...overflow].filter(Boolean).join("\n"),
      groups.join(" ::: "),
      ...Array.from({ length: MAX.emails }, (_, i) => {
        const e = c.emails[i];
        return e ? [label(e.type === "home" ? "home" : e.type), e.address] : ["", ""];
      }).flat(),
      ...Array.from({ length: MAX.phones }, (_, i) => {
        const p = c.phones[i];
        return p ? [p.label ?? label(p.type), p.e164 ?? p.raw] : ["", ""];
      }).flat(),
      a ? label(a.type) : "",
      a?.street ?? "",
      a?.city ?? "",
      a?.postalCode ?? "",
      a?.region ?? "",
      a?.country ?? "",
      c.website ?? "",
    ];
  });
  return Papa.unparse({ fields: headers, data: rows }, { newline: "\r\n" });
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}
