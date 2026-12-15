import { describe, expect, it } from "vitest";
import { displayName, initials } from "./contact";
import { contactInputSchema } from "./schema";

describe("contactInputSchema", () => {
  it("fills the defaults of a minimal contact", () => {
    const c = contactInputSchema.parse({ firstName: "Ada" });
    expect(c).toMatchObject({ firstName: "Ada", lastName: "", phones: [], favorite: false });
  });

  it("requires something to call the contact by", () => {
    expect(contactInputSchema.safeParse({}).success).toBe(false);
    expect(contactInputSchema.safeParse({ company: "ACME" }).success).toBe(true);
  });

  it("rejects 31 April and accepts 29 February without a year", () => {
    expect(
      contactInputSchema.safeParse({ firstName: "A", birthday: { month: 4, day: 31 } }).success,
    ).toBe(false);
    expect(
      contactInputSchema.safeParse({ firstName: "A", birthday: { month: 2, day: 29 } }).success,
    ).toBe(true);
    expect(
      contactInputSchema.safeParse({ firstName: "A", birthday: { year: 2023, month: 2, day: 29 } })
        .success,
    ).toBe(false);
  });
});

describe("displayName and initials", () => {
  it("prefers the full name, then the fallbacks", () => {
    expect(displayName({ firstName: "Ada", lastName: "Lovelace" })).toBe("Ada Lovelace");
    expect(displayName({ firstName: "", lastName: "", company: "ACME" })).toBe("ACME");
    expect(initials({ firstName: "ada", lastName: "lovelace" })).toBe("AL");
    expect(initials({ company: "acme" })).toBe("A");
  });
});
