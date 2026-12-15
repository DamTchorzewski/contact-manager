import { useId } from "react";
import { useTranslation } from "react-i18next";
import { displayName } from "@/domain/contact";
import { cadenceOptions } from "@/domain/interaction";
import type { Draft } from "./draft";
import { useContacts } from "./useContacts";

const control =
  "mt-1 block w-full rounded-lg border border-line bg-card px-3 py-2 aria-[invalid=true]:border-danger";

/** Keep in touch every N days, the day they met and who introduced them. */
export function RelationshipFields({
  draft,
  selfId,
  error,
  onChange,
}: {
  draft: Draft;
  selfId: string | undefined;
  error: string | undefined;
  onChange: (patch: Partial<Draft>) => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  const contacts = (useContacts() ?? [])
    .filter((c) => c.id !== selfId)
    .map((c) => ({ id: c.id, name: displayName(c) }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-medium">
        {t("keep.cadence")}
        <select
          value={draft.cadenceDays}
          onChange={(e) => onChange({ cadenceDays: e.target.value })}
          className={control}
        >
          <option value="">{t("keep.none")}</option>
          {cadenceOptions.map((d) => (
            <option key={d} value={d}>
              {t("keep.every", { count: d })}
            </option>
          ))}
        </select>
      </label>
      <div className="text-sm font-medium">
        <label htmlFor={`${id}-met`}>{t("editor.metOn")}</label>
        <input
          id={`${id}-met`}
          data-field="metOn"
          type="date"
          max="2100-12-31"
          value={draft.metOn}
          onChange={(e) => onChange({ metOn: e.target.value })}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-met-error` : undefined}
          className={control}
        />
        {error ? (
          <p id={`${id}-met-error`} className="mt-1 font-normal text-danger">
            {error}
          </p>
        ) : null}
      </div>
      <label className="text-sm font-medium sm:col-span-2">
        {t("editor.introducedBy")}
        <select
          value={draft.introducedById}
          onChange={(e) => onChange({ introducedById: e.target.value })}
          className={control}
        >
          <option value="">{t("editor.nobody")}</option>
          {contacts.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
