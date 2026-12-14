import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { setLanguage, type Language } from "@/app/i18n";
import { PageHeader } from "@/components/PageHeader";
import type { Settings } from "@/db/settings";
import { applyTheme } from "@/lib/theme";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { settingChanged } from "@/store/settingsSlice";
import { SyncPanel } from "@/features/sync/SyncPanel";
import { regionName, regions } from "./regions";
import { useStoragePersistence } from "./useStoragePersistence";

export function SettingsPage() {
  const { t, i18n } = useTranslation();
  const dispatch = useAppDispatch();
  const settings = useAppSelector((s) => s.settings);
  const storage = useStoragePersistence();
  const change = (patch: Partial<Settings>) => {
    dispatch(settingChanged(patch));
  };

  return (
    <>
      <PageHeader title={t("settings.title")} />
      <div className="grid max-w-2xl gap-6">
        <Section title={t("settings.appearance")}>
          <Choice
            legend={t("settings.theme")}
            name="theme"
            value={settings.theme}
            options={[
              ["system", t("settings.themeSystem")],
              ["light", t("settings.themeLight")],
              ["dark", t("settings.themeDark")],
            ]}
            onChange={(theme) => {
              applyTheme(theme);
              change({ theme });
            }}
          />
          <Choice
            legend={t("settings.language")}
            name="language"
            value={i18n.language as Language}
            options={[
              ["en", "English"],
              ["pl", "Polski"],
            ]}
            onChange={(language) => {
              setLanguage(language);
              change({ language });
            }}
          />
        </Section>

        <Section title={t("settings.contacts")}>
          <div className="grid gap-1.5">
            <label htmlFor="region" className="font-medium">
              {t("settings.region")}
            </label>
            <select
              id="region"
              aria-describedby="region-hint"
              value={settings.region}
              onChange={(e) => {
                change({ region: e.target.value });
              }}
              className="w-full max-w-xs rounded-lg border border-line bg-paper px-3 py-2"
            >
              {regions.map((code) => (
                <option key={code} value={code}>
                  {regionName(code, i18n.language)} ({code})
                </option>
              ))}
            </select>
            <p id="region-hint" className="text-sm text-muted">
              {t("settings.regionHint")}
            </p>
          </div>
          <Choice
            legend={t("settings.nameOrder")}
            name="nameOrder"
            value={settings.nameOrder}
            options={[
              ["firstLast", t("settings.firstLast")],
              ["lastFirst", t("settings.lastFirst")],
            ]}
            onChange={(nameOrder) => {
              change({ nameOrder });
            }}
          />
        </Section>

        <Section title={t("sync.title")} id="sync">
          <SyncPanel />
        </Section>

        <Section title={t("settings.storage")}>
          <p>
            {storage.state === "persisted"
              ? t("settings.storagePersisted")
              : storage.state === "not-persisted"
                ? t("settings.storageNotPersisted")
                : t("settings.storageUnknown")}
          </p>
          {storage.state === "not-persisted" ? (
            <button
              type="button"
              onClick={() => void storage.ask()}
              className="w-fit rounded-lg border border-line px-3 py-2 font-medium hover:bg-sunken"
            >
              {t("settings.storageAsk")}
            </button>
          ) : null}
        </Section>

        <Section title={t("settings.about")}>
          <p>{t("settings.aboutBody")}</p>
          <p className="text-sm text-muted">
            {t("settings.version", { version: __APP_VERSION__ })}
          </p>
        </Section>
      </div>
    </>
  );
}

function Section({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  return (
    <section id={id} className="grid scroll-mt-4 gap-4 rounded-2xl border border-line bg-card p-5">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

interface ChoiceProps<T extends string> {
  legend: string;
  name: string;
  value: T;
  options: [T, string][];
  onChange: (value: T) => void;
}

/** A segmented control built from real radio buttons, so it works with the keyboard and screen readers. */
function Choice<T extends string>({ legend, name, value, options, onChange }: ChoiceProps<T>) {
  return (
    <fieldset className="grid gap-1.5">
      <legend className="mb-1.5 font-medium">{legend}</legend>
      <div className="inline-flex w-fit rounded-lg border border-line bg-paper p-1">
        {options.map(([option, label]) => (
          <label
            key={option}
            className="cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium text-muted has-checked:bg-card has-checked:text-ink has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-focus"
          >
            <input
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              onChange={() => {
                onChange(option);
              }}
              className="sr-only"
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
