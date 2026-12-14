import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  createContact,
  deleteContacts,
  liveContacts,
  renormalizePhones,
  restoreContacts,
  setFavorite,
  updateContact,
} from "./contacts";
import { createDb } from "./db";

const database = createDb("contacts-test");
beforeEach(async () => {
  await database.contacts.clear();
});
afterAll(() => {
  database.close();
});

describe("contacts repository", () => {
  it("creates a contact with derived fields and a dirty flag", async () => {
    const c = await createContact(
      { firstName: "Ada", phones: [{ raw: "600 100 200", type: "mobile" }] },
      "PL",
      database,
      1000,
    );
    const stored = await database.contacts.get(c.id);
    expect(stored).toMatchObject({ phonesE164: ["+48600100200"], dirty: 1, createdAt: 1000 });
    expect(await database.contacts.where("phonesE164").equals("+48600100200").count()).toBe(1);
  });

  it("updates, keeps the creation time and re-normalises edited numbers", async () => {
    const c = await createContact({ firstName: "Ada" }, "PL", database, 1000);
    const u = await updateContact(
      c.id,
      {
        firstName: "Ada",
        lastName: "Lovelace",
        phones: [{ raw: "+44 20 7946 0958", type: "work" }],
      },
      "PL",
      database,
      2000,
    );
    expect(u).toMatchObject({ createdAt: 1000, updatedAt: 2000, phonesE164: ["+442079460958"] });
  });

  it("deletes as a tombstone and restores", async () => {
    const c = await createContact({ firstName: "Ada" }, "PL", database);
    await deleteContacts([c.id], database, 5000);
    expect(await liveContacts(database)).toHaveLength(0);
    expect((await database.contacts.get(c.id))?.deletedAt).toBe(5000);
    await restoreContacts([c.id], database);
    expect(await liveContacts(database)).toHaveLength(1);
  });

  it("toggles the favourite as an indexable number", async () => {
    const c = await createContact({ firstName: "Ada" }, "PL", database);
    await setFavorite(c.id, true, database);
    expect(await database.contacts.where("favorite").equals(1).count()).toBe(1);
  });

  it("reads local numbers again after the region changes", async () => {
    await createContact(
      {
        firstName: "Hans",
        phones: [
          { raw: "030 1234567", type: "work" },
          { raw: "+48 600 100 200", type: "mobile" },
        ],
      },
      "PL",
      database,
    );
    expect(await renormalizePhones("DE", database)).toBe(1);
    const [hans] = await liveContacts(database);
    expect(hans?.phonesE164).toEqual(["+49301234567", "+48600100200"]);
  });
});
