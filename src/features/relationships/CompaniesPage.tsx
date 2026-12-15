import { Building2 } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { Avatar } from "@/components/Avatar";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { displayName } from "@/domain/contact";
import { companiesOf } from "@/domain/interaction";
import { useContacts } from "@/features/contacts/useContacts";

/** `/companies`: the people of each company (read from the contacts' company field), and who introduced them. */
export function CompaniesPage() {
  const { t } = useTranslation();
  const contacts = useContacts();
  const companies = useMemo(() => (contacts ? companiesOf(contacts) : undefined), [contacts]);
  if (!contacts || !companies) return null;
  const byId = new Map(contacts.map((c) => [c.id, c]));

  return (
    <div className="max-w-4xl">
      <PageHeader title={t("companies.title")} />
      {companies.length === 0 ? (
        <EmptyState
          title={t("companies.emptyTitle")}
          body={t("companies.emptyBody")}
          icon={<Building2 aria-hidden="true" className="size-6" />}
        />
      ) : (
        <>
          <p className="-mt-2 mb-5 text-muted">
            {t("companies.count", { count: companies.length })}
          </p>
          <ul className="grid gap-4 md:grid-cols-2">
            {companies.map((company) => (
              <li key={company.name} className="rounded-3xl border border-line bg-card p-5">
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  <Building2 aria-hidden="true" className="size-5 text-accent" />
                  {company.name}
                  <span className="ml-auto text-sm font-normal text-muted">
                    {t("companies.people", { count: company.contacts.length })}
                  </span>
                </h2>
                <ul className="mt-3 grid gap-2">
                  {company.contacts.map((c) => {
                    const introducer = c.introducedById ? byId.get(c.introducedById) : undefined;
                    return (
                      <li key={c.id} className="flex items-center gap-3">
                        <Avatar id={c.id} contact={c} />
                        <div className="min-w-0">
                          <Link to={`/contacts/${c.id}`} className="font-medium hover:underline">
                            {displayName(c)}
                          </Link>
                          <p className="truncate text-sm text-muted">
                            {[
                              c.jobTitle,
                              introducer
                                ? t("companies.via", { name: displayName(introducer) })
                                : "",
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
