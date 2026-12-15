import type { Interaction, InteractionInput } from "@/domain/interaction";
import { interactionInputSchema } from "@/domain/schema";
import { uuidv7 } from "@/domain/id";
import { db, type ContactsDb } from "./db";

/** Every write of an interaction goes through here: validate, stamp, mark dirty; a delete is a tombstone. */

export async function addInteraction(
  input: InteractionInput,
  database: ContactsDb = db,
  now = Date.now(),
): Promise<Interaction> {
  const fields = interactionInputSchema.parse(input);
  const item: Interaction = {
    ...fields,
    id: uuidv7(now),
    createdAt: now,
    updatedAt: now,
    dirty: 1,
  };
  await database.interactions.add(item);
  return item;
}

export async function updateInteraction(
  id: string,
  input: InteractionInput,
  database: ContactsDb = db,
  now = Date.now(),
): Promise<void> {
  const existing = await database.interactions.get(id);
  if (!existing) throw new Error(`interaction ${id} not found`);
  const fields = interactionInputSchema.parse(input);
  await database.interactions.put({ ...existing, ...fields, updatedAt: now, dirty: 1 });
}

export async function deleteInteraction(
  id: string,
  database: ContactsDb = db,
  now = Date.now(),
): Promise<void> {
  await database.interactions.update(id, { deletedAt: now, updatedAt: now, dirty: 1 });
}

export async function restoreInteraction(
  id: string,
  database: ContactsDb = db,
  now = Date.now(),
): Promise<void> {
  await database.interactions
    .where("id")
    .equals(id)
    .modify((i) => {
      delete i.deletedAt;
      i.updatedAt = now;
      i.dirty = 1;
    });
}

/** The live entries of one contact, in no particular order. */
export function interactionsOf(
  contactId: string,
  database: ContactsDb = db,
): Promise<Interaction[]> {
  return database.interactions
    .where("contactId")
    .equals(contactId)
    .filter((i) => i.deletedAt === undefined)
    .toArray();
}

/** Every live entry, for the keep-in-touch list. */
export function liveInteractions(database: ContactsDb = db): Promise<Interaction[]> {
  return database.interactions.filter((i) => i.deletedAt === undefined).toArray();
}
