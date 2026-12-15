import type { Contact, ContactInput, Phone } from "@/domain/contact";
import { deriveFields } from "@/domain/contactList";
import { uuidv7 } from "@/domain/id";
import { toE164 } from "@/domain/phone";
import { db, type ContactsDb } from "./db";

/**
 * Every write of a contact goes through here (ADR 0002): validate, derive the index fields, stamp `updatedAt`,
 * mark `dirty` for the sync service. A delete is a tombstone, so it can be undone and synced.
 */

export async function createContact(
  input: ContactInput,
  region: string,
  database: ContactsDb = db,
  now = Date.now(),
): Promise<Contact> {
  const { contactInputSchema } = await import("@/domain/schema");
  const fields = contactInputSchema.parse(input);
  const contact: Contact = {
    ...fields,
    ...deriveFields(fields, region),
    id: uuidv7(now),
    favorite: fields.favorite ? 1 : 0,
    createdAt: now,
    updatedAt: now,
    dirty: 1,
  };
  await database.contacts.add(contact);
  return contact;
}

export async function updateContact(
  id: string,
  input: ContactInput,
  region: string,
  database: ContactsDb = db,
  now = Date.now(),
): Promise<Contact> {
  const existing = await database.contacts.get(id);
  if (!existing) throw new Error(`contact ${id} not found`);
  const { contactInputSchema } = await import("@/domain/schema");
  const fields = contactInputSchema.parse(input);
  // re-normalise only what the user typed: a stored E.164 of an unchanged number stays
  const contact: Contact = {
    ...fields,
    ...deriveFields({ ...fields, phones: fields.phones.map(({ e164: _e164, ...p }) => p) }, region),
    id,
    favorite: fields.favorite ? 1 : 0,
    createdAt: existing.createdAt,
    updatedAt: now,
    dirty: 1,
  };
  await database.contacts.put(contact);
  return contact;
}

export async function setFavorite(
  id: string,
  favorite: boolean,
  database: ContactsDb = db,
  now = Date.now(),
): Promise<void> {
  await database.contacts.update(id, { favorite: favorite ? 1 : 0, updatedAt: now, dirty: 1 });
}

/** Sets or clears (undefined) the keep-in-touch cadence of a contact. */
export async function setCadence(
  id: string,
  cadenceDays: number | undefined,
  database: ContactsDb = db,
  now = Date.now(),
): Promise<void> {
  await database.contacts
    .where("id")
    .equals(id)
    .modify((c) => {
      if (cadenceDays) c.cadenceDays = cadenceDays;
      else delete c.cadenceDays;
      c.updatedAt = now;
      c.dirty = 1;
    });
}

/** Marks the contacts deleted; returns the ids so the caller can offer an undo. */
export async function deleteContacts(
  ids: readonly string[],
  database: ContactsDb = db,
  now = Date.now(),
): Promise<string[]> {
  await database.contacts
    .where("id")
    .anyOf(ids)
    .modify({ deletedAt: now, updatedAt: now, dirty: 1 });
  return [...ids];
}

export async function restoreContacts(
  ids: readonly string[],
  database: ContactsDb = db,
  now = Date.now(),
): Promise<void> {
  await database.contacts
    .where("id")
    .anyOf(ids)
    .modify((c) => {
      delete c.deletedAt;
      c.updatedAt = now;
      c.dirty = 1;
    });
}

/** Live contacts only (no tombstones). */
export function liveContacts(database: ContactsDb = db): Promise<Contact[]> {
  return database.contacts.filter((c) => c.deletedAt === undefined).toArray();
}

/**
 * After the default region changes, numbers typed without a country code are read again in the new region
 * (ADR 0005). Numbers with `+` or `00` keep their E.164.
 */
export async function renormalizePhones(
  region: string,
  database: ContactsDb = db,
  now = Date.now(),
): Promise<number> {
  let changed = 0;
  await database.contacts.toCollection().modify((c) => {
    const phones: Phone[] = c.phones.map((p) => {
      if (/^\s*(\+|00)/.test(p.raw)) return p;
      const e164 = toE164(p.raw, region);
      if (e164 === p.e164) return p;
      const { e164: _old, ...rest } = p;
      return e164 ? { ...rest, e164 } : rest;
    });
    if (phones.every((p, i) => p === c.phones[i])) return;
    changed++;
    c.phones = phones;
    c.phonesE164 = [...new Set(phones.flatMap((p) => (p.e164 ? [p.e164] : [])))];
    c.updatedAt = now;
    c.dirty = 1;
  });
  return changed;
}
