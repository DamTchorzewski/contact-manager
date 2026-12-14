# Contact Manager plan

Roadmap from the old course Phonebook to the public `v1.0.0`, written on 2026-12-14 before the rebuild. The
architecture choices are recorded in [adr/](adr/) and indexed in [decisions.md](decisions.md); what is done is in
`status.md` (from M0). Standards: `reops/standards/` (above all `open-source.md`, `git.md`, `workflows.md`,
`testing.md`, `firebase-hosting.md`, `accessibility.md`).

## Where it comes from

The repository was `Phonebook` (2023, GoIT React course, homework 8): React 18, Redux Toolkit, redux-persist and axios
against the course's contacts API, which needs an account on someone else's server. It was renamed to
`contact-manager` on 2026-12-14 and rebuilt in place, so the 41 old commits stay in the history. A copy of the old
code is also kept in `reops/code-learning-platform/projects/react/lesson-08-phonebook`.

## Product

**Contact Manager** is a local-first, open-source address book that runs in the browser: contacts with groups,
favourites, photos and birthdays, fuzzy search, clean phone numbers, duplicate merging and vCard/CSV import and export.
It works offline as an installable app without an account; signing in is optional and only adds sync between devices.

- Repository: `contact-manager`, MIT, holder DamReboot IT Damian Chabracki, `0.x` until the launch.
- About: `Local-first, open-source contact manager. Groups, birthdays, duplicate merge and vCard/CSV import that work
offline in your browser, with optional sync.`
- Topics: `react`, `typescript`, `contacts`, `address-book`, `local-first`, `pwa`, `indexeddb`, `dexie`,
  `redux-toolkit`, `vcard`, `firebase`, `offline-first`, `open-source`.
- Competes with: Google Contacts, iCloud Contacts, Monica (self-hosted CRM), the phone's own address book. The edge:
  no account needed, the data stays in the browser, clean import and export in open formats, free.
- Live demo: `contact-manager.damreboot.pl` on Firebase Hosting (`standards/firebase-hosting.md`), seeded with sample
  contacts on first visit.

## Scope of v1.0

**Must-have**

1. Contacts: create, edit, delete, first and last name, nickname, company, job title, several phones with a label
   (Mobile, Work, Home, Other), several e-mails, several addresses, website, social profile links, birthday, notes.
2. Phone numbers normalised to E.164 with `libphonenumber-js`, a default region from the settings, display in the
   national or international format; while typing, the number is formatted live and the country flag is shown.
3. Groups as tags (many per contact, a colour each), favourites, sorting by first or last name, an A–Z side index.
4. Quick actions on a contact: call (`tel:`), write (`mailto:`), copy a number or address, open an address in Google
   Maps or OpenStreetMap, show a QR code with the contact as a vCard (scan it with a phone to save it).
5. Fuzzy search (`fuse.js`) over names, nickname, company, e-mails, phones (also by digits only) and notes.
6. Avatars: a photo picked or dropped, cropped square in a cropper and compressed to WebP in the browser; coloured
   initials otherwise (the colour follows from the name, so it is stable).
7. Trash: a deleted contact shows an Undo toast, goes to the trash, can be restored from there and is removed for
   good after 30 days (checked on every start).
8. Import and export: vCard 3.0/4.0 (read 2.1 too) that iOS, Android and Google Contacts accept and produce, CSV
   (Google and Outlook column sets plus a column mapping), a full JSON backup that restores everything.
9. PL and EN, light and dark theme, keyboard use and WCAG 2.2 AA.
10. PWA: installable, works offline, updates itself after a release; 100% usable without an account.

**Not in v1.0**: sharing contacts with other users, CardDAV, a native app, contact history or CRM notes (ideas for
`1.x`).

## Owner requirements checklist

Every requirement the owner listed, and the milestone that delivers it.

