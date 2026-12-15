import { BellRing, HeartHandshake, History, Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { Avatar } from "@/components/Avatar";
import { Button, ButtonLink } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { saveSetting } from "@/db/settings";
import { displayName } from "@/domain/contact";
import type { Interaction } from "@/domain/interaction";
import { notificationsSupported } from "@/features/birthdays/reminders";
import { cn } from "@/lib/cn";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { settingChanged } from "@/store/settingsSlice";
import { CadenceRing } from "./CadenceRing";
import { InteractionDialog } from "./InteractionDialog";
import { checkKeepInTouchReminders } from "./reminders";
import { useKeepInTouch } from "./useKeepInTouch";

/** `/keep-in-touch`: everyone with a cadence, the most overdue first, with a quick "Log". */
export function KeepInTouchPage() {
  const { t } = useTranslation();
  const rows = useKeepInTouch();
  const [logFor, setLogFor] = useState<string | null>(null);
  const [editing, setEditing] = useState<Interaction | "new" | null>(null);
  if (!rows) return null;

  const overdue = rows.filter((r) => r.status.state === "overdue").length;
  return (
    <div className="max-w-3xl">
      <PageHeader title={t("keep.pageTitle")}>
        <ButtonLink to="/interactions" variant="ghost">
          <History aria-hidden="true" className="size-4" />
          {t("nav.log")}
        </ButtonLink>
      </PageHeader>
      <p className="-mt-2 mb-5 text-muted">
        {rows.length ? t("keep.summary", { count: rows.length, overdue }) : t("keep.intro")}
      </p>
      <Reminders />
      {rows.length === 0 ? (
        <EmptyState
          title={t("keep.emptyTitle")}
          body={t("keep.emptyBody")}
          icon={<HeartHandshake aria-hidden="true" className="size-6" />}
        />
      ) : (
        <ul className="grid gap-3">
          {rows.map(({ contact, status, lastOn }) => {
            const name = displayName(contact);
            return (
              <li
                key={contact.id}
                className={cn(
                  "flex flex-wrap items-center gap-4 rounded-3xl border bg-card p-4",
                  status.state === "overdue" ? "border-danger/50" : "border-line",
                )}
              >
                <div className="relative grid place-items-center">
                  <CadenceRing remaining={status.remaining} state={status.state} size={56} />
                  <span className="absolute">
                    <Avatar id={contact.id} contact={contact} />
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <Link to={`/contacts/${contact.id}`} className="font-semibold hover:underline">
                    {name}
                  </Link>
                  <p className="text-sm text-muted">
                    {t("keep.every", { count: status.cadenceDays })} ·{" "}
                    {lastOn ? t("keep.lastOn", { date: lastOn }) : t("keep.never")}
                  </p>
                  <p
                    className={cn(
                      "text-sm font-medium",
                      status.state === "overdue"
                        ? "text-danger"
                        : status.state === "soon"
                          ? "text-accent"
                          : "text-muted",
                    )}
                  >
                    {status.state === "overdue"
                      ? t("keep.overdue", { count: -status.daysLeft })
                      : status.daysLeft === 0
                        ? t("keep.dueToday")
                        : t("keep.daysLeft", { count: status.daysLeft })}
                  </p>
                </div>
                <Button
                  aria-label={t("keep.logFor", { name })}
                  onClick={() => {
                    setLogFor(contact.id);
                    setEditing("new");
                  }}
                >
                  <Plus aria-hidden="true" className="size-4" />
                  {t("timeline.log")}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      {logFor ? (
        <InteractionDialog
          contactId={logFor}
          editing={editing}
          onClose={() => {
            setEditing(null);
            setLogFor(null);
          }}
        />
      ) : null}
    </div>
  );
}

/** The opt-in for a daily system notification about who is due. */
function Reminders() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const on = useAppSelector((s) => s.settings.keepInTouchNotifications);
  const [blocked, setBlocked] = useState(
    notificationsSupported() && Notification.permission === "denied",
  );
  if (!notificationsSupported()) return null;
  return (
    <section
      aria-labelledby="keep-reminders"
      className="mb-5 flex flex-wrap items-center gap-3 rounded-3xl border border-line bg-card p-4"
    >
      <BellRing aria-hidden="true" className="size-5 text-accent" />
      <div className="min-w-0 flex-1">
        <h2 id="keep-reminders" className="font-semibold">
          {t("keep.remindersTitle")}
        </h2>
        <p className="text-sm text-muted">
          {blocked ? t("birthdays.blocked") : t("keep.remindersBody")}
        </p>
      </div>
      <label className="flex items-center gap-2 font-medium">
        <input
          type="checkbox"
          checked={on}
          className="size-4 accent-accent"
          onChange={(e) => {
            const want = e.target.checked;
            void (async () => {
              if (want && Notification.permission !== "granted") {
                const result = await Notification.requestPermission();
                if (result !== "granted") {
                  setBlocked(result === "denied");
                  return;
                }
              }
              await saveSetting("keepInTouchNotifications", want);
              dispatch(settingChanged({ keepInTouchNotifications: want }));
              if (want) void checkKeepInTouchReminders();
            })();
          }}
        />
        {t("keep.notify")}
      </label>
    </section>
  );
}
