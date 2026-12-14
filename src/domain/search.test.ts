import { describe, expect, it } from "vitest";
import type { Contact } from "./contact";
import { createSearch } from "./search";

function contact(id: string, patch: Partial<Contact>): Contact {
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
    createdAt: 0,
    updatedAt: 0,
    dirty: 0,
    phonesE164: [],
    emailsLower: [],
    sortKey: id,
    ...patch,
  };
}

const list = [
  contact("1", {
    firstName: "Małgorzata",
    lastName: "Wiśniewska",
    phones: [{ raw: "512 345 678", e164: "+48512345678", type: "mobile" }],
  }),
  contact("2", {
    firstName: "Claire",
    lastName: "Dubois",
    company: "Atelier Seine",
    emails: [{ address: "claire@example.fr", type: "work" }],
  }),
  contact("3", { firstName: "Tom", notes: "met at the climbing gym" }),
];
const { search } = createSearch(list);
const ids = (q: string) => search(q).map((c) => c.id);

describe("contact search", () => {
  it("finds a name with a typo and without Polish letters", () => {
    expect(ids("wisniewska")).toContain("1");
    expect(ids("Malgorzta")).toContain("1");
  });

  it("finds by company, e-mail and notes", () => {
    expect(ids("atelier")).toEqual(["2"]);
    expect(ids("claire@example")).toContain("2");
    expect(ids("climbing")).toEqual(["3"]);
  });

  it("finds a number by digits in any spacing, with or without the country code", () => {
    expect(ids("345-678")).toEqual(["1"]);
    expect(ids("48512")).toEqual(["1"]);
  });

  it("returns everyone for an empty query", () => {
    expect(ids("  ")).toHaveLength(3);
  });
});
