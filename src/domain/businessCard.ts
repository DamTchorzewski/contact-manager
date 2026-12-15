import type { ContactInput } from "./contact";

/**
 * Reads the text of a business card (from the on-device OCR) into contact fields. Heuristics only: the user reviews
 * every field in the editor before saving. Pure: no OCR, no React.
 */

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const URL_RE = /\b(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}(?:\/\S*)?/i;
const PHONE = /(?:\+|00)?\d[\d\s().\-/]{6,}\d/;
const COMPANY_HINT =
  /\b(sp\. ?z ?o\.? ?o\.?|s\.a\.|ltd\.?|llc|inc\.?|gmbh|corp\.?|company|group|studio|labs?|s\.c\.|spółka|agency|consulting)\b/i;
const TITLE_HINT =
  /\b(ceo|cto|cfo|coo|founder|co-founder|owner|manager|director|head|lead|engineer|developer|designer|consultant|specialist|partner|president|officer|sales|marketing|prezes|dyrektor|kierownik|właściciel|specjalista|projektant|inżynier|handlowiec)\b/i;
const LABEL = /^(tel|phone|mob|mobile|cell|fax|e-?mail|mail|web|t|m|e|f)\.?\s*[:.]?\s*/i;

export interface CardFields extends Pick<
  ContactInput,
  "firstName" | "lastName" | "company" | "jobTitle" | "website"
> {
  phones: { raw: string; type: "mobile" | "work" }[];
  emails: { address: string; type: "work" }[];
}

export function parseBusinessCard(text: string): CardFields {
  const lines = text
    .split(/\r?\n/)
    .map((l) =>
      l
        .replace(/[|_•·]+/g, " ")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter((l) => l.length > 1);
  const result: CardFields = { phones: [], emails: [] };
  const rest: string[] = [];

  for (const line of lines) {
    const bare = line.replace(LABEL, "");
    const email = EMAIL.exec(bare);
    if (email) {
      const address = email[0].toLowerCase();
      if (!result.emails.some((e) => e.address === address))
        result.emails.push({ address, type: "work" });
      continue;
    }
    const phone = PHONE.exec(bare);
    if (phone && phone[0].replace(/\D/g, "").length >= 7 && !/[a-z]{3,}/i.test(bare)) {
      if (/^fax|^f\b/i.test(line)) continue;
      const mobile = /^(mob|mobile|cell|m)\b/i.test(line) ? "mobile" : "work";
      if (result.phones.length < 5) result.phones.push({ raw: phone[0].trim(), type: mobile });
      continue;
    }
    const url = URL_RE.exec(bare);
    if (url && !/\s/.test(url[0]) && (/^www\.|^https?:/i.test(url[0]) || bare === url[0])) {
      result.website ??= url[0];
      continue;
    }
    rest.push(line);
  }

  const company = rest.find((l) => COMPANY_HINT.test(l));
  if (company) result.company = company;
  const title = rest.find((l) => l !== company && TITLE_HINT.test(l));
  if (title) result.jobTitle = title;
  // the name: the first short line of two or three words with letters only
  const name = rest.find(
    (l) =>
      l !== company &&
      l !== title &&
      /^[\p{Lu}][\p{L}'’-]+(?:\s[\p{Lu}][\p{L}'’.-]*){1,2}$/u.test(l) &&
      l.length <= 40,
  );
  if (name) {
    const parts = name.split(" ");
    result.firstName = parts.slice(0, -1).join(" ");
    result.lastName = parts.at(-1);
  }
  if (!result.company && result.emails[0]) {
    const domain = result.emails[0].address.split("@")[1]?.split(".")[0];
    const generic = /^(gmail|outlook|hotmail|yahoo|wp|onet|o2|interia|icloud|proton|protonmail)$/i;
    if (domain && !generic.test(domain)) {
      const guess = rest.find((l) => l !== name && l.toLowerCase().includes(domain.toLowerCase()));
      if (guess) result.company = guess;
    }
  }
  return result;
}
