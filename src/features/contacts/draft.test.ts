import { describe, expect, it } from "vitest";
import { emptyDraft, parseDraft } from "./draft";

describe("parseDraft", () => {
  it("drops the empty rows of a new contact", () => {
    const result = parseDraft({ ...emptyDraft(), firstName: "Ada" });
    expect(result).toMatchObject({
      ok: true,
      fields: { firstName: "Ada", phones: [], emails: [] },
    });
  });

  it("asks for a name when nothing identifies the contact", () => {
    const result = parseDraft(emptyDraft());
    expect(result).toEqual({ ok: false, errors: { firstName: "editor.errorName" } });
  });

  it("keys errors by field so the form can show them next to the input", () => {
    const result = parseDraft({
      ...emptyDraft(),
      emails: [
        { address: "ok@example.com", type: "home" },
        { address: "not an e-mail", type: "work" },
      ],
      birthDay: "31",
      birthMonth: "4",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors).toMatchObject({
        "emails.1": "editor.errorEmail",
        birthday: "editor.errorBirthday",
      });
    }
  });
});
