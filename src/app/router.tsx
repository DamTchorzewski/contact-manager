import { createBrowserRouter, Navigate } from "react-router";
import { BirthdaysPage } from "@/features/birthdays/BirthdaysPage";
import { ContactsPage } from "@/features/contacts/ContactsPage";
import { SettingsPage } from "@/features/settings/SettingsPage";
import { Layout } from "./Layout";
import { NotFoundPage } from "./NotFoundPage";

export const routes = [
  {
    element: <Layout />,
    children: [
      { index: true, element: <Navigate to="/contacts" replace /> },
      { path: "contacts", element: <ContactsPage /> },
      { path: "birthdays", element: <BirthdaysPage /> },
      { path: "settings", element: <SettingsPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
