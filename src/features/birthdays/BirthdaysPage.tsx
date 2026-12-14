import { Cake } from "lucide-react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";

export function BirthdaysPage() {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader title={t("birthdays.title")} />
      <EmptyState
        title={t("birthdays.emptyTitle")}
        body={t("birthdays.emptyBody")}
        icon={<Cake className="size-7" />}
      />
    </>
  );
}
