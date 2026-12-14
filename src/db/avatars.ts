import { uuidv7 } from "@/domain/id";
import { db, type ContactsDb } from "./db";

/** Stores a photo (already cropped and compressed) and returns its id for `contact.avatarId`. */
export async function saveAvatar(
  blob: Blob,
  database: ContactsDb = db,
  now = Date.now(),
): Promise<string> {
  const id = uuidv7(now);
  await database.avatars.add({ id, blob, updatedAt: now, dirty: 1 });
  return id;
}

/** Removes photos no live or trashed contact points at any more (after an edit or a purge). */
export async function removeOrphanAvatars(database: ContactsDb = db): Promise<number> {
  const used = new Set<string>();
  await database.contacts.each((c) => {
    if (c.avatarId) used.add(c.avatarId);
  });
  const orphans = (await database.avatars.toCollection().primaryKeys()).filter(
    (id) => !used.has(id),
  );
  await database.avatars.bulkDelete(orphans);
  return orphans.length;
}
