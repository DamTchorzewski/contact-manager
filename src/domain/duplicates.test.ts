import { describe, expect, it } from "vitest";
import type { Contact, ContactFields } from "./contact";
import { findDuplicates, mergeFields } from "./duplicates";

function contact(id: string, createdAt: number, patch: Partial<Contact>): Contact {
  return {
    id,
    firstName: "",
    lastName: "",
    phones: [],
    emails: [],
    addresses: [],
    socials: [],
    groupIds: [],
    favorite: 0,
    createdAt,
    updatedAt: createdAt,
    dirty: 0,
    phonesE164: [],
    emailsLower: [],
    sortKey: id,
    ...patch,
  };
}

describe("findDuplicates", () => {
  it("joins contacts by number, e-mail and a chain of both, oldest first", () => {
    const list = [
      contact("c", 3, { firstName: "Ann", emailsLower: ["ann@x.pl"] }),
      contact("a", 1, { firstName: "Anna", phonesE164: ["+48600100200"] }),
      contact("b", 2, { firstName: "A.", phonesE164: ["+48600100200"], emailsLower: ["ann@x.pl"] }),
      contact("d", 4, { firstName: "Other", phonesE164: ["+48111222333"] }),
    ];
    const groups = findDuplicates(list);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.contacts.map((c) => c.id)).toEqual(["a", "b", "c"]);
    expect(groups[0]?.reasons).toEqual(["phone", "email"]);
  });

  it("hints at the same full name and ignores the trash", () => {
    const list = [
      contact("a", 1, { firstName: "Łucja", lastName: "Nowak" }),
      contact("b", 2, { firstName: "lucja", lastName: "nowak " }),
      contact("c", 3, { firstName: "Łucja", lastName: "Nowak", deletedAt: 5 }),
      contact("d", 4, { firstName: "Łucja" }),
    ];
    expect(findDuplicates(list).map((g) => [g.contacts.map((c) => c.id), g.reasons])).toEqual([
      [["a", "b"], ["name"]],
    ]);
  });
});

const base: ContactFields = {
  firstName: "",
  lastName: "",
  phones: [],
  emails: [],
  addresses: [],
  socials: [],
  groupIds: [],
  favorite: false,
};

describe("mergeFields", () => {
  it("keeps every number, e-mail, group and note, and moves unchosen values to the notes", () => {
    const a: ContactFields = {
      ...base,
      firstName: "Anna",
      lastName: "Kowalska",
      company: "Lumen",
      phones: [{ raw: "600 100 200", e164: "+48600100200", type: "mobile" }],
      groupIds: ["g1"],
      notes: "Likes tea.",
    };
    const b: ContactFields = {
      ...base,
      firstName: "Ania",
      lastName: "Kowalska",
      company: "Studio Lumen",
      jobTitle: "Designer",
      phones: [
        { raw: "+48 600-100-200", e164: "+48600100200", type: "work" },
        { raw: "22 555 01 02", e164: "+48225550102", type: "work" },
      ],
      emails: [{ address: "anna@example.com", type: "work" }],
      groupIds: ["g1", "g2"],
      favorite: true,
    };
    const m = mergeFields([a, b], { company: 1 }, (f) => f);
    expect(m).toMatchObject({
      firstName: "Anna",
      company: "Studio Lumen",
      jobTitle: "Designer",
      groupIds: ["g1", "g2"],
      favorite: true,
    });
    expect(m.phones.map((p) => p.e164)).toEqual(["+48600100200", "+48225550102"]);
    expect(m.emails).toHaveLength(1);
    expect(m.notes).toBe("Likes tea.\n\nfirstName: Ania\ncompany: Lumen");
  });
});
