import { History, Pencil, Plus, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { deleteInteraction } from "@/db/interactions";
import { displayName, type Contact } from "@/domain/contact";
import type { Interaction } from "@/domain/interaction";
import { useAppDispatch } from "@/store/hooks";
import { toastShown } from "@/store/uiSlice";
import { kindIcons } from "./kindIcon";

/**
 * An interaction log, newest first, as a vertical timeline: one contact's (detail page), or everyone's with the
 * person named on each entry (`contacts`, the log page).
 */
export function Timeline({
  items,
  onAdd,
  onEdit,
  contacts,
}: {
  items: Interaction[];
  onAdd?: () => void;
  onEdit: (item: Interaction) => void;
  contacts?: ReadonlyMap<string, Contact>;
}) {
  const { t, i18n } = useTranslation();
  const dispatch = useAppDispatch();
  const date = new Intl.DateTimeFormat(i18n.language, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  return (
    <Card
      id="timeline"
      title={t("timeline.title")}
      icon={<History />}
      action={
        onAdd ? (
          <Button variant="ghost" onClick={onAdd}>
            <Plus aria-hidden="true" className="size-4" />
            {t("timeline.add")}
          </Button>
        ) : undefined
      }
    >
      {items.length === 0 ? (
        <p className="text-muted">{t("timeline.empty")}</p>
      ) : (
        <ol className="relative">
          {items.map((item, index) => {
            const Icon = kindIcons[item.kind];
            const last = index === items.length - 1;
            const person = contacts?.get(item.contactId);
            return (
              <li key={item.id} className="relative flex gap-4 pb-6 last:pb-0">
                {last ? null : (
                  <span
                    aria-hidden="true"
                    className="absolute top-10 bottom-0 left-[1.1875rem] w-px bg-line"
                  />
                )}
                <span
                  aria-hidden="true"
                  className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-sunken text-muted"
                >
                  <Icon className="size-4.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="font-sans font-semibold">
                      <time dateTime={item.on}>
                        {date.format(Date.parse(`${item.on}T00:00:00Z`))}
                      </time>
                      {item.title ? <span> · {item.title}</span> : null}
                    </h3>
                    <span className="rounded-md border border-line px-2 py-0.5 text-xs font-medium text-muted">
                      {t(`timeline.kinds.${item.kind}`)}
                    </span>
                  </div>
                  {person ? (
                    <Link
                      to={`/contacts/${person.id}`}
                      className="text-sm font-medium text-accent underline-offset-2 hover:underline"
                    >
                      {displayName(person)}
                    </Link>
                  ) : null}
                  {item.note ? (
                    <p className="mt-1 whitespace-pre-line text-muted">{item.note}</p>
                  ) : null}
                  <div className="mt-1 flex gap-1">
                    <Button
                      variant="ghost"
                      className="min-h-8 px-2 py-1 text-xs"
                      onClick={() => onEdit(item)}
                      aria-label={t("timeline.editOf", { date: item.on })}
                    >
                      <Pencil aria-hidden="true" className="size-3.5" />
                      {t("contacts.edit")}
                    </Button>
                    <Button
                      variant="ghost"
                      className="min-h-8 px-2 py-1 text-xs"
                      aria-label={t("timeline.deleteOf", { date: item.on })}
                      onClick={() => {
                        void deleteInteraction(item.id).then(() =>
                          dispatch(
                            toastShown({ message: "timeline.deleted", undoInteraction: item.id }),
                          ),
                        );
                      }}
                    >
                      <Trash2 aria-hidden="true" className="size-3.5" />
                      {t("contacts.delete")}
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}
