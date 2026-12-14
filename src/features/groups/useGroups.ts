import { useLiveQuery } from "dexie-react-hooks";
import { useTranslation } from "react-i18next";
import type { Group } from "@/db/db";
import { liveGroups } from "@/db/groups";

/** Live groups sorted by name; undefined while the first read runs. */
export function useGroups(): Group[] | undefined {
  const { i18n } = useTranslation();
  return useLiveQuery(() => liveGroups(undefined, i18n.language), [i18n.language]);
}
