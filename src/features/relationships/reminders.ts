import i18n from "@/app/i18n";
import { liveContacts } from "@/db/contacts";
import { db } from "@/db/db";
import { liveInteractions } from "@/db/interactions";
import { loadSettings } from "@/db/settings";
import { displayName } from "@/domain/contact";
import { cadenceStatus, lastInteractionByContact } from "@/domain/interaction";
import { notificationsSupported, showNotification } from "@/features/birthdays/reminders";
import { today } from "./useInteractions";

const META_KEY = "keepInTouchNotifiedOn";

/**
 * Once a day, while the app is open: one system notification listing who is due today or overdue by their
 * keep-in-touch cadence, when the user turned it on and the browser allows it. Nothing leaves the device.
 */
export async function checkKeepInTouchReminders(day = today()): Promise<number> {
  if (!notificationsSupported() || Notification.permission !== "granted") return 0;
  const settings = await loadSettings();
  if (!settings.keepInTouchNotifications) return 0;
  if ((await db.meta.get(META_KEY))?.value === day) return 0;
  const last = lastInteractionByContact(await liveInteractions());
  const due = (await liveContacts()).filter(
    (c) => (cadenceStatus(c, last.get(c.id), day)?.daysLeft ?? 1) <= 0,
  );
  if (due.length) {
    const names = due.slice(0, 4).map(displayName).join(", ");
    try {
      await showNotification(
        i18n.t("keep.notifyTitle", { count: due.length }),
        due.length > 4 ? `${names}…` : names,
        `keep-in-touch-${day}`,
      );
    } catch {
      return 0;
    }
  }
  await db.meta.put({ key: META_KEY, value: day });
  return due.length;
}
