import { useMemo } from "react";
import type { Contact } from "@/domain/contact";
import { cadenceStatus, lastInteractionByContact, type CadenceStatus } from "@/domain/interaction";
import { useContacts } from "@/features/contacts/useContacts";
import { today, useAllInteractions } from "./useInteractions";

export interface KeepInTouchRow {
  contact: Contact;
  status: CadenceStatus;
  lastOn: string | undefined;
}

/** Contacts with a cadence, the most overdue first; undefined while loading. */
export function useKeepInTouch(): KeepInTouchRow[] | undefined {
  const contacts = useContacts();
  const interactions = useAllInteractions();
  return useMemo(() => {
    if (!contacts || !interactions) return undefined;
    const last = lastInteractionByContact(interactions);
    const day = today();
    return contacts
      .flatMap((contact) => {
        const lastOn = last.get(contact.id);
        const status = cadenceStatus(contact, lastOn, day);
        return status ? [{ contact, status, lastOn }] : [];
      })
      .sort((a, b) => a.status.daysLeft - b.status.daysLeft);
  }, [contacts, interactions]);
}
