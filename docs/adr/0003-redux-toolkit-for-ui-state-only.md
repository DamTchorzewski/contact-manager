# Use Redux Toolkit for UI state and domain logic, never as a copy of the data

Status: accepted
Date: 2026-12-14

## Context

With the data in Dexie ([ADR 0002](0002-dexie-as-the-single-local-store.md)) the app still has state that is not data:
the search query, filters, sort, multi-selection, open dialogs, the steps of the import wizard, a merge session, the
undo stack, settings mirrored for instant reads. The old code used Redux Toolkit for everything, including the server
data. Putting the contacts in Redux as well (or behind RTK Query over Dexie) would give two sources of truth that must
be kept in step by hand.

## Decision

- **Redux Toolkit 2** holds UI state and domain workflows: `ui` (dialogs, toasts), `filters` (query, group, favourites,
  sort), `selection`, `importWizard`, `merge`, `undo`, `sync` (status only: signed in, last sync, errors).
- **No contact, group or avatar is stored in Redux.** Components join the two: Dexie (`useLiveQuery`) gives the
  records, Redux gives the view parameters, a pure selector in `src/domain/` filters and sorts.
- Writes are plain async functions in `src/db/` repositories, called from components or from thunks that also update UI
  state (for example "delete with undo" writes a tombstone and pushes the undo entry).
- **No RTK Query** for the local database and no Redux persistence; settings live in Dexie and are loaded into the
  `settings` slice at start.

## Consequences

- One source of truth for data, one for UI state; Redux DevTools still show every user intention.
- Reducers and selectors are pure and unit-tested; the domain functions take arrays, not the store.
- A contributor must learn both Dexie live queries and Redux; `docs/architecture.md` explains where each piece goes.

## Alternatives considered

- **Everything in Redux, persisted to IndexedDB**: duplicates the data and rewrites it on every change.
- **RTK Query with a Dexie `queryFn`**: a cache over a local database that is already fast, with manual invalidation
  when sync writes in the background.
- **Zustand or only React state**: would work for the UI state, but Redux Toolkit was asked for, its DevTools help
  with the wizard and merge flows, and it keeps the portfolio's continuity with the old app.
