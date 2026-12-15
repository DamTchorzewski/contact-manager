import { describe, expect, it } from "vitest";
import {
  countryOf,
  digitsOf,
  flagOf,
  formatAsYouType,
  formatPhone,
  telHref,
  toE164,
} from "./phone";

describe("toE164", () => {
  it("reads the same Polish number in every common spelling", () => {
    for (const raw of ["600 100 200", "600-100-200", "+48 600 100 200", "0048600100200"]) {
      expect(toE164(raw, "PL")).toBe("+48600100200");
    }
  });

  it("uses the default region only when the number has no country code", () => {
    expect(toE164("030 1234567", "DE")).toBe("+49301234567");
    expect(toE164("+44 20 7946 0958", "PL")).toBe("+442079460958");
  });

  it("returns undefined for text that is not a number", () => {
    expect(toE164("112", "PL")).toBeUndefined();
    expect(toE164("call me", "PL")).toBeUndefined();
  });
});

describe("formatPhone and telHref", () => {
  it("shows home numbers nationally and foreign ones internationally", () => {
    expect(formatPhone({ raw: "x", e164: "+48600100200" }, "PL")).toBe("600 100 200");
    expect(formatPhone({ raw: "x", e164: "+442079460958" }, "PL")).toBe("+44 20 7946 0958");
    expect(formatPhone({ raw: "ext. 12" }, "PL")).toBe("ext. 12");
  });

  it("links E.164 when known", () => {
    expect(telHref({ raw: "600 100 200", e164: "+48600100200" })).toBe("tel:+48600100200");
    expect(telHref({ raw: "(0) 12-34" })).toBe("tel:01234");
    expect(digitsOf("+48 (600) 100-200")).toBe("48600100200");
  });
});

describe("live formatting", () => {
  it("formats while typing and finds the country", () => {
    expect(formatAsYouType("600100200", "PL")).toEqual({ text: "600 100 200", country: "PL" });
    expect(formatAsYouType("+33612345678", "PL")).toEqual({
      text: "+33 6 12 34 56 78",
      country: "FR",
    });
  });

  it("turns a country code into a flag", () => {
    expect(flagOf("PL")).toBe("🇵🇱");
    expect(flagOf("x")).toBe("");
    expect(countryOf("+4930123456")).toBe("DE");
  });
});
