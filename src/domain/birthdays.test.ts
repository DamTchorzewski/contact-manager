import { describe, expect, it } from "vitest";
import type { Contact } from "./contact";
import { birthdaysIcs, bucketOf, nextBirthday, upcomingBirthdays } from "./birthdays";

function contact(id: string, birthday: Contact["birthday"], extra: Partial<Contact> = {}): Contact {
  return {
    id,
    firstName: id,
    lastName: "",
    phones: [],
    emails: [],
    addresses: [],
    socials: [],
    groupIds: [],
    favorite: 0,
    createdAt: 0,
    updatedAt: 0,
    dirty: 0,
    phonesE164: [],
    emailsLower: [],
    sortKey: id,
    ...(birthday ? { birthday } : {}),
    ...extra,
  };
}

describe("birthdays", () => {
  it("moves 29 February to the 28th in a common year and keeps it in a leap year", () => {
    expect(nextBirthday({ month: 2, day: 29 }, { year: 2027, month: 1, day: 10 })).toEqual({
      year: 2027,
      month: 2,
      day: 28,
    });
    expect(nextBirthday({ month: 2, day: 29 }, { year: 2028, month: 1, day: 10 }).day).toBe(29);
  });

  it("rolls over the end of the year", () => {
    expect(nextBirthday({ month: 1, day: 2 }, { year: 2026, month: 12, day: 30 })).toEqual({
      year: 2027,
      month: 1,
      day: 2,
    });
  });

  it("sorts the soonest first, with the age and the bucket, and skips the trash", () => {
    const today = { year: 2026, month: 12, day: 30 };
    const list = upcomingBirthdays(
      [
        contact("later", { month: 6, day: 1 }),
        contact("new-year", { year: 1990, month: 1, day: 2 }),
        contact("today", { year: 2000, month: 12, day: 30 }),
        contact("gone", { month: 12, day: 31 }, { deletedAt: 1 }),
        contact("none", undefined),
      ],
      today,
    );
    expect(list.map((b) => [b.contact.id, b.inDays, b.turns, b.bucket])).toEqual([
      ["today", 0, 26, "today"],
      ["new-year", 3, 37, "week"],
      ["later", 153, undefined, "later"],
    ]);
    expect([bucketOf(7), bucketOf(8), bucketOf(31), bucketOf(32)]).toEqual([
      "week",
      "month",
      "month",
      "later",
    ]);
  });

  it("writes a yearly all-day event per birthday", () => {
    const ics = birthdaysIcs(
      [contact("Ada", { year: 1815, month: 12, day: 10 }), contact("Leap", { month: 2, day: 29 })],
      (name) => `Birthday: ${name}`,
      new Date(Date.UTC(2026, 11, 14)),
    );
    expect(ics).toContain(
      "DTSTART;VALUE=DATE:18151210\r\nRRULE:FREQ=YEARLY\r\nSUMMARY:Birthday: Ada",
    );
    expect(ics).toContain(
      "DTSTART;VALUE=DATE:20000229\r\nRRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1",
    );
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
  });
});
