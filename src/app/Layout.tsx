import { Building2, Cake, HeartHandshake, History, Settings, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { NavLink, Outlet } from "react-router";
import { Toaster } from "@/components/Toaster";
import { SyncIndicator } from "@/features/sync/SyncIndicator";
import { brand } from "@/lib/brand";
import { cn } from "@/lib/cn";
import { SidebarPanel } from "./SidebarPanel";
import { TopBar } from "./TopBar";
import { UpdatePrompt } from "./UpdatePrompt";

/** `rail` links show on wide screens only; on phones the log opens from "Keep in touch". */
const links = [
  { to: "/contacts", key: "nav.contacts", Icon: Users, rail: false },
  { to: "/keep-in-touch", key: "nav.keepInTouch", Icon: HeartHandshake, rail: false },
  { to: "/interactions", key: "nav.log", Icon: History, rail: true },
  { to: "/companies", key: "nav.companies", Icon: Building2, rail: false },
  { to: "/birthdays", key: "nav.birthdays", Icon: Cake, rail: false },
  { to: "/settings", key: "nav.settings", Icon: Settings, rail: false },
] as const;

/** The app frame: a rail with the wordmark and navigation on wide screens, a tab bar at the bottom on phones. */
export function Layout() {
  const { t } = useTranslation();
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_1fr] md:grid-rows-[auto_1fr]">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-accent px-3 py-2 text-accent-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t("app.skip")}
      </a>
      <TopBar>
        <Wordmark />
      </TopBar>
      <aside className="hidden border-r border-line bg-sunken/60 md:block">
        <div className="sticky top-[4.25rem] flex h-[calc(100dvh-4.25rem)] flex-col gap-6 overflow-y-auto p-5">
          <nav aria-label={t("app.nav")}>
            <ul className="flex flex-col gap-1">
              {links.map(({ to, key, Icon }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center gap-3 rounded-xl border px-3 py-2.5 font-medium transition-colors",
                        isActive
                          ? "border-accent/50 bg-card text-ink"
                          : "border-transparent text-muted hover:bg-card/70 hover:text-ink",
                      )
                    }
                  >
                    <Icon aria-hidden="true" className="size-4.5" />
                    {t(key)}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <SidebarPanel />
        </div>
      </aside>

      <div className="flex min-h-dvh flex-col md:min-h-0">
        <header className="flex items-center justify-between gap-2 border-b border-line px-4 py-3 md:hidden">
          <Wordmark />
          <SyncIndicator />
        </header>
        <main id="main" tabIndex={-1} className="flex-1 px-4 py-6 pb-28 sm:px-8 md:pb-10">
          <Outlet />
        </main>
      </div>

      <nav
        aria-label={t("app.nav")}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <ul className="grid grid-cols-5">
          {links
            .filter((l) => !l.rail)
            .map(({ to, key, Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  className={({ isActive }) =>
                    cn(
                      "flex flex-col items-center gap-1 px-0.5 py-2.5 text-center text-[0.6875rem] leading-tight font-medium",
                      isActive ? "text-accent" : "text-muted",
                    )
                  }
                >
                  <Icon aria-hidden="true" className="size-5" />
                  {t(key)}
                </NavLink>
              </li>
            ))}
        </ul>
      </nav>
      <UpdatePrompt />
      <Toaster />
    </div>
  );
}

function Wordmark() {
  const { t } = useTranslation();
  return (
    <NavLink to="/contacts" className="flex items-center gap-3">
      <img src="/favicon.svg" alt="" width={36} height={36} className="rounded-xl" />
      <span className="grid gap-0.5">
        <span className="text-lg leading-none font-bold tracking-tight">{brand.name}</span>
        <span className="text-xs leading-none text-muted">{t("app.tagline")}</span>
      </span>
    </NavLink>
  );
}
