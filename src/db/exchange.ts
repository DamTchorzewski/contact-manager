import { z } from "@/lib/zod";
import type { Contact, ContactFields } from "@/domain/contact";
import { contactInputSchema, interactionInputSchema } from "@/domain/schema";
import { deriveFields } from "@/domain/contactList";
import { uuidv7 } from "@/domain/id";
import type { Interaction } from "@/domain/interaction";
import type { ImportedContact } from "@/domain/vcard/read";
import type { VCardSource } from "@/domain/vcard/write";
import { base64ToBlob, blobToBase64 } from "@/lib/download";
import { db, type ContactsDb, type Group } from "./db";
import { groupColors } from "./groups";

/** Adds imported contacts in one transaction: groups are matched by name or created, photos stored. */
export async function importContacts(
  imported: readonly ImportedContact[],
  region: string,
  database: ContactsDb = db,
  now = Date.now(),
): Promise<number> {
  return database.transaction(
    "rw",
    database.contacts,
    database.groups,
    database.avatars,
    async () => {
      const groups = await database.groups.filter((g) => g.deletedAt === undefined).toArray();
      const byName = new Map(groups.map((g) => [g.name.toLowerCase(), g.id]));
      const groupId = async (name: string) => {
        const key = name.toLowerCase();
        const known = byName.get(key);
        if (known) return known;
        const g: Group = {
          id: uuidv7(now),
          name: name.slice(0, 60),
          color: groupColors[byName.size % groupColors.length] ?? "clay",
          createdAt: now,
          updatedAt: now,
          dirty: 1,
        };
        await database.groups.add(g);
        byName.set(key, g.id);
        return g.id;
      };
      const contacts: Contact[] = [];
      for (const item of imported) {
        const groupIds = [...item.fields.groupIds];
        for (const name of item.groups) groupIds.push(await groupId(name));
        let avatarId: string | undefined;
        if (item.photo) {
          avatarId = uuidv7(now);
          const blob = new Blob([item.photo.bytes as BlobPart], { type: item.photo.type });
          await database.avatars.add({ id: avatarId, blob, updatedAt: now, dirty: 1 });
        }
        const fields: ContactFields = {
          ...item.fields,
          groupIds: [...new Set(groupIds)],
          avatarId,
        };
        contacts.push({
          ...fields,
          ...deriveFields(fields, region),
          id: uuidv7(now),
          favorite: fields.favorite ? 1 : 0,
          createdAt: now,
          updatedAt: now,
          dirty: 1,
        });
      }
      await database.contacts.bulkAdd(contacts);
      return contacts.length;
    },
  );
}

/** The cards of an export: the fields, the group names and the photo of each live contact. */
export async function vcardSources(
  contacts: readonly Contact[],
  database: ContactsDb = db,
): Promise<VCardSource[]> {
  const groups = new Map((await database.groups.toArray()).map((g) => [g.id, g]));
  const out: VCardSource[] = [];
  for (const c of contacts) {
    const avatar = c.avatarId ? await database.avatars.get(c.avatarId) : undefined;
    out.push({
      id: c.id,
      fields: toFields(c),
      groups: c.groupIds.flatMap((id) => {
        const g = groups.get(id);
        return g && g.deletedAt === undefined ? [g.name] : [];
      }),
      ...(avatar
        ? {
            photo: {
              base64: await blobToBase64(avatar.blob),
              type: avatar.blob.type || "image/jpeg",
            },
          }
        : {}),
    });
  }
  return out;
}

/** The user's fields of a stored contact, without identity and derived fields. */
export function toFields(c: Contact): ContactFields {
  const {
    id: _id,
    createdAt: _c,
    updatedAt: _u,
    deletedAt: _d,
    dirty: _dirty,
    phonesE164: _p,
    emailsLower: _e,
    birthdayKey: _b,
    sortKey: _s,
    favorite,
    ...rest
  } = c;
  return { ...rest, favorite: favorite === 1 };
}

