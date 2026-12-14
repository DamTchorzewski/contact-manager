import type { ContactInput } from "@/domain/contact";
import { createContact } from "./contacts";
import { db, type ContactsDb } from "./db";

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
    birthday: { year: 1990, month: 3, day: 14 },
    favorite: true,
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

/** Adds the sample contacts; returns how many were added. */
export async function addSampleContacts(
  region: string,
  database: ContactsDb = db,
): Promise<number> {
  for (const input of sampleContacts) await createContact(input, region, database);
  return sampleContacts.length;
}
