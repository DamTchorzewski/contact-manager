import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { Avatar } from "@/components/Avatar";
import type { UpcomingBirthday } from "@/domain/birthdays";
import { displayName } from "@/domain/contact";

/** "14 March · turns 36 · in 3 days" for each birthday. */
export function BirthdayList({ items }: { items: UpcomingBirthday[] }) {
  const { t, i18n } = useTranslation();
  const fmt = new Intl.DateTimeFormat(i18n.language, {
    day: "numeric",
    month: "long",
    weekday: "short",
    timeZone: "UTC",
  });
  return (
    <ul className="divide-y divide-line">
      {items.map((b) => (
        <li key={b.contact.id} className="flex items-center gap-3 py-2.5">
          <Avatar id={b.contact.id} contact={b.contact} />
          <div className="min-w-0 flex-1">
            <Link
              to={`/contacts/${b.contact.id}`}
              className="block truncate font-medium hover:text-accent"
            >
              {displayName(b.contact)}
            </Link>
            <p className="text-sm text-muted">
              {[
                fmt.format(Date.UTC(b.date.year, b.date.month - 1, b.date.day)),
                b.turns ? t("birthdays.turns", { count: b.turns }) : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <span className="shrink-0 text-sm font-semibold text-accent">
            {b.inDays === 0
              ? t("birthdays.todayShort")
              : t("birthdays.inDays", { count: b.inDays })}
          </span>
        </li>
      ))}
    </ul>
  );
}
