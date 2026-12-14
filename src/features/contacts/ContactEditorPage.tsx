import { Plus, X } from "lucide-react";
import { useEffect, useId, useState, type ComponentProps, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router";
import { NotFoundPage } from "@/app/NotFoundPage";
import { Button, ButtonLink } from "@/components/Button";
import { PageHeader } from "@/components/PageHeader";
import { createContact, updateContact } from "@/db/contacts";
import { addressTypes, emailTypes, phoneTypes } from "@/domain/contact";
import { formatPhone, toE164 } from "@/domain/phone";
import { cn } from "@/lib/cn";
import { useAppSelector } from "@/store/hooks";
import { draftFromContact, emptyDraft, parseDraft, type Draft } from "./draft";
import { useContact } from "./useContacts";

/** `/contacts/new` and `/contacts/:id/edit`. */
export function ContactEditorPage() {
  const { id } = useParams();
  const existing = useContact(id);
  if (id && existing === undefined) return null;
  if (id && existing === null) return <NotFoundPage />;
  return (
    <EditorForm
      key={id ?? "new"}
      id={id}
      initial={existing ? draftFromContact(existing) : emptyDraft()}
    />
  );
}

function EditorForm({ id, initial }: { id: string | undefined; initial: Draft }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const region = useAppSelector((s) => s.settings.region);
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const first = Object.keys(errors)[0];
    if (first) document.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus();
  }, [errors]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
  };
  const setRow = <K extends "phones" | "emails" | "addresses">(
    key: K,
    index: number,
    patch: Partial<Draft[K][number]>,
  ) => {
    setDraft((d) => ({
      ...d,
      [key]: d[key].map((row, i) => (i === index ? { ...row, ...patch } : row)),
    }));
  };
  const removeRow = (key: "phones" | "emails" | "addresses", index: number) => {
    setDraft((d) => ({ ...d, [key]: d[key].filter((_, i) => i !== index) }));
  };

  const submit = async (event: { preventDefault: () => void }) => {
    event.preventDefault();
    const result = parseDraft(draft);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setSaving(true);
    const saved = id
      ? await updateContact(id, result.fields, region)
      : await createContact(result.fields, region);
    void navigate(`/contacts/${saved.id}`, { replace: true });
  };

  const error = (key: string) => (errors[key] ? t(errors[key]) : undefined);

  return (
    <form noValidate onSubmit={(e) => void submit(e)} className="max-w-2xl">
      <PageHeader title={id ? t("editor.editTitle") : t("editor.newTitle")} />
      {Object.keys(errors).length ? (
        <p role="alert" className="mb-4 font-medium text-danger">
          {t("editor.fixErrors")}
        </p>
      ) : null}

      <Fieldset legend={t("editor.name")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("editor.firstName")} error={error("firstName")}>
            {(p) => (
              <input
                {...p}
                data-field="firstName"
                autoComplete="off"
                value={draft.firstName}
                onChange={(e) => set("firstName", e.target.value)}
              />
            )}
          </Field>
          <Field label={t("editor.lastName")}>
            {(p) => (
              <input
                {...p}
                autoComplete="off"
                value={draft.lastName}
                onChange={(e) => set("lastName", e.target.value)}
              />
            )}
          </Field>
          <Field label={t("editor.company")}>
            {(p) => (
              <input
                {...p}
                autoComplete="off"
                value={draft.company}
                onChange={(e) => set("company", e.target.value)}
              />
            )}
          </Field>
          <Field label={t("editor.jobTitle")}>
            {(p) => (
              <input
                {...p}
                autoComplete="off"
                value={draft.jobTitle}
                onChange={(e) => set("jobTitle", e.target.value)}
              />
            )}
          </Field>
          <Field label={t("editor.nickname")}>
            {(p) => (
              <input
                {...p}
                autoComplete="off"
                value={draft.nickname}
                onChange={(e) => set("nickname", e.target.value)}
              />
            )}
          </Field>
        </div>
      </Fieldset>

      <Fieldset legend={t("editor.phones")}>
        {draft.phones.map((phone, i) => {
          const e164 = phone.raw.trim() ? toE164(phone.raw, region) : undefined;
          const hint = !phone.raw.trim()
            ? undefined
            : e164
              ? t("editor.phoneSaved", { number: formatPhone({ raw: phone.raw, e164 }, "") })
              : t("editor.phoneUnknown");
          return (
            <Row
              key={i}
              onRemove={() => removeRow("phones", i)}
              removeLabel={t("editor.removePhone")}
            >
              <TypeSelect
                label={t("editor.type")}
                value={phone.type}
                options={phoneTypes.map((v) => [v, t(`phoneType.${v}`)])}
                onChange={(type) => setRow("phones", i, { type })}
              />
              <Field label={t("editor.phone")} hint={hint} className="flex-1">
                {(p) => (
                  <input
                    {...p}
                    type="tel"
                    inputMode="tel"
                    autoComplete="off"
                    value={phone.raw}
                    onChange={(e) => setRow("phones", i, { raw: e.target.value })}
                  />
                )}
              </Field>
            </Row>
          );
        })}
        <AddButton
          onClick={() => set("phones", [...draft.phones, { raw: "", type: "mobile", label: "" }])}
        >
          {t("editor.addPhone")}
        </AddButton>
      </Fieldset>

      <Fieldset legend={t("editor.emails")}>
        {draft.emails.map((email, i) => (
          <Row
            key={i}
            onRemove={() => removeRow("emails", i)}
            removeLabel={t("editor.removeEmail")}
          >
            <TypeSelect
              label={t("editor.type")}
              value={email.type}
              options={emailTypes.map((v) => [v, t(`emailType.${v}`)])}
              onChange={(type) => setRow("emails", i, { type })}
            />
            <Field label={t("editor.email")} error={error(`emails.${i}`)} className="flex-1">
              {(p) => (
                <input
                  {...p}
                  data-field={`emails.${i}`}
                  type="email"
                  autoComplete="off"
                  value={email.address}
                  onChange={(e) => setRow("emails", i, { address: e.target.value })}
                />
              )}
            </Field>
          </Row>
        ))}
        <AddButton onClick={() => set("emails", [...draft.emails, { address: "", type: "home" }])}>
          {t("editor.addEmail")}
        </AddButton>
      </Fieldset>

      <Fieldset legend={t("editor.addresses")}>
        {draft.addresses.map((a, i) => (
          <Row
            key={i}
            onRemove={() => removeRow("addresses", i)}
            removeLabel={t("editor.removeAddress")}
          >
            <TypeSelect
              label={t("editor.type")}
              value={a.type}
              options={addressTypes.map((v) => [v, t(`addressType.${v}`)])}
              onChange={(type) => setRow("addresses", i, { type })}
            />
            <div className="grid flex-1 gap-3 sm:grid-cols-2">
              <Field label={t("editor.street")} className="sm:col-span-2">
                {(p) => (
                  <input
                    {...p}
                    value={a.street}
                    onChange={(e) => setRow("addresses", i, { street: e.target.value })}
                  />
                )}
              </Field>
              <Field label={t("editor.postalCode")}>
                {(p) => (
                  <input
                    {...p}
                    value={a.postalCode}
                    onChange={(e) => setRow("addresses", i, { postalCode: e.target.value })}
                  />
                )}
              </Field>
              <Field label={t("editor.city")}>
                {(p) => (
                  <input
                    {...p}
                    value={a.city}
                    onChange={(e) => setRow("addresses", i, { city: e.target.value })}
                  />
                )}
              </Field>
              <Field label={t("editor.country")} className="sm:col-span-2">
                {(p) => (
                  <input
                    {...p}
                    value={a.country}
                    onChange={(e) => setRow("addresses", i, { country: e.target.value })}
                  />
                )}
              </Field>
            </div>
          </Row>
        ))}
        <AddButton
          onClick={() =>
            set("addresses", [
              ...draft.addresses,
              { street: "", city: "", postalCode: "", region: "", country: "", type: "home" },
            ])
          }
        >
          {t("editor.addAddress")}
        </AddButton>
      </Fieldset>

      <Fieldset legend={t("editor.more")}>
        <fieldset
          data-field="birthday"
          tabIndex={-1}
          aria-describedby={errors.birthday ? "birthday-error" : undefined}
        >
          <legend className="mb-1.5 text-sm font-medium">{t("editor.birthday")}</legend>
          <div className="flex flex-wrap gap-3">
            <Field label={t("editor.day")} className="w-20">
              {(p) => (
                <input
                  {...p}
                  inputMode="numeric"
                  value={draft.birthDay}
                  onChange={(e) => set("birthDay", e.target.value.replace(/\D/g, ""))}
                />
              )}
            </Field>
            <TypeSelect
              label={t("editor.month")}
              value={draft.birthMonth}
              options={[
                ["", "—"],
                ...Array.from(
                  { length: 12 },
                  (_, m) => [String(m + 1), monthName(m)] as [string, string],
                ),
              ]}
              onChange={(v) => set("birthMonth", v)}
            />
            <Field label={t("editor.yearOptional")} className="w-28">
              {(p) => (
                <input
                  {...p}
                  inputMode="numeric"
                  value={draft.birthYear}
                  onChange={(e) => set("birthYear", e.target.value.replace(/\D/g, ""))}
                />
              )}
            </Field>
          </div>
          {errors.birthday ? (
            <p id="birthday-error" className="mt-1 text-sm text-danger">
              {t(errors.birthday)}
            </p>
          ) : null}
        </fieldset>
        <Field label={t("editor.website")}>
          {(p) => (
            <input
              {...p}
              type="url"
              inputMode="url"
              value={draft.website}
              onChange={(e) => set("website", e.target.value)}
            />
          )}
        </Field>
        <Field label={t("editor.notes")}>
          {(p) => (
            <textarea
              {...p}
              rows={4}
              value={draft.notes}
              onChange={(e) => set("notes", e.target.value)}
            />
          )}
        </Field>
        <label className="flex items-center gap-2 font-medium">
          <input
            type="checkbox"
            checked={draft.favorite}
            onChange={(e) => set("favorite", e.target.checked)}
            className="size-4 accent-accent"
          />
          {t("editor.favorite")}
        </label>
      </Fieldset>

      <div className="sticky bottom-20 z-20 -mx-4 flex gap-2 border-t border-line bg-paper/95 px-4 py-3 backdrop-blur md:bottom-0">
        <Button type="submit" variant="primary" disabled={saving}>
          {t("editor.save")}
        </Button>
        <ButtonLink to={id ? `/contacts/${id}` : "/contacts"} variant="ghost">
          {t("editor.cancel")}
        </ButtonLink>
      </div>
    </form>
  );

  function monthName(m: number): string {
    return new Intl.DateTimeFormat(document.documentElement.lang, {
      month: "long",
      timeZone: "UTC",
    }).format(Date.UTC(2000, m, 1));
  }
}