| Area             | Requirement                                                                                    | Milestone |
| ---------------- | ---------------------------------------------------------------------------------------------- | --------- |
| Contacts         | first/last name, nickname, company, job title, notes, website, birthday                        | M1        |
| Contacts         | many phones with labels (Mobile, Work, Home), many e-mails, many addresses                     | M1        |
| Contacts         | social profile links                                                                           | M2        |
| Contacts         | avatar upload with a cropper and client-side compression, or coloured initials                 | M2        |
| Contacts         | favourites; many tags/groups per contact                                                       | M1, M2    |
| Contacts         | quick actions: `tel:`, `mailto:`, copy                                                         | M1, M2    |
| Search and tidy  | fuzzy search over name, number, company, e-mail, notes                                         | M2        |
| Search and tidy  | A–Z side index                                                                                 | M1        |
| Search and tidy  | duplicates by E.164 number or e-mail, side-by-side compare, merge without data loss            | M4        |
| Search and tidy  | trash emptied automatically after 30 days, Undo toast                                          | M1, M2    |
| Reminders        | upcoming birthdays widget (today, this week, this month), optional Web Notifications           | M5        |
| Exchange         | vCard 3.0/4.0 import and export compatible with iOS, Android, Google Contacts                  | M3        |
| Exchange         | CSV with column mapping; full JSON backup and restore                                          | M3        |
| Exchange         | QR code (vCard) of a contact                                                                   | M3        |
| Exchange         | address opens in Google Maps or OpenStreetMap                                                  | M2        |
| Exchange         | live phone formatting with the country flag (`libphonenumber-js`)                              | M2        |
| Offline and sync | 100% usable without an account (IndexedDB/Dexie)                                               | M0, M1    |
| Offline and sync | optional sign-in (Firebase Auth: Google, e-mail), device sync, last write wins, sync indicator | M6        |
| Offline and sync | PWA install, PL/EN, light/dark                                                                 | M0        |

## Review against the standards (2026-12-14)

A pass over every file of `reops/standards`, the repository, its history and the owner's feature list. What was
missing, and where it is handled:

| Gap                                                                                                                                                                    | Where it is handled                                                                                                                  |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| owner features not in the first plan: QR code, map links, live phone format with a flag, socials, 30-day trash, birthday widget with Web Notifications, sync indicator | added to the scope and the checklist above (M2, M3, M5, M6)                                                                          |
| the repository is public while `open-source.md` keeps a product private until `v1.0.0`                                                                                 | owner decision, listed in Owner steps; nothing changed                                                                               |
| the old history holds `node_modules/`, `dist/` and `assets/` builds of the course app (no keys found)                                                                  | left as is (no rewrite of a public history); `gitleaks detect` again before the launch (M7)                                          |
| `main` still has the old course code: Dependabot reports about 109 alerts there                                                                                        | they go away with the first release PR into `main` (owner word)                                                                      |
| the sync needs the public Firebase web config                                                                                                                          | M6: `VITE_FIREBASE_*` names, empty, in `.env.example`, a row each in `docs/deployment.md`, repository variables on GitHub (`env.md`) |
| `connect-src` of the CSP has to name the Auth and Firestore hosts                                                                                                      | M6, one host per service (`security.md`)                                                                                             |
| a one-app repository names its address `APP_URL` (`env.md`), this one uses `SITE_URL`                                                                                  | M7: rename in the code, `.env.example`, the workflows and GitHub in one change                                                       |
| error tracking for an application with users (`testing.md`) against no telemetry by default (`open-source.md`)                                                         | the open-source rule wins: no error tracking; written as a departure in the README (M7)                                              |
| Lighthouse mobile ≥ 95 and the rest 100 (`performance.md`)                                                                                                             | M7 launch check                                                                                                                      |
| dialogs trap and return focus (`accessibility.md`)                                                                                                                     | native `<dialog>` with `showModal()` for the cropper, QR and merge; confirmations via the browser                                    |
| launch steps: labels, Discussions, CodeQL, Private vulnerability reporting, social preview, hero GIF                                                                   | M7 and the owner steps in `docs/repository.md`                                                                                       |

## Architecture

```
src/
  app/          providers, router, layout, PWA update prompt, i18n
  features/
    contacts/   list, detail, editor, A–Z index
    groups/     labels, colours, membership
    search/     Fuse index, filters
    avatars/    picker, crop, resize
    import-export/  vCard, CSV, JSON backup, column mapping
    duplicates/ detection, merge
    birthdays/  upcoming list, reminders, .ics
    sync/       sign-in UI and the sync service (lazy chunk)
    settings/   region, language, theme, data
  domain/       framework-free TypeScript, unit-tested: contact model, phone, vCard, CSV, duplicates, birthdays
  db/           Dexie schema, migrations, repositories, seed
  store/        Redux Toolkit: UI slices and domain logic, no copy of the contacts
```

- **IndexedDB through Dexie is the single store of the data** ([ADR 0002](adr/0002-dexie-as-the-single-local-store.md)).
  Components read it with `useLiveQuery`; every write goes through a repository in `src/db/` that stamps
  `updatedAt` and marks the record dirty for sync.
- **Redux Toolkit holds UI state and domain logic only** ([ADR 0003](adr/0003-redux-toolkit-for-ui-state-only.md)):
  filters, sort, selection, dialogs, the import wizard, the merge session, settings. No contact list in Redux, no RTK
  Query over the local database.
- **Sync is a separate service** ([ADR 0004](adr/0004-optional-firestore-sync-service.md)), loaded only after
  sign-in: it pushes dirty records and pulls remote changes with a cursor, last writer wins per record, deletes are
  tombstones. Firestore's own persistent cache stays off; Dexie is the only local copy.
