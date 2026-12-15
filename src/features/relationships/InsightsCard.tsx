import { Activity } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { Card } from "@/components/Card";
import { displayName, type Contact } from "@/domain/contact";
import { relationshipInsights, type Interaction } from "@/domain/interaction";
import { today } from "./useInteractions";

/** First met, how many interactions, the average gap between them, and who introduced this person. */
export function InsightsCard({
  contact,
  items,
  introducer,
}: {
  contact: Contact;
  items: Interaction[];
  introducer: Contact | undefined;
}) {
  const { t } = useTranslation();
  const i = relationshipInsights(contact, items, today());
  return (
    <Card id="insights" title={t("insights.title")} icon={<Activity />}>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
        <Stat label={t("insights.firstMet")}>{t("insights.daysAgo", { count: i.daysKnown })}</Stat>
        <Stat label={t("insights.total")}>{i.total}</Stat>
        <Stat label={t("insights.cadence")}>
          {i.averageGap === null ? "—" : t("insights.avgDays", { count: i.averageGap })}
        </Stat>
        <Stat label={t("insights.introducedBy")}>
          {introducer ? (
            <Link to={`/contacts/${introducer.id}`} className="underline-offset-2 hover:underline">
              {displayName(introducer)}
            </Link>
          ) : (
            "—"
          )}
        </Stat>
      </dl>
    </Card>
  );
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-0.5 text-lg font-semibold">{children}</dd>
    </div>
  );
}
