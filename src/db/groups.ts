import { uuidv7 } from "@/domain/id";
import { db, type ContactsDb, type Group } from "./db";

/** The colours a group can take. */
export const groupColors = ["clay", "moss", "sky", "honey", "plum", "teal"] as const; // keys of components/tints.ts
export type GroupColor = (typeof groupColors)[number];

export async function createGroup(
  name: string,
  color: string = groupColors[0],
  database: ContactsDb = db,
  now = Date.now(),
): Promise<Group> {
  const group: Group = {
    id: uuidv7(now),
    name: name.trim().slice(0, 60),
    color,
    createdAt: now,
    updatedAt: now,
    dirty: 1,
  };
  await database.groups.add(group);
  return group;
}

export async function updateGroup(
  id: string,
  patch: Partial<Pick<Group, "name" | "color">>,
  database: ContactsDb = db,
  now = Date.now(),
): Promise<void> {
  const clean = { ...patch, ...(patch.name ? { name: patch.name.trim().slice(0, 60) } : {}) };
  await database.groups.update(id, { ...clean, updatedAt: now, dirty: 1 });
}

/** Tombstones the group and takes it off every contact; the contacts stay. */
export async function deleteGroup(
  id: string,
  database: ContactsDb = db,
  now = Date.now(),
): Promise<void> {
  await database.transaction("rw", database.groups, database.contacts, async () => {
    await database.groups.update(id, { deletedAt: now, updatedAt: now, dirty: 1 });
    await database.contacts
      .where("groupIds")
      .equals(id)
      .modify((c) => {
        c.groupIds = c.groupIds.filter((g) => g !== id);
        c.updatedAt = now;
        c.dirty = 1;
      });
  });
}

/** Adds or removes one contact from a group. */
export async function setMembership(
  contactId: string,
  groupId: string,
  member: boolean,
  database: ContactsDb = db,
  now = Date.now(),
): Promise<void> {
  await database.contacts
    .where("id")
    .equals(contactId)
    .modify((c) => {
      const has = c.groupIds.includes(groupId);
      if (has === member) return;
      c.groupIds = member ? [...c.groupIds, groupId] : c.groupIds.filter((g) => g !== groupId);
      c.updatedAt = now;
      c.dirty = 1;
    });
}

/** Live groups sorted by name. */
export async function liveGroups(database: ContactsDb = db, locale = "en"): Promise<Group[]> {
  const groups = await database.groups.filter((g) => g.deletedAt === undefined).toArray();
  const collator = new Intl.Collator(locale, { sensitivity: "base" });
  return groups.sort((a, b) => collator.compare(a.name, b.name));
}
