# Keep the data in IndexedDB through Dexie as the single local store

Status: accepted
Date: 2026-12-14

## Context

Contacts, groups, photos and settings must survive reloads and work offline. The old app kept them in Redux and
persisted the store with `redux-persist` to `localStorage`, which holds a few megabytes of strings and rewrites the
whole store on every change. Photos alone outgrow that. With optional sync on top, two local copies of the same data
(a persisted Redux store and a sync cache) would drift apart.

## Decision

- **IndexedDB through Dexie 4** is the one place the data lives on the device. Tables: `contacts`, `groups`,
  `avatars` (Blobs, separate so the list stays light), `settings`, `meta` (sync cursors, schema info).
- Components read with **`useLiveQuery`** (`dexie-react-hooks`): a write anywhere, also by the sync service in the
  background, re-renders the views that depend on it.
- Every write goes through a **repository** in `src/db/` that validates with the Zod schema, stamps `updatedAt`,
  sets `dirty: 1` for the sync service and turns a delete into a tombstone (`deletedAt`) when sync is on.
- Indexes: `id` (UUID v7 from the client), `[lastName+firstName]`, `*phonesE164`, `*emails`, `*groupIds`, `favorite`,
  `birthdayKey` (`MM-DD`), `updatedAt`, `dirty`.
- Schema changes are Dexie versions with an `upgrade` function, tested with `fake-indexeddb`.

## Consequences

- Hundreds of megabytes are fine; photos are stored as Blobs, not base64.
- The views never wait for the network; sync is invisible to them.
- Search runs on a Fuse index built from the live query, not in IndexedDB.

## Alternatives considered

- **redux-persist**: the old way; a single string in `localStorage`, size-limited, no queries, no Blobs.
- **RxDB, PouchDB or ElectricSQL**: built-in replication, but heavier, with their own server expectations, and
  replication to Firestore would still be custom.
- **SQLite in WASM (OPFS)**: powerful queries, but a large download and more complex for contributors; the data is
  small and the queries simple.
