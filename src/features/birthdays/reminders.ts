import i18n from "@/app/i18n";
import { liveContacts } from "@/db/contacts";
import { db } from "@/db/db";
import { loadSettings } from "@/db/settings";
import { localToday, upcomingBirthdays, type Day } from "@/domain/birthdays";
import { displayName } from "@/domain/contact";

const META_KEY = "birthdayNotifiedOn";

const dayKey = (d: Day) =>
  `${d.year}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;

/** Whether this browser can show system notifications at all. */
export function notificationsSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

export async function showNotification(title: string, body: string, tag: string): Promise<void> {
  const options = { body, tag, icon: "/icon-192.png" };
  // on phones only a service worker may show a notification
  const reg =
    "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
  if (reg) await reg.showNotification(title, options);
  else new Notification(title, options);
}

/**
 * Shows today's birthday notifications once a day, while the app is open: on the day and N days before, when the
 * user turned them on and the browser allows them. Nothing leaves the device.
 */
export async function checkBirthdayReminders(now = new Date()): Promise<number> {
  if (!notificationsSupported() || Notification.permission !== "granted") return 0;
  const settings = await loadSettings();
  if (!settings.birthdayNotifications) return 0;
  const today = localToday(now);
  if ((await db.meta.get(META_KEY))?.value === dayKey(today)) return 0;
  const due = upcomingBirthdays(await liveContacts(), today).filter(
    (b) =>
      b.inDays === 0 || (settings.remindDaysBefore > 0 && b.inDays === settings.remindDaysBefore),
  );
  for (const b of due) {
    const name = displayName(b.contact);
    const title =
      b.inDays === 0
        ? i18n.t("birthdays.notifyToday", { name })
        : i18n.t("birthdays.notifySoon", { name, count: b.inDays });
    const body = b.turns ? i18n.t("birthdays.turns", { count: b.turns }) : "";
    try {
      await showNotification(title, body, `birthday-${b.contact.id}-${dayKey(b.date)}`);
    } catch {
      // the permission was taken back in the browser settings: the in-app widget still shows the birthday
      return 0;
    }
  }
  await db.meta.put({ key: META_KEY, value: dayKey(today) });
  return due.length;
}
