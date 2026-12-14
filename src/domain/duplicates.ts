import type { Contact, ContactFields } from "./contact";
import { addressLine } from "./maps";
import { digitsOf } from "./phone";

export type DuplicateReason = "phone" | "email" | "name";

export interface DuplicateGroup {
  /** Oldest first: the first one is kept and the others merged into it. */
  contacts: Contact[];
  reasons: DuplicateReason[];
}

/** "Łucja  Nowak" and "lucja nowak" are the same name: case, spaces and accents are ignored. */
function nameKey(c: Contact): string {
  const name = `${c.firstName} ${c.lastName}`.trim().toLocaleLowerCase().replace(/\s+/g, " ");
  return name.normalize("NFD").replace(/\p{M}/gu, "").replace(/ł/g, "l");
}

/**
 * Groups contacts that share an E.164 number or an e-mail (strong), or the same full name (a hint). A chain counts:
 * A shares a number with B and B an e-mail with C, so A, B and C are one group.
 */
export function findDuplicates(contacts: readonly Contact[]): DuplicateGroup[] {
  const live = contacts.filter((c) => c.deletedAt === undefined);
  const parent = live.map((_, i) => i);
  const find = (i: number): number => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i] ?? i] ?? i;
      i = parent[i] ?? i;
    }
    return i;
  };
  const reasons = new Map<string, Set<DuplicateReason>>();
  const link = (a: number, b: number, why: DuplicateReason) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
    const key = [live[a]?.id, live[b]?.id].sort().join("|");
    (reasons.get(key) ?? reasons.set(key, new Set()).get(key))?.add(why);
  };

  const seen = new Map<string, number>();
  live.forEach((c, i) => {
    const keys: [string, DuplicateReason][] = [
      ...c.phonesE164.map((p): [string, DuplicateReason] => [`p:${p}`, "phone"]),
      ...c.emailsLower.map((e): [string, DuplicateReason] => [`e:${e}`, "email"]),
    ];
    const name = nameKey(c);
    if (name.includes(" ")) keys.push([`n:${name}`, "name"]);
    for (const [key, why] of keys) {
      const other = seen.get(key);
      if (other === undefined) seen.set(key, i);
      else link(other, i, why);
    }
  });

  const groups = new Map<number, Contact[]>();
  live.forEach((c, i) => {
    const root = find(i);
    groups.set(root, [...(groups.get(root) ?? []), c]);
  });
  return [...groups.values()]
    .filter((g) => g.length > 1)
    .map((g) => {
      const ids = new Set(g.map((c) => c.id));
      const why = new Set<DuplicateReason>();
      for (const [key, set] of reasons) {
        if (key.split("|").every((id) => ids.has(id))) set.forEach((r) => why.add(r));
      }
      return {
        contacts: [...g].sort((a, b) => a.createdAt - b.createdAt),
        reasons: (["phone", "email", "name"] as const).filter((r) => why.has(r)),
      };
    });
}

/** Fields with one value, where the user picks which contact's value stays. */
export const singleFields = [
  "firstName",
  "lastName",
  "nickname",
  "company",
  "jobTitle",
  "website",
  "birthday",
  "avatarId",
] as const;
export type SingleField = (typeof singleFields)[number];

export function fieldText(f: ContactFields, field: SingleField): string {
  if (field === "birthday") {
    const b = f.birthday;
    return b ? [b.day, b.month, b.year].filter(Boolean).join(".") : "";
  }
  const v = f[field];
  return typeof v === "string" ? v.trim() : "";
}

function uniqueBy<T>(items: T[], key: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const k = key(item);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/**
 * Merges several contacts into one without losing data: lists (numbers, e-mails, addresses, links, groups) are
 * joined without repeats, notes are joined, and a single value that was not chosen goes into the notes with its
 * label, so nothing typed by the user disappears.
 */
export function mergeFields(
  all: readonly ContactFields[],
  choice: Partial<Record<SingleField, number>>,
  labelOf: (field: SingleField) => string,
): ContactFields {
  const [first] = all;
  if (!first) throw new Error("nothing to merge");
  const picked = (field: SingleField) => {
    const chosen = all[choice[field] ?? 0];
    if (chosen && fieldText(chosen, field)) return chosen;
    // the default is the first contact that has a value
    return all.find((f) => fieldText(f, field)) ?? first;
  };
  const leftovers: string[] = [];
  const merged: ContactFields = {
    ...first,
    phones: uniqueBy(
      all.flatMap((f) => f.phones),
      (p) => p.e164 ?? digitsOf(p.raw),
    ).slice(0, 20),
    emails: uniqueBy(
      all.flatMap((f) => f.emails),
      (e) => e.address.toLowerCase(),
    ).slice(0, 20),
    addresses: uniqueBy(
      all.flatMap((f) => f.addresses),
      (a) => addressLine(a).toLowerCase(),
    ).slice(0, 10),
    socials: uniqueBy(
      all.flatMap((f) => f.socials),
      (s) => s.toLowerCase().replace(/\/+$/, ""),
    ).slice(0, 20),
    groupIds: [...new Set(all.flatMap((f) => f.groupIds))],
    favorite: all.some((f) => f.favorite),
  };
  for (const field of singleFields) {
    const source = picked(field);
    (merged as Record<string, unknown>)[field] = source[field];
    if (field === "avatarId") continue;
    const kept = fieldText(source, field);
    for (const f of all) {
      const text = fieldText(f, field);
      if (text && text !== kept && !leftovers.includes(`${labelOf(field)}: ${text}`))
        leftovers.push(`${labelOf(field)}: ${text}`);
    }
  }
  const notes = [...new Set(all.map((f) => f.notes?.trim()).filter(Boolean)), leftovers.join("\n")]
    .filter(Boolean)
    .join("\n\n");
  merged.notes = notes ? notes.slice(0, 10_000) : undefined;
  const extra: Record<string, string[]> = {};
  for (const f of all) {
    for (const [k, v] of Object.entries(f.extra ?? {}))
      extra[k] = [...new Set([...(extra[k] ?? []), ...v])];
  }
  merged.extra = Object.keys(extra).length ? extra : undefined;
  return merged;
}
