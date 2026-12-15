import { describe, expect, it } from "vitest";
import type { Contact } from "./contact";
import { contactInputSchema } from "./schema";
import { deriveFields, letterOf, listName, sectionByLetter } from "./contactList";

function contact(
  input: Parameters<typeof contactInputSchema.parse>[0],
  extra: Partial<Contact> = {},
): Contact {
  const fields = contactInputSchema.parse(input);
  return {
    ...fields,
    ...deriveFields(fields, "PL"),
    id: crypto.randomUUID(),
    favorite: 0,
    createdAt: 0,
    updatedAt: 0,
    dirty: 0,
    ...extra,
  };
}

describe("deriveFields", () => {
  it("normalises phones, lower-cases e-mails and keys the birthday", () => {
    const fields = contactInputSchema.parse({
      firstName: "Ada",
      phones: [
        { raw: "600 100 200", type: "mobile" },
        { raw: "+48600100200", type: "work" },
        { raw: "ext. 5", type: "other" },
      ],
      emails: [{ address: "Ada@Example.com", type: "home" }],
      birthday: { month: 3, day: 7 },
    });
    const derived = deriveFields(fields, "PL");
    expect(derived.phonesE164).toEqual(["+48600100200"]);
    expect(derived.phones[2]).toEqual({ raw: "ext. 5", type: "other" });
    expect(derived.emailsLower).toEqual(["ada@example.com"]);
    expect(derived.birthdayKey).toBe("03-07");
  });
});

describe("the A–Z list", () => {
  it("names and letters follow the name order", () => {
    expect(listName({ firstName: "Ada", lastName: "Lovelace" }, "lastFirst")).toBe("Lovelace, Ada");
    expect(letterOf("Ślęzak")).toBe("S");
    expect(letterOf("Łukasz")).toBe("Ł");
    expect(letterOf("+48 600")).toBe("#");
  });

  it("groups, sorts with the locale, hides deleted contacts and puts # last", () => {
    const list = [
      contact({ firstName: "Żaneta" }),
      contact({ firstName: "adam" }),
      contact({ firstName: "Ola" }, { deletedAt: 1 }),
      contact({ company: "123 Taxi" }),
      contact({ firstName: "Anna" }),
    ];
    const sections = sectionByLetter(list, "firstLast", "pl");
    expect(sections.map((s) => s.letter)).toEqual(["A", "Z", "#"]);
    expect(sections[0]?.contacts.map((c) => c.firstName)).toEqual(["adam", "Anna"]);
  });
});
