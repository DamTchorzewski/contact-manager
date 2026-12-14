import { useMemo } from "react";
import { localToday, upcomingBirthdays, type UpcomingBirthday } from "@/domain/birthdays";
import { useContacts } from "@/features/contacts/useContacts";

/** Upcoming birthdays of the live contacts; undefined while loading. Today is read once per render. */
export function useUpcoming(): UpcomingBirthday[] | undefined {
  const contacts = useContacts();
  const key = JSON.stringify(localToday());
  return useMemo(
    () =>
      contacts
        ? upcomingBirthdays(contacts, JSON.parse(key) as ReturnType<typeof localToday>)
        : undefined,
    [contacts, key],
  );
}
