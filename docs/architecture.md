# Architecture

How Contact Manager is built and why. The reasons for each choice are in [adr/](adr/); the roadmap is in
[plan.md](plan.md), what works today in [status.md](status.md).

## The shape

A static single-page app and PWA with no server of ours ([ADR 0001](adr/0001-local-first-react-pwa.md)).

```
src/
  app/          router, layout (rail, tab bar, skip link), i18n, update prompt, 404
  components/   shared UI (PageHeader, EmptyState)
  features/     one folder per feature: contacts, birthdays, settings (M0); groups, search, avatars,
                import-export, duplicates, sync (later milestones)
  domain/       framework-free TypeScript, unit-tested: the contact model; phones, vCard, CSV, duplicates,
                birthdays as they arrive
  db/           Dexie schema and repositories (settings in M0)
  store/        Redux Toolkit: slices, the listener middleware, typed hooks
  locales/      en.json, pl.json
  lib/          small helpers (class names, theme)
  styles/       main.css: the tokens (light and dark) and Tailwind
```

## Where state lives

| What                                   | Where                                   | Read with              |
| -------------------------------------- | --------------------------------------- | ---------------------- |
| contacts, groups, photos               | IndexedDB (Dexie), `src/db/`            | `useLiveQuery`         |
| settings (theme, region, name order)   | IndexedDB `settings`, mirrored in Redux | `useAppSelector`       |
| theme and language for the first paint | `localStorage` (`cm.theme`, `cm.lang`)  | `public/theme-init.js` |
| UI state (filters, selection, dialogs) | Redux Toolkit, never persisted          | `useAppSelector`       |

- **Dexie is the single store of the data** ([ADR 0002](adr/0002-dexie-as-the-single-local-store.md)). Writes go
  through repositories in `src/db/`, which validate, stamp `updatedAt` and mark the record `dirty` for sync.
- **Redux holds UI state and domain workflows only** ([ADR 0003](adr/0003-redux-toolkit-for-ui-state-only.md)). Side
  effects of actions (saving a setting) run in the listener middleware of `src/store/index.ts`, so reducers stay pure.
- **Sync (M6)** is a separate service that reads and writes Dexie; the UI never talks to Firestore
  ([ADR 0004](adr/0004-optional-firestore-sync-service.md)).

## Start-up

1. `index.html` loads `public/theme-init.js`, which sets `data-theme` and `lang` from `localStorage` before the first
   paint (a file, not an inline script, because the CSP allows scripts from the origin only).
2. `src/main.tsx` initialises i18next (stored language, else the browser's, else English) and renders `App`.
3. `App` loads the settings from Dexie into the `settings` slice and applies the theme.
4. `UpdatePrompt` registers the service worker (`vite-plugin-pwa`, `registerType: "prompt"`): the shell and assets are
   precached; a new release shows "A new version is ready" and waits for the user.

## Security headers

`firebase.json` is the one source of the headers (CSP `default-src 'self'`, no inline script, `frame-ancestors
'none'`, `Permissions-Policy` blocking camera, microphone, geolocation, payment); `vite preview` sends the same
headers (`vite.config.ts`), so the e2e tests run under the production CSP.
