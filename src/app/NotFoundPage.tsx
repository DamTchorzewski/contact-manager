import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { PageHeader } from "@/components/PageHeader";

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader title={t("notFound.title")} />
      <p className="text-muted">{t("notFound.body")}</p>
      <Link to="/contacts" className="mt-4 inline-block font-semibold text-accent underline">
        {t("notFound.back")}
      </Link>
    </>
  );
}
