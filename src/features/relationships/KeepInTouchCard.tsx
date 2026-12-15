import { HeartHandshake, Plus } from "lucide-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { setCadence } from "@/db/contacts";
import type { Contact } from "@/domain/contact";
import { cadenceOptions, cadenceStatus } from "@/domain/interaction";
import { cn } from "@/lib/cn";
import { CadenceRing } from "./CadenceRing";
import { today } from "./useInteractions";

/** Keep in touch: the cadence ring, the days left and "Log interaction"; a cadence picker when there is none. */
export function KeepInTouchCard({
  contact,
  lastOn,
  onLog,
}: {
  contact: Contact;
  lastOn: string | undefined;
  onLog: () => void;
}) {
  const { t } = useTranslation();
  const selectId = useId();
  const status = cadenceStatus(contact, lastOn, today());

  const picker = (
    <label htmlFor={selectId} className="text-sm font-medium text-muted">
      <span className="sr-only">{t("keep.cadence")}</span>
      <select
        id={selectId}
        value={contact.cadenceDays ?? ""}
        onChange={(e) => void setCadence(contact.id, Number(e.target.value) || undefined)}
        className="rounded-lg border border-line bg-paper px-2.5 py-1.5 text-sm text-ink"
      >
        <option value="">{t("keep.none")}</option>
        {cadenceOptions.map((d) => (
          <option key={d} value={d}>
            {t("keep.every", { count: d })}
          </option>
        ))}
      </select>
    </label>
  );

  if (!status) {
    return (
      <Card id="keep" title={t("keep.title")} icon={<HeartHandshake />} action={picker}>
        <p className="text-muted">{t("keep.noCadence")}</p>
        <Button className="mt-4" onClick={onLog}>
          <Plus aria-hidden="true" className="size-4" />
          {t("timeline.log")}
        </Button>
      </Card>
    );
  }

  const percent = Math.round(status.remaining * 100);
  const line =
    status.state === "overdue"
      ? t("keep.overdue", { count: -status.daysLeft })
      : status.daysLeft === 0
        ? t("keep.dueToday")
        : t("keep.daysLeft", { count: status.daysLeft });

  return (
    <Card id="keep" title={t("keep.title")} icon={<HeartHandshake />} action={picker}>
      <div className="flex flex-wrap items-center gap-6">
        <div className="relative grid place-items-center">
          <CadenceRing remaining={status.remaining} state={status.state} />
          <span className="absolute text-xl font-semibold tabular-nums">
            {status.state === "overdue" ? "!" : `${percent}%`}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xl font-semibold">{t("keep.every", { count: status.cadenceDays })}</p>
          <p
            className={cn(
              "mt-1 font-medium",
              status.state === "overdue"
                ? "text-danger"
                : status.state === "soon"
                  ? "text-accent"
                  : "text-muted",
            )}
          >
            {line}
            {status.state === "soon" ? ` · ${t("keep.soon")}` : ""}
          </p>
          <Button className="mt-4" onClick={onLog}>
            <Plus aria-hidden="true" className="size-4" />
            {t("timeline.log")}
          </Button>
        </div>
      </div>
    </Card>
  );
}
