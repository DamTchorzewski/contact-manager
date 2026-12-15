import { CopyCheck, Merge } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { toFields } from "@/db/exchange";
import { mergeContacts } from "@/db/merge";
import { displayName, type ContactFields } from "@/domain/contact";
import {
  findDuplicates,
  fieldText,
  mergeFields,
  singleFields,
  type DuplicateGroup,
  type SingleField,
} from "@/domain/duplicates";
import { addressLine } from "@/domain/maps";
import { formatPhone } from "@/domain/phone";
import { useContacts } from "@/features/contacts/useContacts";
import { useGroups } from "@/features/groups/useGroups";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { toastShown } from "@/store/uiSlice";

const fieldLabelKey: Record<SingleField, string> = {
  firstName: "editor.firstName",
  lastName: "editor.lastName",
  nickname: "editor.nickname",
  company: "editor.company",
  jobTitle: "editor.jobTitle",
  website: "editor.website",
  birthday: "editor.birthday",
  avatarId: "avatar.title",
};

/** `/duplicates`: contacts that share a number, an e-mail or a full name, compared side by side and merged. */
export function DuplicatesPage() {
  const { t } = useTranslation();
  const contacts = useContacts();
  const groups = useMemo(() => (contacts ? findDuplicates(contacts) : undefined), [contacts]);

  return (
    <>
      <PageHeader title={t("duplicates.title")} />
      <p className="mb-5 max-w-2xl text-muted">{t("duplicates.body")}</p>
      {groups === undefined ? null : groups.length === 0 ? (
        <EmptyState
          title={t("duplicates.emptyTitle")}
          body={t("duplicates.emptyBody")}
          icon={<CopyCheck className="size-7" />}
        />
      ) : (
        <div className="grid gap-6">
          {groups.map((g) => (
            <GroupCard key={g.contacts.map((c) => c.id).join("|")} group={g} />
          ))}
        </div>
      )}
    </>
  );
}

function GroupCard({ group }: { group: DuplicateGroup }) {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const region = useAppSelector((s) => s.settings.region);
  const allGroups = useGroups();
  const [choice, setChoice] = useState<Partial<Record<SingleField, number>>>({});
  const [busy, setBusy] = useState(false);
  const fields = group.contacts.map(toFields);
  const key = group.contacts[0]?.id ?? "";
  const label = (f: SingleField) => t(fieldLabelKey[f]);

  const rows = singleFields.filter((f) => fields.some((x) => fieldText(x, f)));
  const groupName = (id: string) => allGroups?.find((g) => g.id === id)?.name ?? "";
  const merged = mergeFields(fields, choice, label);

  const merge = async () => {
    setBusy(true);
    const [keep, ...rest] = group.contacts;
    if (!keep) return;
    const undo = await mergeContacts(
      keep.id,
      rest.map((c) => c.id),
      mergeFields(fields, choice, label),
      region,
    );
    dispatch(
      toastShown({
        message: "duplicates.merged",
        values: { count: group.contacts.length },
        undoMerge: undo,
      }),
    );
  };

  return (
    <section aria-labelledby={`dup-${key}`} className="rounded-2xl border border-line bg-card p-5">
      <h2 id={`dup-${key}`} className="text-lg font-semibold">
        {t("duplicates.groupTitle", { count: group.contacts.length })}
      </h2>
      <p className="mb-4 text-sm text-muted">
        {group.reasons.map((r) => t(`duplicates.reason.${r}`)).join(" · ")}
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[32rem] border-collapse text-left text-sm">
          <caption className="sr-only">{t("duplicates.compare")}</caption>
          <thead>
            <tr>
              <th scope="col" className="w-36 pb-3 font-semibold text-muted">
                {t("duplicates.field")}
              </th>
              {group.contacts.map((c, i) => (
                <th key={c.id} scope="col" className="pb-3 align-bottom">
                  <span className="flex items-center gap-2">
                    <Avatar id={c.id} contact={c} />
                    <span className="font-semibold">
                      {displayName(c)}
                      {i === 0 ? (
                        <span className="block text-xs font-normal text-muted">
                          {t("duplicates.kept")}
                        </span>
                      ) : null}
                    </span>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((f) => {
              const values = fields.map((x) => fieldText(x, f));
              const differ = new Set(values.filter(Boolean)).size > 1;
              return (
                <tr key={f}>
                  <th scope="row" className="py-2 pr-3 font-medium text-muted">
                    {label(f)}
                  </th>
                  {values.map((v, i) => (
                    <td key={i} className="py-2 pr-3">
                      {differ && v ? (
                        <label className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={`${key}-${f}`}
                            checked={(choice[f] ?? values.findIndex(Boolean)) === i}
                            onChange={() => setChoice((c) => ({ ...c, [f]: i }))}
                            className="accent-accent"
                          />
                          <span>{f === "avatarId" ? t("duplicates.photo", { n: i + 1 }) : v}</span>
                        </label>
                      ) : f === "avatarId" && v ? (
                        t("duplicates.photo", { n: i + 1 })
                      ) : (
                        v || "—"
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
            <ListRow
              label={t("editor.phones")}
              fields={fields}
              items={(x) => x.phones.map((p) => formatPhone(p, region))}
            />
            <ListRow
              label={t("editor.emails")}
              fields={fields}
              items={(x) => x.emails.map((e) => e.address)}
            />
            <ListRow
              label={t("editor.addresses")}
              fields={fields}
              items={(x) => x.addresses.map(addressLine)}
            />
            <ListRow label={t("editor.socials")} fields={fields} items={(x) => x.socials} />
            <ListRow
              label={t("editor.groups")}
              fields={fields}
              items={(x) => x.groupIds.map(groupName).filter(Boolean)}
            />
            <ListRow
              label={t("editor.notes")}
              fields={fields}
              items={(x) => (x.notes ? [x.notes] : [])}
            />
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-sm text-muted">
        {t("duplicates.after", {
          phones: merged.phones.length,
          emails: merged.emails.length,
          addresses: merged.addresses.length,
        })}
      </p>
      <Button variant="primary" className="mt-3" disabled={busy} onClick={() => void merge()}>
        <Merge aria-hidden="true" className="size-4" />
        {t("duplicates.merge", { count: group.contacts.length })}
      </Button>
    </section>
  );
}

function ListRow({
  label,
  fields,
  items,
}: {
  label: string;
  fields: ContactFields[];
  items: (f: ContactFields) => string[];
}) {
  const lists = fields.map(items);
  if (lists.every((l) => l.length === 0)) return null;
  return (
    <tr>
      <th scope="row" className="py-2 pr-3 align-top font-medium text-muted">
        {label}
      </th>
      {lists.map((list, i) => (
        <td key={i} className="py-2 pr-3 align-top">
          {list.length ? (
            <ul>
              {list.map((item, j) => (
                <li key={j} className="break-words whitespace-pre-line">
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            "—"
          )}
        </td>
      ))}
    </tr>
  );
}
