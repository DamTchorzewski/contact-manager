import type { Contact } from "@/domain/contact";
import { removeOrphanAvatars } from "./avatars";
import { db, type ContactsDb } from "./db";

/** A deleted contact stays in the trash this long, then it is removed for good. */
export const TRASH_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Deleted contacts, newest first. */
export async function trashedContacts(database: ContactsDb = db): Promise<Contact[]> {
  const list = await database.contacts.filter((c) => c.deletedAt !== undefined).toArray();
  return list.sort((a, b) => (b.deletedAt ?? 0) - (a.deletedAt ?? 0));
}

/** The day a trashed contact will be removed. */
export function purgeDate(c: Pick<Contact, "deletedAt">): number {
  return (c.deletedAt ?? 0) + TRASH_DAYS * DAY_MS;
}

/**
 * Removes trashed contacts for good, with their photos. Their interaction log becomes tombstones, so a synced
 * account drops it too; the tombstones go after the trash period.
 */
export async function deleteForever(
  ids: readonly string[],
  database: ContactsDb = db,
  now = Date.now(),
): Promise<void> {
  await database.transaction("rw", database.contacts, database.interactions, async () => {
    await database.contacts.bulkDelete([...ids]);
    await database.interactions
      .where("contactId")
      .anyOf([...ids])
      .filter((i) => i.deletedAt === undefined)
      .modify({ deletedAt: now, updatedAt: now, dirty: 1 });
  });
  await removeOrphanAvatars(database);
}

/** Run on every start: empties what has been in the trash for more than 30 days. */
export async function purgeTrash(database: ContactsDb = db, now = Date.now()): Promise<number> {
  const cutoff = now - TRASH_DAYS * DAY_MS;
  const old = await database.contacts
    .filter((c) => c.deletedAt !== undefined && c.deletedAt < cutoff)
    .primaryKeys();
  if (old.length) await deleteForever(old, database, now);
  // interaction tombstones that had time to sync
  await database.interactions
    .filter((i) => i.deletedAt !== undefined && i.deletedAt < cutoff && i.dirty === 0)
    .delete();
  return old.length;
}
