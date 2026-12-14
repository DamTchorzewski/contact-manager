import { describe, expect, it } from "vitest";
import { fileKind } from "./files";

describe("fileKind", () => {
  it("knows the formats by extension or content", () => {
    expect(fileKind("contacts.VCF", "")).toBe("vcard");
    expect(fileKind("export", "BEGIN:VCARD\r\nVERSION:3.0")).toBe("vcard");
    expect(fileKind("backup.json", "{}")).toBe("backup");
    expect(fileKind("google.csv", "Name,Phone")).toBe("csv");
    expect(fileKind("photo.png", "\u0089PNG")).toBeNull();
  });
});