- The domain code (phones, vCard, CSV, duplicates, birthdays) has no React and no Dexie, so it is tested with Vitest
  alone.

## Stack (versions checked on 2026-12-14)

React 19.3, TypeScript strict, Vite 8, React Router 8, Redux Toolkit 2.16 + React Redux 9, Dexie 4.4 +
`dexie-react-hooks`, Zod 4 (schemas of the contact, the backup and the import), `fuse.js` 7, `libphonenumber-js`
(the `min` metadata), `papaparse` 5, an own vCard codec ([ADR 0006](adr/0006-own-vcard-codec.md)), i18next +
react-i18next, Tailwind CSS 4, Radix-based primitives restyled with own tokens, lucide-react icons,
`vite-plugin-pwa` 2 (Workbox), Firebase JS SDK 13 (Auth + Firestore, lazy). Tests: Vitest + Testing Library +
`fake-indexeddb`, Playwright with axe (WCAG 2.2 AA, light and dark), an offline test and the Firebase emulators for
sync.

## Standards departures (to write in the README)

- The demo is a working application, not a preview of a client site: it is indexable and has no `SITE_PREVIEW`.
- No cookies and no consent banner: nothing optional is stored remotely. `cookies.spec.ts` is replaced by a "no
  network" test proving that, signed out, no request leaves the origin.
- The app is installable and works offline (service worker), unlike client sites.
- `connect-src` allows the Firebase Auth and Firestore hosts, used only after the user signs in.

## Milestones

Each milestone is one working branch; to keep the pull requests few, neighbouring milestones may share one pull
request into `develop` (`standards/git.md`); a release `v0.<n>.0`
follows when the owner says so.

| #   | Branch                  | Delivers                                                                                                                                                                   | Done when                                                                  |
| --- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| M0  | `chore/bootstrap`       | the old code removed; React 19 + TS + Vite, tooling, CI, community files, docs; design tokens, app shell, PL/EN, theme, Dexie schema, PWA shell                            | `pnpm check` and e2e (smoke, a11y, offline) green; README skeleton         |
| M1  | `feat/contacts-core`    | contact list, detail, editor (phones, e-mails, addresses), E.164 normalisation, favourites, delete with undo, A–Z index, sample data                                       | CRUD e2e passes offline; phone and schema unit tests                       |
| M2  | `feat/groups-search`    | groups with colours, fuzzy search, filters and sort in Redux, avatars (cropper, WebP), social links, map links, copy, live phone format with flag, trash with 30-day purge | search finds by typo and by digits; group, avatar and trash e2e            |
| M3  | `feat/import-export`    | vCard 2.1/3.0/4.0 import, 3.0/4.0 export, CSV import with mapping and export, JSON backup and restore, QR code of a contact                                                | round-trip tests (vCard, CSV, JSON) over a fixture set; e2e imports a file |
| M4  | `feat/duplicates-merge` | duplicate candidates, merge preview, merge with undo                                                                                                                       | detection unit-tested on fixtures; e2e merges two contacts                 |
| M5  | `feat/birthdays`        | upcoming birthdays widget (today, week, month), age, reminders (in-app + Web Notifications), `.ics` export                                                                 | date logic tested with a fake clock (leap day, year end)                   |
| M6  | `feat/cloud-sync`       | optional sign-in (Google, e-mail), sync service Dexie ↔ Firestore, sync indicator, security rules, sign-out wipes or keeps the local copy                                  | emulator tests: two clients converge, rules deny other users               |
| M7  | `chore/launch`          | performance budget, a11y audit, README with hero GIF, social preview, docs, `v1.0.0`                                                                                       | the `open-source.md` launch checklist is complete                          |

## Risks

| Risk                                                 | Answer                                                                                       |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| the browser evicts IndexedDB                         | ask for `navigator.storage.persist()`, show the state in settings, remind to export a backup |
| vCard files from phones vary (2.1, charsets, photos) | own codec with a fixture set from Google, iOS, Android and Outlook exports                   |
| a conflict between two devices loses an edit         | last writer wins per contact with `updatedAt` from the server clock; documented in ADR 0004  |
| `libphonenumber-js` metadata is large                | the `min` metadata, loaded in the contacts chunk                                             |
| Firebase SDK weighs on the first load                | loaded only after the user opens the sign-in; signed-out users never download it             |

## Owner steps

The repository is public today while `open-source.md` says private until `v1.0.0`: the owner decides whether to switch
it. Then: the Firebase project (Hosting, Auth, Firestore) and the `contact-manager.damreboot.pl` DNS record; GitHub
settings and secrets from `docs/repository.md` (written in M0).
