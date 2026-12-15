import { Check, Plus, X } from "lucide-react";
import { useEffect, useId, useState, type ComponentProps, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router";
import { NotFoundPage } from "@/app/NotFoundPage";
import { Button, ButtonLink } from "@/components/Button";
import { PageHeader } from "@/components/PageHeader";
import { Avatar } from "@/components/Avatar";
import { tintClass } from "@/components/tints";
import { removeOrphanAvatars, saveAvatar } from "@/db/avatars";
import { createContact, updateContact } from "@/db/contacts";
import { createGroup, groupColors } from "@/db/groups";
import { addressTypes, emailTypes, phoneTypes } from "@/domain/contact";
import { countryOf, flagOf, formatAsYouType, formatPhone, toE164 } from "@/domain/phone";
import { AvatarPicker, type AvatarChoice } from "@/features/avatars/AvatarPicker";
import { useGroups } from "@/features/groups/useGroups";
import { regionName } from "@/features/settings/regions";
import { cn } from "@/lib/cn";
import { useAppSelector } from "@/store/hooks";
import type { CardFields } from "@/domain/businessCard";
import { draftFromContact, emptyDraft, parseDraft, type Draft } from "./draft";
import { RelationshipFields } from "./RelationshipFields";
import { ScanCard } from "./ScanCard";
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
  const [avatar, setAvatar] = useState<AvatarChoice>(
    initial.avatarId ? { kind: "stored", id: initial.avatarId } : { kind: "none" },
  );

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
  const removeRow = (key: "phones" | "emails" | "addresses" | "socials", index: number) => {
    setDraft((d) => ({ ...d, [key]: (d[key] as unknown[]).filter((_, i) => i !== index) }));
  };

  const submit = async (event: { preventDefault: () => void }) => {
    event.preventDefault();
    const result = parseDraft(draft);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setSaving(true);
    const avatarId =
      avatar.kind === "new"
        ? await saveAvatar(avatar.blob)
        : avatar.kind === "stored"
          ? avatar.id
          : undefined;
    const fields = { ...result.fields, avatarId };
    const saved = id
      ? await updateContact(id, fields, region)
      : await createContact(fields, region);
    if (initial.avatarId && initial.avatarId !== avatarId) await removeOrphanAvatars();
    void navigate(`/contacts/${saved.id}`, { replace: true });
  };

  const error = (key: string) => (errors[key] ? t(errors[key]) : undefined);

  /** Fills what the form does not have yet with what the card scan found; nothing typed is replaced. */
  const fillFromCard = (card: CardFields) => {
    setDraft((d) => {
      const phones = d.phones.filter((p) => p.raw.trim());
      const emails = d.emails.filter((e) => e.address.trim());
      return {
        ...d,
        firstName: d.firstName || (card.firstName ?? ""),
        lastName: d.lastName || (card.lastName ?? ""),
        company: d.company || (card.company ?? ""),
        jobTitle: d.jobTitle || (card.jobTitle ?? ""),
        website: d.website || (card.website ?? ""),
        phones: [...phones, ...card.phones.map((p) => ({ ...p, label: "" }))].slice(0, 20),
        emails: [...emails, ...card.emails].slice(0, 20),
      };
    });
  };

  return (
    <form noValidate onSubmit={(e) => void submit(e)} className="max-w-2xl">
      <PageHeader title={id ? t("editor.editTitle") : t("editor.newTitle")} />
      {Object.keys(errors).length ? (
        <p role="alert" className="mb-4 font-medium text-danger">
          {t("editor.fixErrors")}
        </p>
      ) : null}

      {id ? null : <ScanCard onFields={fillFromCard} />}

      <Fieldset legend={t("avatar.title")}>
        <AvatarPicker
          value={avatar}
          onChange={setAvatar}
          initialsNode={
            <Avatar id={id ?? "new"} contact={{ ...draft, avatarId: undefined }} size="lg" />
          }
        />
      </Fieldset>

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
          const country = countryOf(e164) ?? formatAsYouType(phone.raw, region).country;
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
              <Field
                label={t("editor.phone")}
                hint={hint}
                className="min-w-48 flex-1"
                prefix={
                  phone.raw.trim() && country ? (
                    <span
                      role="img"
                      aria-label={regionName(country, document.documentElement.lang)}
                      title={regionName(country, document.documentElement.lang)}
                      className="text-lg leading-none"
                    >
                      {flagOf(country)}
                    </span>
                  ) : null
                }
              >
                {(p) => (
                  <input
                    {...p}
                    type="tel"
                    inputMode="tel"
                    autoComplete="off"
                    value={phone.raw}
                    onChange={(e) => {
                      const el = e.target;
                      const typing =
                        el.value.length > phone.raw.length && el.selectionStart === el.value.length;
                      // format only while typing at the end, so a deletion or a mid-number edit is never fought
                      const raw = typing ? formatAsYouType(el.value, region).text : el.value;
                      setRow("phones", i, { raw });
                    }}
                  />
                )}
              </Field>
              <Field label={t("editor.phoneLabel")} className="w-36">
                {(p) => (
                  <input
                    {...p}
                    autoComplete="off"
                    placeholder={t(`phoneType.${phone.type}`)}
                    value={phone.label}
                    onChange={(e) => setRow("phones", i, { label: e.target.value })}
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

      <Fieldset legend={t("editor.socials")}>
        {draft.socials.map((link, i) => (
          <Row
            key={i}
            onRemove={() => removeRow("socials", i)}
            removeLabel={t("editor.removeSocial")}
          >
            <Field label={t("editor.social")} className="flex-1">
              {(p) => (
                <input
                  {...p}
                  type="url"
                  inputMode="url"
                  autoComplete="off"
                  placeholder="linkedin.com/in/…"
                  value={link}
                  onChange={(e) =>
                    set(
                      "socials",
                      draft.socials.map((x, j) => (j === i ? e.target.value : x)),
                    )
                  }
                />
              )}
            </Field>
          </Row>
        ))}
        <AddButton onClick={() => set("socials", [...draft.socials, ""])}>
          {t("editor.addSocial")}
        </AddButton>
      </Fieldset>

      <GroupPicker value={draft.groupIds} onChange={(groupIds) => set("groupIds", groupIds)} />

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

      <Fieldset legend={t("editor.relationship")}>
        <RelationshipFields
          draft={draft}
          selfId={id}
          error={error("metOn")}
          onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
        />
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
  /** Shown inside the field on the left (the flag of a number). */
  prefix?: ReactNode;
  children: (props: ComponentProps<"input"> & ComponentProps<"textarea">) => ReactNode;
}

function Field({ label, error, hint, className, prefix, children }: FieldProps) {
  const id = useId();
  const describedBy = [error ? `${id}-error` : "", hint ? `${id}-hint` : ""]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={cn("grid content-start gap-1", className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        {prefix ? (
          <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center">
            {prefix}
          </span>
        ) : null}
        {children({
          id,
          className: cn(inputClass, prefix ? "pl-10" : undefined),
          "aria-invalid": error ? true : undefined,
          "aria-describedby": describedBy || undefined,
        })}
      </div>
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
      <legend className="float-left mb-1 w-full text-lg font-semibold">{legend}</legend>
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

/** Tags of the contact: tick existing groups or make a new one on the spot. */
function GroupPicker({
  value,
  onChange,
}: {
  value: string[];
  onChange: (groupIds: string[]) => void;
}) {
  const { t } = useTranslation();
  const groups = useGroups() ?? [];
  const [name, setName] = useState("");
  const inputId = useId();

  const add = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const existing = groups.find((g) => g.name.toLowerCase() === trimmed.toLowerCase());
    const group =
      existing ?? (await createGroup(trimmed, groupColors[groups.length % groupColors.length]));
    if (!value.includes(group.id)) onChange([...value, group.id]);
    setName("");
  };

  return (
    <Fieldset legend={t("editor.groups")}>
      {groups.length ? (
        <ul className="flex flex-wrap gap-2">
          {groups.map((g) => {
            const on = value.includes(g.id);
            return (
              <li key={g.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => onChange(on ? value.filter((x) => x !== g.id) : [...value, g.id])}
                  className={cn(
                    "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold",
                    on ? cn(tintClass(g.color), "border-transparent") : "border-line text-muted",
                  )}
                >
                  {on ? <Check aria-hidden="true" className="size-3.5" /> : null}
                  {g.name}
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-muted">{t("editor.noGroups")}</p>
      )}
      <div className="flex flex-wrap items-end gap-2">
        <div className="grid gap-1">
          <label htmlFor={inputId} className="text-sm font-medium">
            {t("editor.newGroup")}
          </label>
          <input
            id={inputId}
            className={inputClass}
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void add();
              }
            }}
          />
        </div>
        <AddButton onClick={() => void add()}>{t("editor.addGroup")}</AddButton>
      </div>
    </Fieldset>
  );
}
