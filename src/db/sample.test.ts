import { describe, expect, it } from "vitest";
import { contactInputSchema } from "@/domain/contact";
import { toE164 } from "@/domain/phone";
import { sampleContacts } from "./sample";

describe("sample contacts", () => {
  it("are valid and every number normalises in Poland", () => {
    for (const input of sampleContacts) {
      const c = contactInputSchema.parse(input);
      for (const p of c.phones) expect(toE164(p.raw, "PL"), p.raw).toBeDefined();
    }
  });
});
