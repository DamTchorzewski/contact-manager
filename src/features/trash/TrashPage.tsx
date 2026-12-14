import { useLiveQuery } from "dexie-react-hooks";
import { RotateCcw, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { restoreContacts } from "@/db/contacts";
import { deleteForever, purgeDate, TRASH_DAYS, trashedContacts } from "@/db/trash";
import { displayName } from "@/domain/contact";

/** `/trash`: deleted contacts wait here 30 days; restore one, remove one for good, or empty it all. */
export function TrashPage() {
  const { t, i18n } = useTranslation();
  const list = useLiveQuery(() => trashedContacts(), []);
  const date = new Intl.DateTimeFormat(i18n.language, { day: "numeric", month: "long" });

  return (
    <>
      <PageHeader title={t("trash.title")}>
        {list?.length ? (
          <Button
            variant="danger"
            onClick={() => {
              if (window.confirm(t("trash.emptyConfirm", { count: list.length })))
                void deleteForever(list.map((c) => c.id));
            }}
          >
            <Trash2 aria-hidden="true" className="size-4" />
            {t("trash.empty")}
          </Button>
        ) : null}
      </PageHeader>
      <p className="mb-4 max-w-2xl text-muted">{t("trash.body", { days: TRASH_DAYS })}</p>
      {list === undefined ? null : list.length === 0 ? (
        <EmptyState
          title={t("trash.emptyTitle")}
          body={t("trash.emptyBody")}
          icon={<Trash2 className="size-7" />}
        />
      ) : (
        <ul className="max-w-2xl divide-y divide-line rounded-2xl border border-line bg-card">
          {list.map((c) => {
            const name = displayName(c);
            return (
              <li key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <Avatar id={c.id} contact={c} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{name}</p>
                  <p className="text-sm text-muted">
                    {t("trash.until", { date: date.format(purgeDate(c)) })}
                  </p>
                </div>
                <Button
                  aria-label={t("trash.restoreOf", { name })}
                  onClick={() => void restoreContacts([c.id])}
                >
                  <RotateCcw aria-hidden="true" className="size-4" />
                  {t("trash.restore")}
                </Button>
                <Button
                  variant="ghost"
                  aria-label={t("trash.deleteOf", { name })}
                  onClick={() => void deleteForever([c.id])}
                >
                  {t("trash.deleteForever")}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
