import { describe, expect, it } from "vitest";
import android from "./fixtures/android-21.vcf?raw";
import google from "./fixtures/google.vcf?raw";
import ios from "./fixtures/ios.vcf?raw";
import v4 from "./fixtures/v4.vcf?raw";
import { parseBirthday, readVCards } from "./read";
import { unfold } from "./tokenize";
import { fold, writeVCard, writeVCards, type VCardVersion } from "./write";

describe("reading vCards", () => {
  it("reads an iPhone export with Apple labels, social profiles and a year-less birthday", () => {
    const { contacts, skipped } = readVCards(ios);
    expect(skipped).toBe(0);
    const c = contacts[0]?.fields;
    expect(c).toMatchObject({
      firstName: "Małgorzata",
      lastName: "Wiśniewska",
      company: "Studio Lumen, Design",
      jobTitle: "Product designer",
      website: "https://lumen.example.com",
      socials: ["https://www.linkedin.com/in/gosia"],
      birthday: { month: 3, day: 14 },
      notes: "Met at the conference, 2024.\nLikes tea.",
    });
    expect(c?.phones).toEqual([
      { raw: "+48 512 345 678", type: "mobile" },
      { raw: "22 555 01 02", type: "work" },
      { raw: "+48 600 000 111", type: "other", label: "Grandma's" },
    ]);
    expect(c?.emails).toEqual([{ address: "gosia@example.com", type: "home" }]);
    expect(c?.addresses[0]).toMatchObject({ street: "ul. Prosta 12", city: "Warszawa" });
    expect(c?.extra?.["X-ABRELATEDNAMES"]).toHaveLength(1);
  });

  it("reads a Google export with groups and a folded photo, and skips a card without a name", () => {
    const { contacts, skipped } = readVCards(google);
    expect(skipped).toBe(1);
    expect(contacts[0]).toMatchObject({
      fields: { firstName: "Claire", nickname: "Clo", birthday: { year: 1988, month: 11, day: 2 } },
      groups: ["Work"],
      photo: { type: "image/png" },
    });
    expect(contacts[0]?.photo?.bytes.slice(0, 4)).toEqual(new Uint8Array([0x89, 0x50, 0x4e, 0x47]));
  });

  it("reads Android's vCard 2.1 with quoted-printable UTF-8 and bare types", () => {
    const c = readVCards(android).contacts[0]?.fields;
    expect(c).toMatchObject({ firstName: "Łukasz", lastName: "Ziółkowski" });
    expect(c?.phones.map((p) => p.type)).toEqual(["mobile", "home"]);
    expect(c?.notes).toBe("Pierwsza linia\r\nDruga linia");
    expect(Object.keys(c?.extra ?? {})).toEqual(["X-ANDROID-CUSTOM"]);
  });

  it("reads vCard 4.0 with tel: URIs, a 29 February birthday and a data: photo", () => {
    const c = readVCards(v4).contacts[0];
    expect(c?.fields.phones).toEqual([{ raw: "+442079460123", type: "work" }]);
    expect(c?.fields.birthday).toEqual({ month: 2, day: 29 });
    expect(c?.fields.socials).toEqual(["https://github.com/tombaker"]);
    expect(c?.photo?.type).toBe("image/png");
  });

  it("parses the birthday formats phones write", () => {
    expect(parseBirthday("19900314")).toEqual({ year: 1990, month: 3, day: 14 });
    expect(parseBirthday("--03-14")).toEqual({ month: 3, day: 14 });
    expect(parseBirthday("1990-02-30")).toBeUndefined();
  });
});

describe("writing vCards", () => {
  it.each<VCardVersion>(["3.0", "4.0"])("round-trips every field through vCard %s", (version) => {
    const read = readVCards(ios).contacts[0];
    if (!read) throw new Error("fixture");
    const written = writeVCard(
      {
        id: "id-1",
        fields: read.fields,
        groups: ["Family", "Climbing, indoor"],
        photo: { base64: "AAAA", type: "image/webp" },
      },
      version,
    );
    const again = readVCards(written).contacts[0];
    expect(again?.fields).toEqual(read.fields);
    expect(again?.groups).toEqual(["Family", "Climbing, indoor"]);
    expect(again?.photo?.type).toBe("image/webp");
  });

  it("folds long lines at 75 octets without breaking a character", () => {
    const line = `NOTE:${"ż".repeat(100)}`;
    const folded = fold(line);
    for (const l of folded.split("\r\n"))
      expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
    expect(unfold(folded)).toEqual([line]);
  });

  it("writes one card after another with CRLF line ends", () => {
    const out = writeVCards([
      { fields: readVCards(v4).contacts[0]?.fields ?? ({} as never) },
      { fields: readVCards(android).contacts[0]?.fields ?? ({} as never) },
    ]);
    expect(out.match(/BEGIN:VCARD/g)).toHaveLength(2);
    expect(out).not.toMatch(/[^\r]\n/);
  });
});
