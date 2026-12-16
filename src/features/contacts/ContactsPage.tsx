import {
  ArrowLeftRight,
  BookUser,
  CopyCheck,
  Plus,
  Search,
  Sparkles,
  Tags,
  Trash2,
} from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Button, ButtonLink } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { tintClass } from "@/components/tints";
import { sectionByLetter } from "@/domain/contactList";
import { createSearch } from "@/domain/search";
import { BirthdayWidget } from "@/features/birthdays/BirthdayWidget";
import { useGroups } from "@/features/groups/useGroups";
import { cn } from "@/lib/cn";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { groupFilterChanged, queryChanged } from "@/store/uiSlice";
import { ContactRow } from "./ContactRow";
import { useContacts } from "./useContacts";

export function ContactsPage() {
  const { t, i18n } = useTranslation();
  const contacts = useContacts();
  const { nameOrder, region } = useAppSelector((s) => s.settings);
  const { query, groupId } = useAppSelector((s) => s.ui);
  const dispatch = useAppDispatch();
  const groups = useGroups();
  const activeGroup = groups?.find((g) => g.id === groupId);

  const inGroup = useMemo(
    () => (contacts ?? []).filter((c) => !activeGroup || c.groupIds.includes(activeGroup.id)),
    [contacts, activeGroup],
  );
  const search = useMemo(() => createSearch(inGroup), [inGroup]);
  const results = useMemo(() => (query.trim() ? search.search(query) : null), [search, query]);

  const sections = useMemo(
    () => sectionByLetter(inGroup, nameOrder, i18n.language),
    [inGroup, nameOrder, i18n.language],
  );
  const favorites = useMemo(
    () => sections.flatMap((s) => s.contacts).filter((c) => c.favorite === 1),
    [sections],
  );

  /** Wide screens have "New contact" in the top bar; the page keeps its own on phones and when empty. */
  const newButton = (className?: string) => (
    <ButtonLink to="/contacts/new" variant="primary" className={className}>
      <Plus aria-hidden="true" className="size-4" />
      {t("contacts.new")}
    </ButtonLink>
  );

  return (
    <>
      <PageHeader title={t("contacts.title")}>
        <ButtonLink to="/groups" variant="ghost">
          <Tags aria-hidden="true" className="size-4" />
          {t("nav.groups")}
        </ButtonLink>
        <ButtonLink to="/duplicates" variant="ghost">
          <CopyCheck aria-hidden="true" className="size-4" />
          {t("nav.duplicates")}
        </ButtonLink>
        <ButtonLink to="/exchange" variant="ghost">
          <ArrowLeftRight aria-hidden="true" className="size-4" />
          {t("nav.exchange")}
        </ButtonLink>
        <ButtonLink to="/trash" variant="ghost">
          <Trash2 aria-hidden="true" className="size-4" />
          {t("nav.trash")}
        </ButtonLink>
        {contacts?.length ? newButton("md:hidden") : null}
      </PageHeader>
      {contacts === undefined ? null : contacts.length === 0 ? (
        <EmptyState
          title={t("contacts.emptyTitle")}
          body={t("contacts.emptyBody")}
          icon={<BookUser className="size-7" />}
        >
          {newButton()}
          <Button
            onClick={() => void import("@/db/sample").then((m) => m.addSampleContacts(region))}
          >
            <Sparkles aria-hidden="true" className="size-4" />
            {t("contacts.addSample")}
          </Button>
        </EmptyState>
      ) : (
        <div className="flex max-w-3xl gap-2 sm:gap-6">
          <div className="min-w-0 flex-1">
            {results ? null : <BirthdayWidget />}
            <div className="relative mb-3 md:hidden">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
              />
              <input
                type="search"
                aria-label={t("contacts.search")}
                placeholder={t("contacts.searchPlaceholder")}
                value={query}
                onChange={(e) => dispatch(queryChanged(e.target.value))}
                className="w-full rounded-xl border border-line bg-card py-2.5 pr-3 pl-9 focus-visible:outline-focus"
              />
            </div>
            {groups?.length ? (
              <ul aria-label={t("contacts.filterByGroup")} className="mb-3 flex flex-wrap gap-1.5">
                {[null, ...groups].map((g) => {
                  const on = (g?.id ?? null) === (activeGroup?.id ?? null);
                  return (
                    <li key={g?.id ?? "all"}>
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => dispatch(groupFilterChanged(g?.id ?? null))}
                        className={cn(
                          "min-h-8 rounded-full border px-3 text-sm font-semibold",
                          on
                            ? g
                              ? cn(tintClass(g.color), "border-transparent")
                              : "border-transparent bg-ink text-paper"
                            : "border-line text-muted hover:text-ink",
                        )}
                      >
                        {g ? g.name : t("contacts.everyone")}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : null}
            <p className="mb-2 text-sm text-muted" aria-live="polite">
              {results
                ? t("contacts.found", { count: results.length })
                : t("contacts.count", { count: inGroup.length })}
            </p>
            {results ? (
              <ul aria-label={t("contacts.results")}>
                {results.map((c) => (
                  <ContactRow key={c.id} contact={c} order={nameOrder} region={region} />
                ))}
              </ul>
            ) : null}
            {!results && favorites.length ? (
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
            {(results ? [] : sections).map((section) => (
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
          <nav
            aria-label={t("contacts.index")}
            hidden={Boolean(results)}
            className="sticky top-6 self-start"
          >
            <ul className="flex flex-col items-center text-xs font-semibold">
              {sections.map((s) => (
                <li key={s.letter}>
                  <a
                    href={`#letter-${s.letter}`}
                    className="block rounded px-1.5 py-0.5 text-muted hover:text-accent sm:px-2"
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