/** A full backup: every contact (the trash too), group, photo and setting. */
export const backupSchema = z.object({
  app: z.literal("contact-manager"),
  format: z.literal(1),
  exportedAt: z.string(),
  contacts: z.array(z.record(z.string(), z.unknown())),
  groups: z.array(z.record(z.string(), z.unknown())),
  avatars: z.array(
    z.object({ id: z.string(), type: z.string(), base64: z.string(), updatedAt: z.number() }),
  ),
  settings: z.array(z.object({ key: z.string(), value: z.unknown() })),
  /** Added after the first release; an older backup has none. */
  interactions: z.array(z.record(z.string(), z.unknown())).default([]),
});
export type Backup = z.input<typeof backupSchema>;

export async function createBackup(database: ContactsDb = db, now = new Date()): Promise<Backup> {
  const avatars = await database.avatars.toArray();
  return {
    app: "contact-manager",
    format: 1,
    exportedAt: now.toISOString(),
    contacts: (await database.contacts.toArray()) as unknown as Record<string, unknown>[],
    groups: (await database.groups.toArray()) as unknown as Record<string, unknown>[],
    avatars: await Promise.all(
      avatars.map(async (a) => ({
        id: a.id,
        type: a.blob.type || "image/webp",
        base64: await blobToBase64(a.blob),
        updatedAt: a.updatedAt,
      })),
    ),
    settings: await database.settings.toArray(),
    interactions: (await database.interactions.toArray()) as unknown as Record<string, unknown>[],
  };
}

const storedContact = z.looseObject({
  id: z.string().min(1),
  createdAt: z.number(),
  updatedAt: z.number(),
  deletedAt: z.number().optional(),
});
const storedInteraction = interactionInputSchema.extend({
  id: z.string().min(1),
  createdAt: z.number(),
  updatedAt: z.number(),
  deletedAt: z.number().optional(),
});
const storedGroup = z.object({
  id: z.string().min(1),
  name: z.string().max(60),
  color: z.string().max(20),
  createdAt: z.number(),
  updatedAt: z.number(),
  deletedAt: z.number().optional(),
});

/**
 * Replaces everything on this device with a backup. Each contact is validated again and its derived fields rebuilt,
 * so a hand-edited or older file cannot break the database; everything is marked for sync.
 */
export async function restoreBackup(
  raw: unknown,
  region: string,
  database: ContactsDb = db,
): Promise<{ contacts: number; skipped: number }> {
  const backup = backupSchema.parse(raw);
  const contacts: Contact[] = [];
  let skipped = 0;
  for (const item of backup.contacts) {
    const meta = storedContact.safeParse(item);
    const fields = contactInputSchema.safeParse({
      ...item,
      favorite: item.favorite === 1 || item.favorite === true,
    });
    if (!meta.success || !fields.success) {
      skipped++;
      continue;
    }
    contacts.push({
      ...fields.data,
      ...deriveFields(fields.data, region),
      id: meta.data.id,
      favorite: fields.data.favorite ? 1 : 0,
      createdAt: meta.data.createdAt,
      updatedAt: meta.data.updatedAt,
      ...(meta.data.deletedAt ? { deletedAt: meta.data.deletedAt } : {}),
      dirty: 1,
    });
  }
  const groups = backup.groups.flatMap((g) => {
    const parsed = storedGroup.safeParse(g);
    return parsed.success ? [{ ...parsed.data, dirty: 1 as const }] : [];
  });
  const interactions: Interaction[] = backup.interactions.flatMap((i) => {
    const parsed = storedInteraction.safeParse(i);
    if (!parsed.success) return [];
    const { deletedAt, ...rest } = parsed.data;
    return [{ ...rest, ...(deletedAt ? { deletedAt } : {}), dirty: 1 as const }];
  });
  await database.transaction(
    "rw",
    [
      database.contacts,
      database.groups,
      database.avatars,
      database.settings,
      database.interactions,
    ],
    async () => {
      await Promise.all([
        database.contacts.clear(),
        database.groups.clear(),
        database.avatars.clear(),
        database.interactions.clear(),
      ]);
      await database.interactions.bulkAdd(interactions);
      await database.contacts.bulkAdd(contacts);
      await database.groups.bulkAdd(groups);
      await database.avatars.bulkAdd(
        backup.avatars.map((a) => ({
          id: a.id,
          blob: base64ToBlob(a.base64, a.type),
          updatedAt: a.updatedAt,
          dirty: 1 as const,
        })),
      );
      for (const s of backup.settings) await database.settings.put(s);
    },
  );
  return { contacts: contacts.length, skipped };
}
