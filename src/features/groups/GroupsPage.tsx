import { Plus, Tags, Trash2 } from "lucide-react";
import { useLiveQuery } from "dexie-react-hooks";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { tintClass } from "@/components/tints";
import { liveContacts } from "@/db/contacts";
import type { Group } from "@/db/db";
import { createGroup, deleteGroup, groupColors, updateGroup } from "@/db/groups";
import { cn } from "@/lib/cn";
import { useGroups } from "./useGroups";

/** `/groups`: create, rename, recolour and delete the tags; deleting a group keeps its contacts. */
export function GroupsPage() {
  const { t } = useTranslation();
  const groups = useGroups();
  const counts = useLiveQuery(async () => {
    const map = new Map<string, number>();
    for (const c of await liveContacts()) {
      for (const g of c.groupIds) map.set(g, (map.get(g) ?? 0) + 1);
    }
    return map;
  }, []);
  const [name, setName] = useState("");
  const inputId = useId();

  const add = async () => {
    if (!name.trim()) return;
    await createGroup(name, groupColors[(groups?.length ?? 0) % groupColors.length]);
    setName("");
  };

  return (
    <>
      <PageHeader title={t("groups.title")} />
      <div className="grid max-w-2xl gap-6">
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void add();
          }}
        >
          <div className="grid flex-1 gap-1">
            <label htmlFor={inputId} className="text-sm font-medium">
              {t("groups.newName")}
            </label>
            <input
              id={inputId}
              value={name}
              maxLength={60}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-line bg-card px-3 py-2 focus-visible:outline-focus"
            />
          </div>
          <Button type="submit" variant="primary">
            <Plus aria-hidden="true" className="size-4" />
            {t("groups.add")}
          </Button>
        </form>

        {groups === undefined ? null : groups.length === 0 ? (
          <EmptyState
            title={t("groups.emptyTitle")}
            body={t("groups.emptyBody")}
            icon={<Tags className="size-7" />}
          />
        ) : (
          <ul className="divide-y divide-line rounded-2xl border border-line bg-card">
            {groups.map((g) => (
              <GroupRow key={g.id} group={g} count={counts?.get(g.id) ?? 0} />
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

function GroupRow({ group, count }: { group: Group; count: number }) {
  const { t } = useTranslation();
  const [name, setName] = useState(group.name);
  const id = useId();
  return (
    <li className="grid gap-3 px-5 py-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="grid flex-1 gap-1">
          <label htmlFor={id} className="text-sm font-medium">
            {t("groups.name")}
          </label>
          <input
            id={id}
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => {
              if (name.trim() && name !== group.name) void updateGroup(group.id, { name });
              else setName(group.name);
            }}
            className="w-full rounded-lg border border-line bg-paper px-3 py-2 focus-visible:outline-focus"
          />
        </div>
        <p className="pb-2 text-sm text-muted">{t("contacts.count", { count })}</p>
        <Button
          variant="danger"
          aria-label={t("groups.deleteOf", { name: group.name })}
          onClick={() => void deleteGroup(group.id)}
        >
          <Trash2 aria-hidden="true" className="size-4" />
          {t("contacts.delete")}
        </Button>
      </div>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">{t("groups.color")}</legend>
        <div className="flex flex-wrap gap-2">
          {groupColors.map((c) => (
            <label key={c} className="cursor-pointer">
              <input
                type="radio"
                name={`color-${group.id}`}
                value={c}
                checked={group.color === c}
                onChange={() => void updateGroup(group.id, { color: c })}
                className="peer sr-only"
              />
              <span
                className={cn(
                  "inline-flex min-h-8 items-center rounded-full border-2 border-transparent px-3 text-xs font-semibold peer-checked:border-ink peer-focus-visible:outline-focus",
                  tintClass(c),
                )}
              >
                {t(`groups.colors.${c}`)}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </li>
  );
}