const inputClass =
  "border-line bg-card w-full rounded-lg border px-3 py-2 aria-[invalid=true]:border-danger focus-visible:outline-focus";

interface FieldProps {
  label: string;
  error?: string | undefined;
  hint?: string | undefined;
  className?: string;
  children: (props: ComponentProps<"input"> & ComponentProps<"textarea">) => ReactNode;
}

function Field({ label, error, hint, className, children }: FieldProps) {
  const id = useId();
  const describedBy = [error ? `${id}-error` : "", hint ? `${id}-hint` : ""]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={cn("grid content-start gap-1", className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children({
        id,
        className: inputClass,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy || undefined,
      })}
      {hint ? (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function TypeSelect<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <div className="grid content-start gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className={cn(inputClass, "w-auto")}
      >
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </div>
  );
}

function Fieldset({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="mb-5 grid gap-4 rounded-2xl border border-line bg-card p-5">
      <legend className="float-left mb-1 w-full font-display text-lg font-semibold">
        {legend}
      </legend>
      {children}
    </fieldset>
  );
}

function Row({
  children,
  onRemove,
  removeLabel,
}: {
  children: ReactNode;
  onRemove: () => void;
  removeLabel: string;
}) {
  return (
    <div className="flex flex-wrap items-start gap-3">
      {children}
      <button
        type="button"
        onClick={onRemove}
        aria-label={removeLabel}
        className="mt-6 grid size-10 place-items-center rounded-lg text-muted hover:text-danger"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}

function AddButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <Button variant="ghost" onClick={onClick} className="w-fit">
      <Plus aria-hidden="true" className="size-4" />
      {children}
    </Button>
  );
}
