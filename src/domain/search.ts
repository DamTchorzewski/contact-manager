import Fuse, { type IFuseOptions } from "fuse.js";
import { displayName, type Contact } from "./contact";
import { digitsOf } from "./phone";

/** What a contact is searched by; built once per list change. */
interface SearchDoc {
  contact: Contact;
  name: string;
  nickname: string;
  company: string;
  emails: string[];
  notes: string;
  /** Digits of every number: as typed and in E.164, so "600100" and "48600" both match. */
  digits: string[];
}

const options: IFuseOptions<SearchDoc> = {
  keys: [
    { name: "name", weight: 3 },
    { name: "nickname", weight: 2 },
    { name: "company", weight: 1.5 },
    { name: "emails", weight: 1.5 },
    { name: "notes", weight: 0.5 },
  ],
  threshold: 0.34,
  ignoreLocation: true,
  ignoreDiacritics: true,
  includeScore: true,
};

export interface ContactSearch {
  search: (query: string) => Contact[];
}

/**
 * Fuzzy search over the name, nickname, company, e-mails and notes (a typo still finds the contact), plus an exact
 * digit match over phone numbers in any spacing.
 */
export function createSearch(contacts: readonly Contact[]): ContactSearch {
  const docs: SearchDoc[] = contacts.map((c) => ({
    contact: c,
    name: [displayName(c), c.firstName, c.lastName].join(" "),
    nickname: c.nickname ?? "",
    company: [c.company, c.jobTitle].filter(Boolean).join(" "),
    emails: c.emails.map((e) => e.address),
    notes: c.notes ?? "",
    digits: c.phones.flatMap((p) => [digitsOf(p.raw), digitsOf(p.e164 ?? "")]).filter(Boolean),
  }));
  const fuse = new Fuse(docs, options);

  return {
    search(query) {
      const q = query.trim();
      if (!q) return [...contacts];
      const digits = digitsOf(q);
      const byDigits =
        digits.length >= 3 && !/\p{L}/u.test(q)
          ? docs.filter((d) => d.digits.some((x) => x.includes(digits))).map((d) => d.contact)
          : [];
      const byText = fuse.search(q).map((r) => r.item.contact);
      return [...new Set([...byDigits, ...byText])];
    },
  };
}
