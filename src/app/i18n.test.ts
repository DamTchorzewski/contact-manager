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

describe("translations", () => {
  it("have the same keys in English and Polish (plural forms aside)", async () => {
    const flat = (o: object, prefix = ""): string[] =>
      Object.entries(o).flatMap(([k, v]) =>
        typeof v === "object" && v !== null
          ? flat(v as object, `${prefix}${k}.`)
          : [`${prefix}${k.replace(/_(zero|one|two|few|many|other)$/, "")}`],
      );
    const en = (await import("@/locales/en.json")).default;
    const pl = (await import("@/locales/pl.json")).default;
    expect([...new Set(flat(pl))].sort()).toEqual([...new Set(flat(en))].sort());
  });
});
