import { Cake, Hash } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";
import { Avatar } from "@/components/Avatar";
import { displayName } from "@/domain/contact";
import { useUpcoming } from "@/features/birthdays/useUpcoming";
import { useContacts } from "@/features/contacts/useContacts";
import { useGroups } from "@/features/groups/useGroups";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { groupFilterChanged } from "@/store/uiSlice";
import { cn } from "@/lib/cn";

/** Under the rail's navigation on wide screens: the groups as quick filters, then the next two birthdays. */
export function SidebarPanel() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const activeGroup = useAppSelector((s) => s.ui.groupId);
  const groups = useGroups();
  const contacts = useContacts();
  const upcoming = useUpcoming();

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of contacts ?? []) for (const g of c.groupIds) map.set(g, (map.get(g) ?? 0) + 1);
    return map;
  }, [contacts]);
  const next = upcoming?.slice(0, 2) ?? [];

  return (
    <>
      {groups?.length ? (
        <section aria-labelledby="rail-groups" className="grid gap-1">
          <h2 id="rail-groups" className="px-3 text-sm font-medium text-muted">
            {t("rail.groups")}
          </h2>
          <ul className="grid gap-0.5">
            {groups.map((g) => (
              <li key={g.id}>
                <button
                  type="button"
                  aria-pressed={activeGroup === g.id}
                  onClick={() => {
                    dispatch(groupFilterChanged(activeGroup === g.id ? null : g.id));
                    void navigate("/contacts");
                  }}
                  className={cn(
                    "flex w-full items-center gap-1.5 rounded-lg px-3 py-1.5 text-left transition-colors",
                    activeGroup === g.id
                      ? "bg-card text-ink"
                      : "text-muted hover:bg-card/70 hover:text-ink",
                  )}
                >
                  <Hash aria-hidden="true" className="size-3.5 shrink-0 opacity-70" />
                  <span className="flex-1 truncate">{g.name}</span>
                  <span className="text-xs tabular-nums">{counts.get(g.id) ?? 0}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {next.length ? (
        <section
          aria-labelledby="rail-birthdays"
          className="mt-auto rounded-2xl border border-line bg-card p-4"
        >
          <h2 id="rail-birthdays" className="mb-3 flex items-center gap-2 font-semibold">
            <Cake aria-hidden="true" className="size-4.5 text-accent" />
            {t("birthdays.widgetTitle")}
          </h2>
          <ul className="grid gap-3">
            {next.map((b) => (
              <li key={b.contact.id}>
                <Link to={`/contacts/${b.contact.id}`} className="flex items-center gap-3">
                  <Avatar id={b.contact.id} contact={b.contact} />
                  <span className="min-w-0 text-sm">
                    <span className="block truncate font-medium">{displayName(b.contact)}</span>
                    <span className="block text-muted">
                      {b.inDays === 0
                        ? t("birthdays.todayShort")
                        : t("birthdays.inDays", { count: b.inDays })}
                      {b.turns ? ` · ${t("birthdays.turns", { count: b.turns })}` : ""}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
