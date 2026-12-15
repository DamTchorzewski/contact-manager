import { useLiveQuery } from "dexie-react-hooks";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import type { Group } from "@/db/db";
import { liveGroups } from "@/db/groups";

/** The last groups read, shown while a page's live query starts (like `useContacts`); filled by main.tsx. */
let lastGroups: Group[] | undefined;

export async function primeGroups(locale: string): Promise<void> {
  lastGroups = await liveGroups(undefined, locale);
}

/** Live groups sorted by name; undefined while the first read runs. */
export function useGroups(): Group[] | undefined {
  const { i18n } = useTranslation();
  const groups = useLiveQuery(
    () => liveGroups(undefined, i18n.language),
    [i18n.language],
    lastGroups,
  );
  useEffect(() => {
    if (groups) lastGroups = groups;
  }, [groups]);
  return groups;
}
