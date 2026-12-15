import { Download, FileUp } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button, ButtonLink } from "@/components/Button";
import { PageHeader } from "@/components/PageHeader";
import { importContacts, restoreBackup } from "@/db/exchange";
import {
  csvTargets,
  guessTarget,
  mapCsv,
  parseCsv,
  type CsvTable,
  type CsvTarget,
} from "@/domain/csv";
import { readVCards, type ImportedContact } from "@/domain/vcard/read";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { toastShown } from "@/store/uiSlice";
import { exportBackup, exportCsv, exportVCard, fileKind } from "./files";

type Picked =
  | { kind: "vcard"; name: string; contacts: ImportedContact[]; skipped: number }
  | { kind: "csv"; name: string; table: CsvTable; mapping: CsvTarget[] }
  | { kind: "backup"; name: string; data: unknown; count: number }
  | { kind: "error"; name: string; message: string };

/** `/exchange`: import vCard, CSV or a backup; export vCard 3.0/4.0, CSV and a full JSON backup. */
export function ExchangePage() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const region = useAppSelector((s) => s.settings.region);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [busy, setBusy] = useState(false);
  const inputId = useId();

  const say = (message: string, values: Record<string, string | number> = {}) => {
    dispatch(toastShown({ message, values }));
  };

  const pick = async (file: File) => {
    const text = await file.text();
    const kind = fileKind(file.name, text);
    if (kind === "vcard") {
      const result = readVCards(text);
      setPicked({ kind, name: file.name, ...result });
    } else if (kind === "csv") {
      const table = parseCsv(text);
      setPicked({ kind, name: file.name, table, mapping: table.headers.map(guessTarget) });
    } else if (kind === "backup") {
      try {
        const data = JSON.parse(text) as { contacts?: unknown[] };
        setPicked({ kind, name: file.name, data, count: data.contacts?.length ?? 0 });
      } catch {
        setPicked({ kind: "error", name: file.name, message: "exchange.notBackup" });
      }
    } else {
      setPicked({ kind: "error", name: file.name, message: "exchange.unknownFile" });
    }
  };

  const run = async (job: () => Promise<void>) => {
    setBusy(true);
    try {
      await job();
    } finally {
      setBusy(false);
    }
  };

  const doImport = (contacts: ImportedContact[]) =>
    run(async () => {
      const n = await importContacts(contacts, region);
      setPicked(null);
      say("exchange.imported", { count: n });
    });

  const csvResult = picked?.kind === "csv" ? mapCsv(picked.table, picked.mapping) : null;

  return (
    <>
      <PageHeader title={t("exchange.title")} />
      <div className="grid max-w-3xl gap-6">
        <Section title={t("exchange.importTitle")}>
          <p className="text-muted">{t("exchange.importBody")}</p>
          <div>
            <label htmlFor={inputId} className="mb-1.5 block font-medium">
              {t("exchange.chooseFile")}
            </label>
            <input
              id={inputId}
              type="file"
              accept=".vcf,.vcard,.csv,.txt,.json,text/vcard,text/csv,application/json"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void pick(file);
                e.target.value = "";
              }}
              className="block text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-accent file:px-3 file:py-2 file:font-semibold file:text-accent-ink"
            />
          </div>

          {picked?.kind === "error" ? (
            <p role="alert" className="font-medium text-danger">
              {t(picked.message)}
            </p>
          ) : null}

          {picked?.kind === "vcard" ? (
            <div className="grid gap-3" aria-live="polite">
              <p>
                {t("exchange.foundContacts", { count: picked.contacts.length, name: picked.name })}
                {picked.skipped ? ` ${t("exchange.skipped", { count: picked.skipped })}` : ""}
              </p>
              <Actions>
                <Button
                  variant="primary"
                  disabled={busy || picked.contacts.length === 0}
                  onClick={() => void doImport(picked.contacts)}
                >
                  <FileUp aria-hidden="true" className="size-4" />
                  {t("exchange.importCount", { count: picked.contacts.length })}
                </Button>
                <Button variant="ghost" onClick={() => setPicked(null)}>
                  {t("editor.cancel")}
                </Button>
              </Actions>
            </div>
          ) : null}

          {picked?.kind === "csv" && csvResult ? (
            <div className="grid gap-3">
              <p>{t("exchange.mapColumns", { name: picked.name })}</p>
              <div className="overflow-x-auto rounded-xl border border-line">
                <table className="w-full text-sm">
                  <thead className="bg-sunken text-left">
                    <tr>
                      <th scope="col" className="px-3 py-2">
                        {t("exchange.column")}
                      </th>
                      <th scope="col" className="px-3 py-2">
                        {t("exchange.example")}
                      </th>
                      <th scope="col" className="px-3 py-2">
                        {t("exchange.readAs")}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {picked.table.headers.map((header, i) => (
                      <tr key={`${header}-${i}`}>
                        <th scope="row" className="px-3 py-2 text-left font-medium">
                          {header || `#${i + 1}`}
                        </th>
                        <td className="max-w-48 truncate px-3 py-2 text-muted">
                          {picked.table.rows.find((r) => r[i]?.trim())?.[i] ?? ""}
                        </td>
                        <td className="px-3 py-2">
                          <select
                            aria-label={t("exchange.readAsFor", { column: header || `#${i + 1}` })}
                            value={picked.mapping[i]}
                            onChange={(e) => {
                              const mapping = [...picked.mapping];
                              mapping[i] = e.target.value as CsvTarget;
                              setPicked({ ...picked, mapping });
                            }}
                            className="rounded-lg border border-line bg-card px-2 py-1.5"
                          >
                            {csvTargets.map((target) => (
                              <option key={target} value={target}>
                                {t(`csvTarget.${target}`)}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p aria-live="polite">
                {t("exchange.csvReady", { count: csvResult.contacts.length })}
                {csvResult.skipped ? ` ${t("exchange.skipped", { count: csvResult.skipped })}` : ""}
              </p>
              <Actions>
                <Button
                  variant="primary"
                  disabled={busy || csvResult.contacts.length === 0}
                  onClick={() => void doImport(csvResult.contacts)}
                >
                  <FileUp aria-hidden="true" className="size-4" />
                  {t("exchange.importCount", { count: csvResult.contacts.length })}
                </Button>
                <Button variant="ghost" onClick={() => setPicked(null)}>
                  {t("editor.cancel")}
                </Button>
              </Actions>
            </div>
          ) : null}

          {picked?.kind === "backup" ? (
            <div className="grid gap-3 rounded-xl border border-danger/40 p-4">
              <p className="font-medium">{t("exchange.restoreWarning", { count: picked.count })}</p>
              <Actions>
                <Button
                  variant="danger"
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      try {
                        const result = await restoreBackup(picked.data, region);
                        setPicked(null);
                        say("exchange.restored", { count: result.contacts });
                      } catch {
                        setPicked({
                          kind: "error",
                          name: picked.name,
                          message: "exchange.notBackup",
                        });
                      }
                    })
                  }
                >
                  {t("exchange.restore")}
                </Button>
                <Button variant="ghost" onClick={() => setPicked(null)}>
                  {t("editor.cancel")}
                </Button>
              </Actions>
            </div>
          ) : null}
        </Section>

        <Section title={t("exchange.exportTitle")}>
          <p className="text-muted">{t("exchange.exportBody")}</p>
          <Actions>
            <ExportButton
              busy={busy}
              onClick={() =>
                run(async () => say("exchange.exported", { count: await exportVCard("3.0") }))
              }
            >
              {t("exchange.vcard3")}
            </ExportButton>
            <ExportButton
              busy={busy}
              onClick={() =>
                run(async () => say("exchange.exported", { count: await exportVCard("4.0") }))
              }
            >
              {t("exchange.vcard4")}
            </ExportButton>
            <ExportButton
              busy={busy}
              onClick={() =>
                run(async () => say("exchange.exported", { count: await exportCsv(region) }))
              }
            >
              {t("exchange.csv")}
            </ExportButton>
          </Actions>
          <h3 className="mt-2 text-lg font-semibold">{t("exchange.backupTitle")}</h3>
          <p className="text-muted">{t("exchange.backupBody")}</p>
          <Actions>
            <ExportButton
              busy={busy}
              onClick={() =>
                run(async () => say("exchange.backedUp", { count: await exportBackup() }))
              }
            >
              {t("exchange.backup")}
            </ExportButton>
          </Actions>
        </Section>
        <ButtonLink to="/contacts" variant="ghost" className="w-fit">
          {t("exchange.back")}
        </ButtonLink>
      </div>
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 rounded-2xl border border-line bg-card p-5">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Actions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-2">{children}</div>;
}

function ExportButton({
  busy,
  onClick,
  children,
}: {
  busy: boolean;
  onClick: () => Promise<void>;
  children: ReactNode;
}) {
  return (
    <Button disabled={busy} onClick={() => void onClick()}>
      <Download aria-hidden="true" className="size-4" />
      {children}
    </Button>
  );
}
