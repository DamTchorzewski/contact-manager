import { brand } from "@/lib/brand";
import { daysInMonth, displayName, type Birthday, type Contact } from "./contact";

/** A calendar day, without time and time zone: the user's local "today". */
export interface Day {
  year: number;
  month: number;
  day: number;
}

export type BirthdayBucket = "today" | "week" | "month" | "later";

export interface UpcomingBirthday {
  contact: Contact;
  /** The next day it is celebrated (29 February is kept on 28 February in other years). */
  date: Day;
  inDays: number;
  /** The age on that day, when the birth year is known. */
  turns?: number;
  bucket: BirthdayBucket;
}

export function localToday(now = new Date()): Day {
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}

const toUtc = (d: Day) => Date.UTC(d.year, d.month - 1, d.day);
const DAY_MS = 24 * 60 * 60 * 1000;

/** The day of a birthday in a given year. */
export function birthdayIn(b: Birthday, year: number): Day {
  return { year, month: b.month, day: Math.min(b.day, daysInMonth(b.month, year)) };
}

export function nextBirthday(b: Birthday, today: Day): Day {
  const thisYear = birthdayIn(b, today.year);
  return toUtc(thisYear) >= toUtc(today) ? thisYear : birthdayIn(b, today.year + 1);
}

/** Today, the next 7 days, the next 31 days, later. */
export function bucketOf(inDays: number): BirthdayBucket {
  if (inDays === 0) return "today";
  if (inDays <= 7) return "week";
  if (inDays <= 31) return "month";
  return "later";
}

/** Every live contact with a birthday, soonest first. */
export function upcomingBirthdays(contacts: readonly Contact[], today: Day): UpcomingBirthday[] {
  return contacts
    .flatMap((contact) => {
      const b = contact.birthday;
      if (!b || contact.deletedAt !== undefined) return [];
      const date = nextBirthday(b, today);
      const inDays = Math.round((toUtc(date) - toUtc(today)) / DAY_MS);
      return [
        {
          contact,
          date,
          inDays,
          ...(b.year && b.year <= date.year ? { turns: date.year - b.year } : {}),
          bucket: bucketOf(inDays),
        },
      ];
    })
    .sort(
      (a, b) => a.inDays - b.inDays || displayName(a.contact).localeCompare(displayName(b.contact)),
    );
}

const pad = (n: number, w = 2) => String(n).padStart(w, "0");

function icsText(s: string): string {
  return s
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/[,;]/g, (c) => `\\${c}`);
}

/**
 * An iCalendar file with one yearly all-day event per birthday, for Google Calendar, Apple Calendar or Outlook.
 * 29 February repeats on the last day of February, so the event shows in every year.
 */
export function birthdaysIcs(
  contacts: readonly Contact[],
  title: (name: string) => string,
  now = new Date(),
): string {
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//DamReboot//${brand.name}//EN`,
    "CALSCALE:GREGORIAN",
  ];
  for (const c of contacts) {
    const b = c.birthday;
    if (!b || c.deletedAt !== undefined) continue;
    const year = b.year ?? 2000;
    const leapDay = b.month === 2 && b.day === 29;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${c.id}-birthday@contact-manager`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${pad(year, 4)}${pad(b.month)}${pad(b.day)}`,
      leapDay ? "RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1" : "RRULE:FREQ=YEARLY",
      `SUMMARY:${icsText(title(displayName(c)))}`,
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}
