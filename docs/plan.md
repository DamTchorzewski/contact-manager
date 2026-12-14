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

1. Contacts: create, edit, delete (with undo), several phones, e-mails, addresses, company, notes, website.
2. Phone numbers normalised to E.164 with `libphonenumber-js`, a default region from the settings, display in the
   national or international format.
3. Groups (labels with a colour), favourites, sorting by first or last name, A–Z index.
4. Fuzzy search (`fuse.js`) over names, company, e-mails, phones (also by digits only) and notes.
5. Avatars: a photo picked or dropped, cropped square and resized to WebP in the browser; initials otherwise.
6. Import and export: vCard 3.0/4.0 (read 2.1 too), CSV (Google and Outlook column sets plus a column mapping), a full
   JSON backup that restores everything.
7. PL and EN, light and dark theme, keyboard use and WCAG 2.2 AA.
8. PWA: installable, works offline, updates itself after a release.

**Killer features**

1. **Duplicate detection and merge**: candidates by the same E.164 number, the same e-mail or a similar name, shown as
   pairs with a field-by-field merge preview; merge keeps every phone and e-mail.
2. **Birthdays with reminders**: an "upcoming" list, age, a reminder N days before (in-app on open, plus a
   system notification when allowed) and an `.ics` export of all birthdays for any calendar.
3. **Optional sync**: sign in (Firebase Auth) to sync between devices through Firestore; without it nothing leaves
   the browser.

**Not in v1.0**: sharing contacts with other users, CardDAV, a native app, contact history or CRM notes (ideas for
`1.x`).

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

Each milestone is one working branch and one pull request into `develop` (`standards/git.md`); a release `v0.<n>.0`
follows when the owner says so.

| #   | Branch                  | Delivers                                                                                                                                        | Done when                                                                  |
| --- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| M0  | `chore/bootstrap`       | the old code removed; React 19 + TS + Vite, tooling, CI, community files, docs; design tokens, app shell, PL/EN, theme, Dexie schema, PWA shell | `pnpm check` and e2e (smoke, a11y, offline) green; README skeleton         |
| M1  | `feat/contacts-core`    | contact list, detail, editor (phones, e-mails, addresses), E.164 normalisation, favourites, delete with undo, A–Z index, sample data            | CRUD e2e passes offline; phone and schema unit tests                       |
| M2  | `feat/groups-search`    | groups with colours, fuzzy search, filters and sort in Redux, avatars (crop, WebP)                                                              | search finds by typo and by digits; group and avatar e2e                   |
| M3  | `feat/import-export`    | vCard 2.1/3.0/4.0 import, 3.0/4.0 export, CSV import with mapping and export, JSON backup and restore                                           | round-trip tests (vCard, CSV, JSON) over a fixture set; e2e imports a file |
| M4  | `feat/duplicates-merge` | duplicate candidates, merge preview, merge with undo                                                                                            | detection unit-tested on fixtures; e2e merges two contacts                 |
| M5  | `feat/birthdays`        | upcoming birthdays, age, reminders (in-app + notification), `.ics` export                                                                       | date logic tested with a fake clock (leap day, year end)                   |
| M6  | `feat/cloud-sync`       | optional sign-in (Firebase Auth), sync service Dexie ↔ Firestore, security rules, sign-out wipes or keeps the local copy (the user chooses)     | emulator tests: two clients converge, rules deny other users               |
| M7  | `chore/launch`          | performance budget, a11y audit, README with hero GIF, social preview, docs, `v1.0.0`                                                            | the `open-source.md` launch checklist is complete                          |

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
