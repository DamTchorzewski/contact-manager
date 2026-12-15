import { describe, expect, it } from "vitest";
import { parseBusinessCard } from "./businessCard";

describe("parseBusinessCard", () => {
  it("reads a typical English card", () => {
    const card = parseBusinessCard(`Anna Kowalska
Senior Product Manager
Northwind Labs Ltd.
M: +48 600 100 200
T: +48 22 100 20 30
Fax: +48 22 100 20 31
anna.kowalska@northwind.example
www.northwind.example`);
    expect(card).toEqual({
      firstName: "Anna",
      lastName: "Kowalska",
      jobTitle: "Senior Product Manager",
      company: "Northwind Labs Ltd.",
      website: "www.northwind.example",
      phones: [
        { raw: "+48 600 100 200", type: "mobile" },
        { raw: "+48 22 100 20 30", type: "work" },
      ],
      emails: [{ address: "anna.kowalska@northwind.example", type: "work" }],
    });
  });

  it("reads a Polish card and guesses the company from the e-mail domain", () => {
    const card = parseBusinessCard(`Łukasz Żółć
Dyrektor handlowy
Kwiatex
tel. 601 202 303
lukasz@kwiatex.pl`);
    expect(card.firstName).toBe("Łukasz");
    expect(card.lastName).toBe("Żółć");
    expect(card.jobTitle).toBe("Dyrektor handlowy");
    expect(card.company).toBe("Kwiatex");
    expect(card.phones).toEqual([{ raw: "601 202 303", type: "work" }]);
  });

  it("returns empty lists for noise", () => {
    expect(parseBusinessCard("~~ ..\n|")).toEqual({ phones: [], emails: [] });
  });
});
