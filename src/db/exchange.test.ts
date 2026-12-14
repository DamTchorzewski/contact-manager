// @vitest-environment node
// Node, not jsdom: fake-indexeddb turns a jsdom Blob into a plain object, while a real browser keeps it.
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import google from "@/domain/vcard/fixtures/google.vcf?raw";
import { readVCards } from "@/domain/vcard/read";
import { writeVCards } from "@/domain/vcard/write";
import { createContact, deleteContacts, liveContacts } from "./contacts";
import { createDb } from "./db";
import { createBackup, importContacts, restoreBackup, vcardSources } from "./exchange";
import { createGroup } from "./groups";

const database = createDb("exchange-test");
beforeEach(async () => {
  await Promise.all([
    database.contacts.clear(),
    database.groups.clear(),
    database.avatars.clear(),
    database.settings.clear(),
  ]);
});
afterAll(() => {
  database.close();
});

describe("import and export", () => {
  it("imports a vCard with its photo and matches groups by name", async () => {
    const work = await createGroup("work", "sky", database);
    const n = await importContacts(readVCards(google).contacts, "PL", database);
    expect(n).toBe(1);
    const [c] = await liveContacts(database);
    expect(c?.groupIds).toEqual([work.id]);
    expect(c?.phonesE164).toEqual(["+33612345678"]);
    expect(await database.avatars.count()).toBe(1);

    const out = writeVCards(await vcardSources(await liveContacts(database), database));
    expect(out).toContain("CATEGORIES:work");
    expect(out).toContain("PHOTO;ENCODING=b;TYPE=PNG:");
  });
});

describe("backup", () => {
  it("restores everything, the trash too, and drops broken records", async () => {
    await createGroup("Family", "moss", database);
    await createContact({ firstName: "Ada", favorite: true }, "PL", database);
    const gone = await createContact({ firstName: "Bob" }, "PL", database);
    await deleteContacts([gone.id], database);
    await database.settings.put({ key: "region", value: "DE" });

    const backup = JSON.parse(JSON.stringify(await createBackup(database))) as Record<
      string,
      unknown
    >;
    (backup.contacts as unknown[]).push({ id: "x", firstName: "", createdAt: 1, updatedAt: 1 });
    await database.contacts.clear();

    const result = await restoreBackup(backup, "PL", database);
    expect(result).toEqual({ contacts: 2, skipped: 1 });
    expect((await liveContacts(database)).map((c) => [c.firstName, c.favorite])).toEqual([
      ["Ada", 1],
    ]);
    expect(await database.contacts.count()).toBe(2);
    expect(await database.groups.count()).toBe(1);
    expect((await database.settings.get("region"))?.value).toBe("DE");
  });

  it("refuses a file that is not a backup", async () => {
    await expect(restoreBackup({ hello: 1 }, "PL", database)).rejects.toThrow();
  });
});
