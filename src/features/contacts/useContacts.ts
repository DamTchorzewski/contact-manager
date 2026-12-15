import { useLiveQuery } from "dexie-react-hooks";
import { useEffect } from "react";
import { db } from "@/db/db";
import { liveContacts } from "@/db/contacts";
import type { Contact } from "@/domain/contact";

/**
 * The last list read, shown on the first render of a page while its live query starts, so the list paints in the
 * same frame as the page instead of one frame later (performance.md: LCP). main.tsx fills it before the first render.
 */
let lastContacts: Contact[] | undefined;

export async function primeContacts(): Promise<void> {
  lastContacts = await liveContacts();
}

/** Every live contact, re-read whenever IndexedDB changes; undefined while the first read runs. */
export function useContacts(): Contact[] | undefined {
  const contacts = useLiveQuery(() => liveContacts(), [], lastContacts);
  useEffect(() => {
    if (contacts) lastContacts = contacts;
  }, [contacts]);
  return contacts;
}

/** One contact, or null when it does not exist or was deleted; undefined while loading. */
export function useContact(id: string | undefined): Contact | null | undefined {
  return useLiveQuery(async () => {
    if (!id) return null;
    const c = await db.contacts.get(id);
    return c && c.deletedAt === undefined ? c : null;
  }, [id]);
}
