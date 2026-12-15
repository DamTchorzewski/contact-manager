import { useLiveQuery } from "dexie-react-hooks";
import { interactionsOf, liveInteractions } from "@/db/interactions";
import { isoDay, sortTimeline, type Interaction } from "@/domain/interaction";

/** The timeline of one contact, newest first; undefined while loading. */
export function useTimeline(contactId: string | undefined): Interaction[] | undefined {
  return useLiveQuery(
    async () => (contactId ? sortTimeline(await interactionsOf(contactId)) : []),
    [contactId],
  );
}

/** Every live interaction, for the keep-in-touch list. */
export function useAllInteractions(): Interaction[] | undefined {
  return useLiveQuery(() => liveInteractions(), []);
}

/** Today as `YYYY-MM-DD` in the user's time zone. */
export function today(): string {
  return isoDay(new Date());
}
