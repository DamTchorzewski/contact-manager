import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/db";
import { liveContacts } from "@/db/contacts";
import type { Contact } from "@/domain/contact";

/** Every live contact, re-read whenever IndexedDB changes; undefined while the first read runs. */
export function useContacts(): Contact[] | undefined {
  return useLiveQuery(() => liveContacts(), []);
}

/** One contact, or null when it does not exist or was deleted; undefined while loading. */
export function useContact(id: string | undefined): Contact | null | undefined {
  return useLiveQuery(async () => {
    if (!id) return null;
    const c = await db.contacts.get(id);
    return c && c.deletedAt === undefined ? c : null;
  }, [id]);
}
