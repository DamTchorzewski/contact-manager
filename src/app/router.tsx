import { createBrowserRouter, Navigate } from "react-router";
import { ContactsPage } from "@/features/contacts/ContactsPage";
import { Layout } from "./Layout";
import { NotFoundPage } from "./NotFoundPage";

/** The list is the first screen and ships in the entry chunk; every other page is its own lazy chunk. */
export const routes = [
  {
    element: <Layout />,
    children: [
      { index: true, element: <Navigate to="/contacts" replace /> },
      { path: "contacts", element: <ContactsPage /> },
      {
        path: "contacts/new",
        lazy: async () => ({
          Component: (await import("@/features/contacts/ContactEditorPage")).ContactEditorPage,
        }),
      },
      {
        path: "contacts/:id",
        lazy: async () => ({
          Component: (await import("@/features/contacts/ContactDetailPage")).ContactDetailPage,
        }),
      },
      {
        path: "contacts/:id/edit",
        lazy: async () => ({
          Component: (await import("@/features/contacts/ContactEditorPage")).ContactEditorPage,
        }),
      },
      {
        path: "groups",
        lazy: async () => ({
          Component: (await import("@/features/groups/GroupsPage")).GroupsPage,
        }),
      },
      {
        path: "trash",
        lazy: async () => ({
          Component: (await import("@/features/trash/TrashPage")).TrashPage,
        }),
      },
      {
        path: "duplicates",
        lazy: async () => ({
          Component: (await import("@/features/duplicates/DuplicatesPage")).DuplicatesPage,
        }),
      },
      {
        path: "exchange",
        lazy: async () => ({
          Component: (await import("@/features/exchange/ExchangePage")).ExchangePage,
        }),
      },
      {
        path: "birthdays",
        lazy: async () => ({
          Component: (await import("@/features/birthdays/BirthdaysPage")).BirthdaysPage,
        }),
      },
      {
        path: "keep-in-touch",
        lazy: async () => ({
          Component: (await import("@/features/relationships/KeepInTouchPage")).KeepInTouchPage,
        }),
      },
      {
        path: "interactions",
        lazy: async () => ({
          Component: (await import("@/features/relationships/InteractionLogPage"))
            .InteractionLogPage,
        }),
      },
      {
        path: "companies",
        lazy: async () => ({
          Component: (await import("@/features/relationships/CompaniesPage")).CompaniesPage,
        }),
      },
      {
        path: "settings",
        lazy: async () => ({
          Component: (await import("@/features/settings/SettingsPage")).SettingsPage,
        }),
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];

// "/" opens the list: rewritten before the router starts, so the first paint is the list itself and not an empty
// frame that `<Navigate>` replaces one render later (performance.md: LCP). `<Navigate>` stays for in-app links.
if (location.pathname === "/")
  history.replaceState(history.state, "", `/contacts${location.search}${location.hash}`);

export const router = createBrowserRouter(routes);
