import { Cake } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { displayName } from "@/domain/contact";
import { useUpcoming } from "./useUpcoming";

/** On top of the contact list: who has a birthday today, this week and this month. Hidden when nobody has. */
export function BirthdayWidget() {
  const { t } = useTranslation();
  const upcoming = useUpcoming();
  const soon = upcoming?.filter((b) => b.bucket !== "later") ?? [];
  if (!soon.length) return null;
  const rows = (["today", "week", "month"] as const)
    .map((bucket) => [bucket, soon.filter((b) => b.bucket === bucket)] as const)
    .filter(([, list]) => list.length);
  return (
    <section
      aria-labelledby="birthday-widget"
      className="mb-5 rounded-2xl border border-line bg-accent-soft/60 p-4"
    >
      <h2 id="birthday-widget" className="mb-2 flex items-center gap-2 font-semibold">
        <Cake aria-hidden="true" className="size-4.5 text-accent" />
        {t("birthdays.widgetTitle")}
      </h2>
      <dl className="grid gap-1.5 text-sm">
        {rows.map(([bucket, list]) => (
          <div key={bucket} className="flex flex-wrap gap-x-2">
            <dt className="font-semibold">{t(`birthdays.bucket.${bucket}`)}:</dt>
            <dd>
              {list.map((b, i) => (
                <span key={b.contact.id}>
                  {i ? ", " : ""}
                  <Link
                    to={`/contacts/${b.contact.id}`}
                    className="underline-offset-2 hover:underline"
                  >
                    {displayName(b.contact)}
                  </Link>
                  {b.turns && bucket === "today"
                    ? ` (${t("birthdays.turns", { count: b.turns })})`
                    : ""}
                </span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
      <Link
        to="/birthdays"
        className="mt-2 inline-block text-sm font-semibold text-accent hover:underline"
      >
        {t("birthdays.seeAll")}
      </Link>
    </section>
  );
}
