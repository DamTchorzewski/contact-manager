import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { saveAvatar } from "./avatars";
import { createContact, deleteContacts } from "./contacts";
import { createDb } from "./db";
import { createGroup, deleteGroup, setMembership } from "./groups";
import { purgeTrash, trashedContacts } from "./trash";

const database = createDb("trash-test");
const DAY = 24 * 60 * 60 * 1000;
beforeEach(async () => {
  await Promise.all([database.contacts.clear(), database.avatars.clear(), database.groups.clear()]);
});
afterAll(() => {
  database.close();
});

describe("trash", () => {
  it("keeps a deleted contact for 30 days, then removes it with its photo", async () => {
    const avatarId = await saveAvatar(new Blob(["x"]), database);
    const old = await createContact({ firstName: "Old", avatarId }, "PL", database);
    const recent = await createContact({ firstName: "Recent" }, "PL", database);
    const t0 = Date.UTC(2026, 0, 1);
    await deleteContacts([old.id], database, t0);
    await deleteContacts([recent.id], database, t0 + 20 * DAY);

    expect(await purgeTrash(database, t0 + 29 * DAY)).toBe(0);
    expect(await purgeTrash(database, t0 + 31 * DAY)).toBe(1);
    expect((await trashedContacts(database)).map((c) => c.firstName)).toEqual(["Recent"]);
    expect(await database.avatars.count()).toBe(0);
  });
});

describe("groups", () => {
  it("adds members and takes the group off them when it is deleted", async () => {
    const g = await createGroup("Family", "moss", database);
    const c = await createContact({ firstName: "Ada" }, "PL", database);
    await setMembership(c.id, g.id, true, database);
    expect((await database.contacts.get(c.id))?.groupIds).toEqual([g.id]);
    await deleteGroup(g.id, database);
    expect((await database.contacts.get(c.id))?.groupIds).toEqual([]);
    expect((await database.groups.get(g.id))?.deletedAt).toBeTypeOf("number");
  });
});
