import type { ContactInput } from "@/domain/contact";
import { addDays, isoDay, type InteractionInput } from "@/domain/interaction";
import { createContact, updateContact } from "./contacts";
import { createGroup, setMembership, type GroupColor } from "./groups";
import { db, type ContactsDb } from "./db";
import { toFields } from "./exchange";
import { addInteraction } from "./interactions";

/**
 * A small invented address book for the demo and the screenshots. The names, numbers and addresses are made up;
 * the numbers use ranges that are valid in format only.
 */
export const sampleContacts: ContactInput[] = [
  {
    firstName: "Anna",
    lastName: "Kowalska",
    company: "Studio Lumen",
    jobTitle: "Product designer",
    phones: [{ raw: "512 345 678", type: "mobile" }],
    emails: [{ address: "anna.kowalska@example.com", type: "work" }],
    addresses: [
      { street: "", city: "Warszawa", postalCode: "", region: "", country: "Polska", type: "work" },
    ],
    birthday: { year: 1990, month: 3, day: 14 },
    favorite: true,
  },
  {
    // the same person saved twice, from an old phone: the demo of the duplicate merge
    firstName: "A.",
    lastName: "Kowalska",
    phones: [{ raw: "+48 512-345-678", type: "mobile" }],
    notes: "Saved from my old phone.",
  },
  {
    firstName: "Bartosz",
    lastName: "Nowak",
    phones: [
      { raw: "+48 601 222 333", type: "mobile" },
      { raw: "22 555 01 02", type: "work" },
    ],
    emails: [{ address: "bartek@example.org", type: "home" }],
    addresses: [
      {
        street: "ul. Prosta 12",
        city: "Warszawa",
        postalCode: "00-850",
        region: "",
        country: "Polska",
        type: "home",
      },
    ],
  },
  {
    firstName: "Claire",
    lastName: "Dubois",
    company: "Atelier Nord",
    phones: [{ raw: "+33 6 12 34 56 78", type: "mobile" }],
    emails: [{ address: "claire@example.fr", type: "work" }],
    birthday: { month: 12, day: 24 },
  },
  {
    firstName: "Dawid",
    lastName: "Wiśniewski",
    nickname: "Dawo",
    phones: [{ raw: "698 111 222", type: "mobile" }],
    notes: "Climbing on Thursdays.",
    favorite: true,
  },
  {
    firstName: "Ewa",
    lastName: "Zielińska",
    company: "Przychodnia Pod Lipami",
    jobTitle: "Dentist",
    phones: [{ raw: "58 520 30 40", type: "work" }],
    website: "https://example.com",
  },
  {
    firstName: "Hiroshi",
    lastName: "Tanaka",
    phones: [{ raw: "+81 90-1234-5678", type: "mobile" }],
    emails: [{ address: "hiroshi.tanaka@example.jp", type: "home" }],
    birthday: { year: 1985, month: 7, day: 2 },
  },
  {
    firstName: "Łucja",
    lastName: "Mazur",
    phones: [{ raw: "733 404 505", type: "mobile" }],
    birthday: { year: 2001, month: 1, day: 30 },
  },
  {
    firstName: "Marek",
    lastName: "Lewandowski",
    company: "Auto Serwis Marek",
    phones: [{ raw: "604 777 888", type: "work", label: "Garage" }],
  },
  {
    firstName: "Olivia",
    lastName: "Bennett",
    phones: [{ raw: "+44 7700 900123", type: "mobile" }],
    emails: [{ address: "olivia.bennett@example.co.uk", type: "home" }],
    birthday: { month: 5, day: 9 },
  },
  {
    firstName: "Piotr",
    lastName: "Wójcik",
    phones: [{ raw: "505 606 707", type: "mobile" }],
    emails: [{ address: "piotr.wojcik@example.com", type: "home" }],
  },
  {
    company: "Pizzeria Capri",
    phones: [{ raw: "12 345 67 89", type: "work" }],
    notes: "Delivery until 22:00.",
  },
  {
    firstName: "Zofia",
    lastName: "Kamińska",
    phones: [{ raw: "790 123 456", type: "mobile" }],
    birthday: { year: 1958, month: 9, day: 18 },
    favorite: true,
  },
];

