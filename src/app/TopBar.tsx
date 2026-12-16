import { Download, Plus, Search } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router";
import { ButtonLink } from "@/components/Button";
import { useContacts } from "@/features/contacts/useContacts";
import { SyncIndicator } from "@/features/sync/SyncIndicator";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { queryChanged } from "@/store/uiSlice";

/**
 * The bar across the top on wide screens: one search for every page (Ctrl K or ⌘K focuses it), the two
 * actions used most and where the data lives. Phones keep the search on the contacts page.
 */
export function TopBar({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const dispatch = useAppDispatch();
  const query = useAppSelector((s) => s.ui.query);
  const contacts = useContacts();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        input.current?.focus();
        input.current?.select();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="sticky top-0 z-30 hidden items-center gap-6 border-b border-line bg-paper/90 px-5 py-3 backdrop-blur md:col-span-2 md:flex">
      <div className="w-[13.75rem] shrink-0">{children}</div>
      <div role="search" className="relative max-w-xl flex-1">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
        />
        <input
          ref={input}
          type="search"
          aria-label={t("contacts.search")}
          aria-keyshortcuts="Control+K Meta+K"
          placeholder={t("topbar.searchPlaceholder", { count: contacts?.length ?? 0 })}
          value={query}
          onChange={(e) => {
            dispatch(queryChanged(e.target.value));
            if (pathname !== "/contacts") void navigate("/contacts");
          }}
          className="w-full rounded-xl border border-line bg-card py-2.5 pr-16 pl-10 focus-visible:outline-focus"
        />
        <kbd
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rounded-md border border-line px-1.5 py-0.5 font-sans text-xs text-muted"
        >
          Ctrl K
        </kbd>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <ButtonLink to="/contacts/new" variant="primary">
          <Plus aria-hidden="true" className="size-4" />
          {t("contacts.new")}
        </ButtonLink>
        <ButtonLink to="/exchange" variant="secondary">
          <Download aria-hidden="true" className="size-4" />
          {t("topbar.import")}
        </ButtonLink>
        <SyncIndicator className="py-2" />
      </div>
    </header>
  );
}
