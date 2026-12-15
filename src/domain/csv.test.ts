import { describe, expect, it } from "vitest";
import { guessTarget, mapCsv, parseCsv, writeCsv } from "./csv";

const google = [
  "First Name,Last Name,Organization Name,Birthday,Labels,E-mail 1 - Label,E-mail 1 - Value,Phone 1 - Label,Phone 1 - Value,Phone 2 - Label,Phone 2 - Value",
  "Anna,Kowalska,Studio Lumen,1990-03-14,* myContacts ::: Family,* Work,anna@example.com,Mobile,512 345 678 ::: 600 100 200,Work,22 555 01 02",
  ",,,,,,not-an-email,Mobile,,,",
].join("\n");

describe("CSV import", () => {
  it("guesses Google, Outlook and Polish headers", () => {
    expect(guessTarget("First Name")).toBe("firstName");
    expect(guessTarget("Mobile Phone")).toBe("phoneMobile");
    expect(guessTarget("E-mail Address")).toBe("emailHome");
    expect(guessTarget("Phone 1 - Label")).toBe("ignore");
    expect(guessTarget("Nazwisko")).toBe("lastName");
    expect(guessTarget("Favourite colour")).toBe("ignore");
  });

  it("reads a Google export with paired label columns and joined values", () => {
    const table = parseCsv(google);
    const { contacts, skipped } = mapCsv(table, table.headers.map(guessTarget));
    expect(skipped).toBe(1);
    expect(contacts[0]).toMatchObject({
      fields: {
        firstName: "Anna",
        lastName: "Kowalska",
        company: "Studio Lumen",
        birthday: { year: 1990, month: 3, day: 14 },
        emails: [{ address: "anna@example.com", type: "work" }],
      },
      groups: ["Family"],
    });
    expect(contacts[0]?.fields.phones).toEqual([
      { raw: "512 345 678", type: "mobile" },
      { raw: "600 100 200", type: "mobile" },
      { raw: "22 555 01 02", type: "work" },
    ]);
  });

  it("splits a full name and reads a day-first date with a custom mapping", () => {
    const table = parseCsv("Kto;Kiedy;Tel\nJan Maria Nowak;14.03.1990;601222333");
    const { contacts } = mapCsv(table, ["fullName", "birthday", "phoneWork"]);
    expect(contacts[0]?.fields).toMatchObject({
      firstName: "Jan Maria",
      lastName: "Nowak",
      birthday: { year: 1990, month: 3, day: 14 },
      phones: [{ raw: "601222333", type: "work" }],
    });
  });
});

describe("CSV export", () => {
  it("writes the Google layout that reads back to the same contact", () => {
    const table = parseCsv(google);
    const { contacts } = mapCsv(table, table.headers.map(guessTarget));
    const csv = writeCsv(contacts, "PL");
    const again = parseCsv(csv);
    expect(again.headers[0]).toBe("First Name");
    const back = mapCsv(again, again.headers.map(guessTarget)).contacts[0];
    expect(back?.fields).toMatchObject({
      firstName: "Anna",
      company: "Studio Lumen",
      birthday: { year: 1990, month: 3, day: 14 },
    });
    expect(back?.fields.phones.map((p) => p.raw)).toEqual([
      "512 345 678",
      "600 100 200",
      "22 555 01 02",
    ]);
    expect(back?.groups).toEqual(["Family"]);
  });
});