/**
 * The relationship side of the demo, by first name: a keep-in-touch cadence, when they met (days before today), who
 * introduced them, and a short interaction log. Dates are relative, so the demo always shows one person overdue,
 * one due soon and one on track.
 */
const sampleRelations: Record<
  string,
  {
    cadenceDays?: number;
    metDaysAgo?: number;
    introducedBy?: string;
    log?: { daysAgo: number; kind: InteractionInput["kind"]; title: string; note?: string }[];
  }
> = {
  Anna: {
    cadenceDays: 60,
    metDaysAgo: 114,
    introducedBy: "Piotr",
    log: [
      {
        daysAgo: 114,
        kind: "intro",
        title: "Met at a design meetup",
        note: "Interested in offline-first apps.",
      },
      {
        daysAgo: 62,
        kind: "call",
        title: "Follow-up call",
        note: "Agreed to review the new mock-ups next month.",
      },
      {
        daysAgo: 3,
        kind: "meeting",
        title: "Coffee",
        note: "Talked about the portfolio redesign.",
      },
    ],
  },
  Bartosz: {
    cadenceDays: 30,
    metDaysAgo: 400,
    log: [{ daysAgo: 41, kind: "call", title: "Catch-up call" }],
  },
  Claire: {
    cadenceDays: 14,
    metDaysAgo: 30,
    introducedBy: "Anna",
    log: [{ daysAgo: 12, kind: "message", title: "Sent the photos from the trip" }],
  },
  Zofia: { cadenceDays: 90, introducedBy: "Anna" },
};

/** The groups of the demo and who is in them, by first name. */
const sampleGroups: { name: string; color: GroupColor; members: string[] }[] = [
  { name: "Clients", color: "honey", members: ["Anna", "Claire", "Marek"] },
  { name: "Mentors", color: "plum", members: ["Anna", "Zofia"] },
  { name: "Network", color: "sky", members: ["Anna", "Bartosz", "Hiroshi", "Olivia", "Piotr"] },
  { name: "Close friends", color: "moss", members: ["Dawid", "Łucja"] },
  { name: "Alumni", color: "teal", members: ["Bartosz", "Piotr"] },
];

/** Adds the sample contacts with their relationship data; returns how many were added. */
export async function addSampleContacts(
  region: string,
  database: ContactsDb = db,
  now = Date.now(),
): Promise<number> {
  const today = isoDay(new Date(now));
  const ids = new Map<string, string>();
  for (const input of sampleContacts) {
    const c = await createContact(input, region, database, now);
    ids.set(c.firstName, c.id);
  }
  for (const group of sampleGroups) {
    const { id } = await createGroup(group.name, group.color, database, now);
    for (const name of group.members) {
      const contactId = ids.get(name);
      if (contactId) await setMembership(contactId, id, true, database, now);
    }
  }
  for (const [name, relation] of Object.entries(sampleRelations)) {
    const id = ids.get(name);
    const contact = id ? await database.contacts.get(id) : undefined;
    if (!id || !contact) continue;
    const introducedById = relation.introducedBy ? ids.get(relation.introducedBy) : undefined;
    await updateContact(
      id,
      {
        ...toFields(contact),
        cadenceDays: relation.cadenceDays,
        metOn: relation.metDaysAgo ? addDays(today, -relation.metDaysAgo) : undefined,
        introducedById,
      },
      region,
      database,
      now,
    );
    for (const entry of relation.log ?? [])
      await addInteraction(
        {
          contactId: id,
          on: addDays(today, -entry.daysAgo),
          kind: entry.kind,
          title: entry.title,
          note: entry.note ?? "",
        },
        database,
        now,
      );
  }
  return sampleContacts.length;
}
