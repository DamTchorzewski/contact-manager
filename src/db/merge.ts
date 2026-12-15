import type { Contact, ContactFields } from "@/domain/contact";
import { deriveFields } from "@/domain/contactList";
import { db, type ContactsDb } from "./db";

/** What an undo of a merge needs: the kept contact as it was and the ids that went to the trash. */
export interface MergeUndo {
  before: Contact;
  removed: string[];
  /** Interactions moved to the kept contact, with the contact they came from. */
  moved: { id: string; from: string }[];
}

/**
 * Saves the merged fields on the kept contact, moves the others' interaction log to it and the others to the trash,
 * in one transaction.
 */
export async function mergeContacts(
  keepId: string,
  removeIds: readonly string[],
  fields: ContactFields,
  region: string,
  database: ContactsDb = db,
  now = Date.now(),
): Promise<MergeUndo> {
  return database.transaction("rw", database.contacts, database.interactions, async () => {
    const before = await database.contacts.get(keepId);
    if (!before) throw new Error(`contact ${keepId} not found`);
    await database.contacts.put({
      ...fields,
      ...deriveFields(fields, region),
      id: keepId,
      favorite: fields.favorite ? 1 : 0,
      createdAt: before.createdAt,
      updatedAt: now,
      dirty: 1,
    });
    await database.contacts
      .where("id")
      .anyOf([...removeIds])
      .modify({ deletedAt: now, updatedAt: now, dirty: 1 });
    const moved: MergeUndo["moved"] = [];
    await database.interactions
      .where("contactId")
      .anyOf([...removeIds])
      .modify((i) => {
        moved.push({ id: i.id, from: i.contactId });
        i.contactId = keepId;
        i.updatedAt = now;
        i.dirty = 1;
      });
    return { before, removed: [...removeIds], moved };
  });
}

/** Puts the kept contact back as it was and brings the merged ones back from the trash. */
export async function undoMerge(
  undo: MergeUndo,
  database: ContactsDb = db,
  now = Date.now(),
): Promise<void> {
  await database.transaction("rw", database.contacts, database.interactions, async () => {
    for (const m of undo.moved)
      await database.interactions.update(m.id, { contactId: m.from, updatedAt: now, dirty: 1 });
    await database.contacts.put({ ...undo.before, updatedAt: now, dirty: 1 });
    await database.contacts
      .where("id")
      .anyOf(undo.removed)
      .modify((c) => {
        delete c.deletedAt;
        c.updatedAt = now;
        c.dirty = 1;
      });
  });
}
