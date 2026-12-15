import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { mergeFields } from "@/domain/duplicates";
import { createContact, deleteContacts } from "./contacts";
import { createDb } from "./db";
import { createBackup, restoreBackup, toFields } from "./exchange";
import {
  addInteraction,
  deleteInteraction,
  interactionsOf,
  liveInteractions,
  restoreInteraction,
  updateInteraction,
} from "./interactions";
import { mergeContacts, undoMerge } from "./merge";
import { purgeTrash } from "./trash";

const database = createDb("interactions-test");
beforeEach(async () => {
  await Promise.all([database.contacts.clear(), database.interactions.clear()]);
});
afterAll(() => {
  database.close();
});

const DAY = 24 * 60 * 60 * 1000;

describe("interactions", () => {
  it("adds, edits, deletes and restores an entry, marked for sync", async () => {
    const c = await createContact({ firstName: "Elena" }, "PL", database);
    const i = await addInteraction(
      { contactId: c.id, on: "2026-12-12", kind: "meeting", title: "Coffee" },
      database,
    );
    expect(i.dirty).toBe(1);
    await updateInteraction(i.id, { contactId: c.id, on: "2026-12-13", kind: "call" }, database);
    expect((await interactionsOf(c.id, database))[0]).toMatchObject({
      on: "2026-12-13",
      kind: "call",
    });
    await deleteInteraction(i.id, database);
    expect(await interactionsOf(c.id, database)).toEqual([]);
    await restoreInteraction(i.id, database);
    expect(await liveInteractions(database)).toHaveLength(1);
  });

  it("moves the log to the kept contact on a merge and back on undo", async () => {
    const a = await createContact({ firstName: "Elena" }, "PL", database);
    const b = await createContact({ firstName: "Elena", cadenceDays: 60 }, "PL", database);
    const i = await addInteraction({ contactId: b.id, on: "2026-10-14", kind: "call" }, database);
    const undo = await mergeContacts(
      a.id,
      [b.id],
      mergeFields([toFields(a), toFields(b)], {}, (f) => f),
      "PL",
      database,
    );
    expect((await database.interactions.get(i.id))?.contactId).toBe(a.id);
    await undoMerge(undo, database);
    expect((await database.interactions.get(i.id))?.contactId).toBe(b.id);
  });

  it("turns the log of a purged contact into tombstones, removed later once synced", async () => {
    const now = Date.UTC(2026, 11, 15);
    const c = await createContact({ firstName: "Old" }, "PL", database);
    const i = await addInteraction({ contactId: c.id, on: "2026-01-01", kind: "other" }, database);
    await deleteContacts([c.id], database, now - 31 * DAY);
    await purgeTrash(database, now);
    expect((await database.interactions.get(i.id))?.deletedAt).toBe(now);
    await database.interactions.update(i.id, { dirty: 0 });
    await purgeTrash(database, now + 31 * DAY);
    expect(await database.interactions.get(i.id)).toBeUndefined();
  });

  it("goes into the backup and comes back from it; an older backup without it still restores", async () => {
    const c = await createContact(
      { firstName: "Elena", cadenceDays: 30, metOn: "2026-08-22" },
      "PL",
      database,
    );
    await addInteraction({ contactId: c.id, on: "2026-08-22", kind: "intro" }, database);
    const backup = await createBackup(database);
    await database.interactions.clear();
    await restoreBackup(JSON.parse(JSON.stringify(backup)), "PL", database);
    expect(await liveInteractions(database)).toHaveLength(1);
    expect((await database.contacts.get(c.id))?.cadenceDays).toBe(30);

    const { interactions: _i, ...older } = backup;
    await restoreBackup(JSON.parse(JSON.stringify(older)), "PL", database);
    expect(await liveInteractions(database)).toEqual([]);
  });
});
