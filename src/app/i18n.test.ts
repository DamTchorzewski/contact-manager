import { describe, expect, it } from "vitest";
import { detectLanguage } from "./i18n";

describe("detectLanguage", () => {
  it("keeps a stored choice", () => {
    expect(detectLanguage("pl", ["en-US"])).toBe("pl");
  });

  it("picks Polish from the browser, English otherwise", () => {
    expect(detectLanguage(null, ["pl-PL", "en"])).toBe("pl");
    expect(detectLanguage("xx", ["de-DE"])).toBe("en");
  });
});
