import { Bell, Cake, CalendarPlus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import type { Settings } from "@/db/settings";
import { birthdaysIcs, type BirthdayBucket } from "@/domain/birthdays";
import { download } from "@/lib/download";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { settingChanged } from "@/store/settingsSlice";
import { BirthdayList } from "./BirthdayList";
import { checkBirthdayReminders, notificationsSupported } from "./reminders";
import { useUpcoming } from "./useUpcoming";

const buckets: BirthdayBucket[] = ["today", "week", "month", "later"];

/** `/birthdays`: everyone's next birthday by how soon it is, the reminder settings and the calendar file. */
export function BirthdaysPage() {
  const { t } = useTranslation();
  const upcoming = useUpcoming();

  return (
    <>
      <PageHeader title={t("birthdays.title")}>
        {upcoming?.length ? (
          <Button
            onClick={() =>
              download(
                "birthdays.ics",
                birthdaysIcs(
                  upcoming.map((b) => b.contact),
                  (name) => t("birthdays.eventTitle", { name }),
                ),
                "text/calendar",
              )
            }
          >
            <CalendarPlus aria-hidden="true" className="size-4" />
            {t("birthdays.ics")}
          </Button>
        ) : null}
      </PageHeader>
      {upcoming === undefined ? null : upcoming.length === 0 ? (
        <EmptyState
          title={t("birthdays.emptyTitle")}
          body={t("birthdays.emptyBody")}
          icon={<Cake className="size-7" />}
        />
      ) : (
        <div className="grid max-w-2xl gap-6">
          {buckets.map((bucket) => {
            const items = upcoming.filter((b) => b.bucket === bucket);
            if (!items.length) return null;
            return (
              <section key={bucket} aria-labelledby={`bucket-${bucket}`}>
                <h2
                  id={`bucket-${bucket}`}
                  className="border-b border-line pb-1 text-sm font-semibold tracking-wide text-muted uppercase"
                >
                  {t(`birthdays.bucket.${bucket}`)}
                </h2>
                <BirthdayList items={items} />
              </section>
            );
          })}
          <Reminders />
        </div>
      )}
    </>
  );
}

function Reminders() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const { birthdayNotifications, remindDaysBefore } = useAppSelector((s) => s.settings);
  const supported = notificationsSupported();
  const [permission, setPermission] = useState(supported ? Notification.permission : "denied");
  const change = (patch: Partial<Settings>) => dispatch(settingChanged(patch));

  const toggle = async (on: boolean) => {
    if (on && permission !== "granted") {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result !== "granted") return;
    }
    change({ birthdayNotifications: on });
    if (on) void checkBirthdayReminders();
  };

  return (
    <section
      aria-labelledby="reminders"
      className="grid gap-3 rounded-2xl border border-line bg-card p-5"
    >
      <h2 id="reminders" className="flex items-center gap-2 text-lg font-semibold">
        <Bell aria-hidden="true" className="size-4.5" />
        {t("birthdays.remindersTitle")}
      </h2>
      <p className="text-sm text-muted">{t("birthdays.remindersBody")}</p>
      {!supported ? (
        <p className="text-sm">{t("birthdays.notSupported")}</p>
      ) : (
        <>
          <label className="flex items-center gap-2 font-medium">
            <input
              type="checkbox"
              checked={birthdayNotifications && permission === "granted"}
              disabled={permission === "denied"}
              onChange={(e) => void toggle(e.target.checked)}
              className="size-4 accent-accent"
            />
            {t("birthdays.notify")}
          </label>
          {permission === "denied" ? (
            <p className="text-sm text-danger">{t("birthdays.blocked")}</p>
          ) : null}
          <label className="grid gap-1 text-sm font-medium sm:w-64">
            {t("birthdays.daysBefore")}
            <select
              value={remindDaysBefore}
              onChange={(e) =>
                change({ remindDaysBefore: Number(e.target.value) as Settings["remindDaysBefore"] })
              }
              className="rounded-lg border border-line bg-paper px-3 py-2"
            >
              {([0, 1, 3, 7] as const).map((n) => (
                <option key={n} value={n}>
                  {n === 0 ? t("birthdays.onTheDay") : t("birthdays.daysBeforeN", { count: n })}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
    </section>
  );
}
