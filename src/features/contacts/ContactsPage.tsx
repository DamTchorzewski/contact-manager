import { BookUser } from "lucide-react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";

export function ContactsPage() {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader title={t("contacts.title")} />
      <EmptyState
        title={t("contacts.emptyTitle")}
        body={t("contacts.emptyBody")}
        icon={<BookUser className="size-7" />}
      />
    </>
  );
}
