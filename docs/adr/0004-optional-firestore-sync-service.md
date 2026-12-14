# Sync through Firestore as a separate, optional service

Status: accepted
Date: 2026-12-14

## Context

Users want the same contacts on the phone and the laptop, but the app must stay fully usable without an account and
send nothing when signed out. Firestore has its own offline persistence (`persistentLocalCache`), which would be a
second local database next to Dexie with its own idea of what is pending.

## Decision

- Sign-in with **Firebase Auth** (Google and e-mail link) is optional; the Firebase SDK is a lazy chunk loaded only
  when the user opens the sign-in.
- After sign-in a **sync service** (`src/features/sync/`, no React) runs next to the app:
  - **push**: records with `dirty = 1` are written to `users/{uid}/contacts/{id}` (and `groups`, `avatars` as small
    WebP data) in batches, with `updatedAt: serverTimestamp()`; on success `dirty` is cleared;
  - **pull**: an `onSnapshot` query on `updatedAt > cursor` writes remote changes into Dexie; the cursor is kept in the
    `meta` table;
  - **conflicts**: last writer wins per record by the server `updatedAt`; deletes are tombstones (`deletedAt`) kept 30
    days so other devices see them;
  - the first sign-in on a device with local data asks: merge with the account, or replace the local copy.
- Firestore runs with the **memory cache only**; Dexie is the one local copy. Security rules allow a user to read and
  write only `users/{uid}/**`, validate the shape and size; they are tested with the emulator.
- Sign-out asks whether to keep the contacts on this device or remove them.

## Consequences

- The UI does not know about sync: it reads Dexie, which the service updates.
- Field-level merges are not done; a rare simultaneous edit of one contact on two devices keeps the later one.
- Firebase is the one third party; `docs/privacy.md` lists what is sent (the contacts of a signed-in user).

## Alternatives considered

- **Firestore persistent cache as the local store**: the data model would follow Firestore, and signed-out use would
  need a fake account.
- **CRDTs (Automerge, Yjs)**: field-level merging, but larger documents and a harder model for a small gain on contacts.
- **CardDAV**: an open standard and a good `1.x` idea, but needs a server and does not run in a browser without a proxy.
