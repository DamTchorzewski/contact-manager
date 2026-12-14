import { BookUser, Plus, Sparkles } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Button, ButtonLink } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { addSampleContacts } from "@/db/sample";
import { sectionByLetter } from "@/domain/contactList";
import { useAppSelector } from "@/store/hooks";
import { ContactRow } from "./ContactRow";
import { useContacts } from "./useContacts";

export function ContactsPage() {
  const { t, i18n } = useTranslation();
  const contacts = useContacts();
  const { nameOrder, region } = useAppSelector((s) => s.settings);

  const sections = useMemo(
    () => sectionByLetter(contacts ?? [], nameOrder, i18n.language),
    [contacts, nameOrder, i18n.language],
  );
  const favorites = useMemo(
    () => sections.flatMap((s) => s.contacts).filter((c) => c.favorite === 1),
    [sections],
  );

  const newButton = (
    <ButtonLink to="/contacts/new" variant="primary">
      <Plus aria-hidden="true" className="size-4" />
      {t("contacts.new")}
    </ButtonLink>
  );

  return (
    <>
      <PageHeader title={t("contacts.title")}>{contacts?.length ? newButton : null}</PageHeader>
      {contacts === undefined ? null : contacts.length === 0 ? (
        <EmptyState
          title={t("contacts.emptyTitle")}
          body={t("contacts.emptyBody")}
          icon={<BookUser className="size-7" />}
        >
          {newButton}
          <Button onClick={() => void addSampleContacts(region)}>
            <Sparkles aria-hidden="true" className="size-4" />
            {t("contacts.addSample")}
          </Button>
        </EmptyState>
      ) : (
        <div className="flex max-w-3xl gap-6">
          <div className="min-w-0 flex-1">
            <p className="mb-2 text-sm text-muted">
              {t("contacts.count", { count: contacts.length })}
            </p>
            {favorites.length ? (
              <section aria-labelledby="favorites" className="mb-6">
                <h2
                  id="favorites"
                  className="px-3 pb-1 text-sm font-semibold tracking-wide text-accent uppercase"
                >
                  {t("contacts.favorites")}
                </h2>
                <ul>
                  {favorites.map((c) => (
                    <ContactRow key={c.id} contact={c} order={nameOrder} region={region} />
                  ))}
                </ul>
              </section>
            ) : null}
            {sections.map((section) => (
              <section
                key={section.letter}
                id={`letter-${section.letter}`}
                aria-labelledby={`heading-${section.letter}`}
                className="scroll-mt-4"
              >
                <h2
                  id={`heading-${section.letter}`}
                  className="sticky top-0 z-10 border-b border-line bg-paper/90 px-3 py-1 font-sans text-sm font-semibold text-muted backdrop-blur"
                >
                  {section.letter}
                </h2>
                <ul className="py-1">
                  {section.contacts.map((c) => (
                    <ContactRow key={c.id} contact={c} order={nameOrder} region={region} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <nav aria-label={t("contacts.index")} className="sticky top-6 hidden self-start sm:block">
            <ul className="flex flex-col items-center text-xs font-semibold">
              {sections.map((s) => (
                <li key={s.letter}>
                  <a
                    href={`#letter-${s.letter}`}
                    className="block rounded px-2 py-0.5 text-muted hover:text-accent"
                  >
                    {s.letter}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )}
    </>
  );
}
