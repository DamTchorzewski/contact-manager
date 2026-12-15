import { Dexie, type EntityTable } from "dexie";
import type { Contact } from "@/domain/contact";
import type { Interaction } from "@/domain/interaction";

/** A label with a colour; a contact lists the ids of its groups. */
export interface Group {
  id: string;
  name: string;
  color: string;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
  dirty: 0 | 1;
}

/** A contact photo, kept apart from the contact so the list stays light (ADR 0002). */
export interface Avatar {
  id: string;
  blob: Blob;
  updatedAt: number;
  dirty: 0 | 1;
}

/** One setting per row: `{ key: "region", value: "PL" }`. */
export interface SettingRow {
  key: string;
  value: unknown;
}

/** Sync cursors and schema notes of the sync service (ADR 0004). */
export interface MetaRow {
  key: string;
  value: unknown;
}

export type ContactsDb = Dexie & {
  contacts: EntityTable<Contact, "id">;
  groups: EntityTable<Group, "id">;
  avatars: EntityTable<Avatar, "id">;
  interactions: EntityTable<Interaction, "id">;
  settings: EntityTable<SettingRow, "key">;
  meta: EntityTable<MetaRow, "key">;
};

export const DB_NAME = "contact-manager";

/** Opens (or creates) the database. A new schema is a new `version()` with an `upgrade`, never an edit of this one. */
export function createDb(name = DB_NAME): ContactsDb {
  const db = new Dexie(name) as ContactsDb;
  db.version(1).stores({
    contacts:
      "id, sortKey, [lastName+firstName], *phonesE164, *emailsLower, *groupIds, favorite, birthdayKey, updatedAt, dirty",
    groups: "id, name, updatedAt, dirty",
    avatars: "id, updatedAt, dirty",
    settings: "key",
    meta: "key",
  });
  // the interaction log (timeline) of each contact; contacts gain optional fields only, so no upgrade step
  db.version(2).stores({
    interactions: "id, contactId, on, updatedAt, dirty",
  });
  return db;
}

export const db = createDb();
