<h1 align="center"><img src="docs/images/logo.svg" alt="" width="40" height="40" align="absmiddle"> Circlewise</h1>

<p align="center"><b>An address book that lives in your browser and helps you keep in touch.</b><br>
Groups, birthdays, a keep-in-touch ring and an interaction log, duplicate merge and vCard/CSV import. Offline and without an account, with optional sync between devices.</p>

<p align="center">
  <a href="https://github.com/DamTchorzewski/contact-manager/actions/workflows/deploy.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/DamTchorzewski/contact-manager/deploy.yml?branch=main&style=flat&label=CI"></a>
  <a href="https://github.com/DamTchorzewski/contact-manager/releases"><img alt="Latest release" src="https://img.shields.io/github/v/release/DamTchorzewski/contact-manager?style=flat&color=8b6fd1&include_prereleases"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-8b6fd1?style=flat"></a>
  <a href="https://react.dev"><img alt="React 19" src="https://img.shields.io/badge/React-19-8b6fd1?style=flat"></a>
  <a href="https://www.typescriptlang.org"><img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-8b6fd1?style=flat"></a>
  <img alt="PWA offline" src="https://img.shields.io/badge/PWA-offline-8b6fd1?style=flat">
</p>

<p align="center"><img src="docs/images/boards/hero.png" alt="Circlewise on a laptop and a phone: a contact with a keep-in-touch ring, interaction log, QR code and insights, and the keep-in-touch list on the phone" width="100%"></p>

## About

Circlewise is a local-first, open-source contact manager (repository and package name: `contact-manager`). Your contacts are stored in your browser (IndexedDB),
the app works offline once installed, and nothing is sent anywhere unless you sign in to sync.

## Features

- **Contacts** with several labelled phones, e-mails and addresses, company, job title, nickname, birthday, notes,
  website and profile links; a photo cropped and compressed in the browser, or coloured initials.
- **Find and tidy**: fuzzy search over names, numbers, companies, e-mails and notes (typos and missing Polish letters
  allowed), an A–Z index, groups as coloured tags, favourites, a trash that empties itself after 30 days, Undo.
- **Keep in touch**: a cadence per person (every 7 to 365 days) shown as a ring, a list with the most overdue first,
  an optional daily reminder, an interaction log (meetings, calls, messages) per contact and for everyone, insights
  (first met, average gap, who introduced you), companies with their people.
- **Business card scan**: a photo of a card is read on the device (Tesseract.js, English and Polish, loaded only when
  used) and fills the new contact's fields; the image never leaves the browser.
- **Duplicates**: contacts sharing a number (E.164), an e-mail or a full name are compared side by side and merged
  without losing a single value.
- **Birthdays**: a widget for today, this week and this month, optional system notifications, an `.ics` calendar file.
- **Exchange**: vCard 3.0/4.0 import and export (reads 2.1; iPhone, Android and Google Contacts files), CSV with a
  column mapping, a full JSON backup, a QR code of any contact, addresses opened in Google Maps or OpenStreetMap.
- **Local-first**: no account needed; signed out, the app makes no request to any other host. Optional sign-in
  (Google or an e-mail link) syncs between devices through Firestore.
- **Installable and bilingual**: a PWA that works offline, Polish and English, light and dark, WCAG 2.2 AA.

## How it compares

Checked on 2026-12-15 on the vendors' own pages (Google Contacts Help, Apple Support, Monica's repository and site);
"not stated" means their pages do not say so. Corrections are welcome.

|                         | Circlewise                  | Google Contacts     | iCloud Contacts | Monica                          |
| ----------------------- | --------------------------- | ------------------- | --------------- | ------------------------------- |
| Account needed          | no                          | Google account      | Apple Account   | hosted sign-up, or self-hosted  |
| Where the data lives    | your browser; optional sync | Google              | Apple           | Monica's servers or your server |
| Open source             | MIT                         | no                  | no              | AGPL-3.0                        |
| Import                  | vCard, CSV, JSON backup     | vCard, CSV          | vCard           | not stated                      |
| Export                  | vCard, CSV, JSON backup     | vCard, CSV          | vCard           | yes (format not stated)         |
| Duplicate merge         | yes, side by side           | yes ("Merge & fix") | on iPhone       | not stated                      |
| Keep-in-touch reminders | yes                         | not stated          | not stated      | yes                             |
| Interaction history     | yes (timeline)              | edit history only   | not stated      | yes (journal and history)       |
| Business card scan      | on the device, offline      | not stated          | not stated      | not stated                      |

## Tech stack

|         |                                                                             |
| ------- | --------------------------------------------------------------------------- |
| Stack   | React 19, TypeScript 6 (strict), Vite 8, React Router 8                     |
| State   | Redux Toolkit (UI state only), Dexie + `useLiveQuery` (data)                |
| UI      | Tailwind CSS 4, Inter Tight (self-hosted), Lucide icons, i18next            |
| Data    | IndexedDB through Dexie; optional Firebase Auth + Firestore sync            |
| Tests   | Vitest, Testing Library, fake-indexeddb, Playwright, axe-core (WCAG 2.2 AA) |
| Hosting | Firebase Hosting (static), GitHub Actions                                   |

Code, comments, commits and `docs/` are in English.

## Screenshots

<p align="center"><img src="docs/images/hero.gif" alt="Circlewise in 14 seconds: sample contacts, a search, a profile with its keep-in-touch ring and timeline, the keep-in-touch list and the interaction log" width="100%"></p>

<p align="center"><img src="docs/images/boards/contacts.png" alt="The contact list with favourites, groups, the A–Z index and the birthdays card" width="100%"></p>

<p align="center"><img src="docs/images/boards/keep-in-touch.png" alt="Keep in touch: four people with their cadence rings, the most overdue first" width="100%"></p>

<p align="center"><img src="docs/images/boards/interactions.png" alt="The interaction log: meetings, calls and messages, newest first" width="100%"></p>

<p align="center"><img src="docs/images/boards/duplicates.png" alt="Two contacts that may be one person, compared field by field before merging" width="100%"></p>

<p align="center"><img src="docs/images/boards/birthdays.png" alt="Birthdays this month and later this year, with reminders" width="100%"></p>

<p align="center"><img src="docs/images/boards/phones.png" alt="Circlewise on three phones: the contact list, a contact and keep in touch" width="100%"></p>

All data in the images is invented sample data. Regenerate them with `pnpm readme:shots` and `pnpm readme:boards`.

## Quick start

```bash
pnpm install
pnpm dev            # http://localhost:5173
```

Requirements: Node 22 (`.nvmrc`), pnpm 11 (`packageManager`).

## Scripts

| Command                | What it does                                                        |
| ---------------------- | ------------------------------------------------------------------- |
| `pnpm dev`             | dev server                                                          |
| `pnpm build`           | typecheck, production build to `dist/`, service worker, size budget |
| `pnpm preview`         | serves `dist/` with the production headers on port 4186             |
| `pnpm check`           | format, lint, typecheck, unit tests                                 |
| `pnpm test`            | unit tests (Vitest)                                                 |
| `pnpm test:e2e`        | end-to-end tests (Playwright, desktop and mobile, light and dark)   |
| `pnpm test:rules`      | Firestore security rules on the emulator (needs Java 21)            |
| `pnpm changelog`       | regenerates `CHANGELOG.md` from the commits (git-cliff)             |
| `pnpm deploy:firebase` | builds, deploys to Firebase Hosting, runs `pnpm health`             |
| `pnpm health`          | read-only check of the live demo (headers, caching, TLS)            |

## Configuration

Everything works with no configuration. The optional sync reads the public Firebase web config
(`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_AUTH_DOMAIN`); left
empty, sync is off and the Firebase code is never downloaded. The deploy and health scripts read `APP_URL` and
`FIREBASE_PROJECT`. See [.env.example](.env.example) and [docs/deployment.md](docs/deployment.md).

## Structure

```
src/
  app/          ★ router, layout, i18n, update prompt
  components/   shared UI
  features/     ★ one folder per feature (contacts, birthdays, settings, …)
  domain/       ★ framework-free logic: the contact model and its rules
  db/           Dexie schema and repositories
  store/        Redux Toolkit slices and middleware
  locales/      ★ en.json, pl.json
  styles/       ★ main.css: tokens for light and dark
tests/e2e/      Playwright specs
tests/rules/    Firestore security rules tests (emulator)
firestore.rules the security rules of the optional sync
scripts/        build, deploy, health, icons and release scripts
docs/           documentation and ADRs
```

## Architecture

The data lives in IndexedDB (Dexie) and is read with live queries; Redux Toolkit holds only UI state; the optional
sync is a separate service between Dexie and Firestore. See [docs/architecture.md](docs/architecture.md) and the
decision records in [docs/adr/](docs/adr/).

## Branches and workflows

Work happens on `<type>/<topic>` branches merged into `develop` by pull request, and `develop` is released into
`main` (`reops/standards/git.md`, `workflows.md`). **Departures from the standards (and why):**

- No "Open site" button yet: the live demo starts with the release.
- No cookies and no consent banner, so no `cookies.spec.ts`; every e2e test instead fails on a request to another
  host, which proves nothing leaves the browser while signed out.
- A service worker: the app must work offline.
- The demo is an indexable product demo with sample data, not a preview of a client site (no `SITE_PREVIEW`).
- No error tracking (`testing.md` asks for it in an application with users): `open-source.md` forbids telemetry by
  default, and a local-first app sends nothing while signed out.
- The repository is public before `v1.0.0` (it was public before the rebuild); the owner decides.

## Documentation

| File                                    | What it covers                                |
| --------------------------------------- | --------------------------------------------- |
| [plan.md](docs/plan.md)                 | roadmap to `v1.0.0`: scope, milestones, risks |
| [status.md](docs/status.md)             | what works today, per milestone               |
| [architecture.md](docs/architecture.md) | how the app is built, where state lives       |
| [adr/](docs/adr/)                       | architecture decision records                 |
| [decisions.md](docs/decisions.md)       | the ADR index and the other decisions         |
| [frontend.md](docs/frontend.md)         | tokens, type, layout rules                    |
| [testing.md](docs/testing.md)           | unit and e2e tests                            |
| [deployment.md](docs/deployment.md)     | workflows, releases, hosting, variables       |
| [privacy.md](docs/privacy.md)           | what is stored and sent                       |
| [repository.md](docs/repository.md)     | GitHub and Firebase settings, owner checklist |

## Contributing

See [.github/CONTRIBUTING.md](.github/CONTRIBUTING.md); issues labelled `good first issue` are a good start.

## License

[MIT](LICENSE) © 2023 DamReboot IT Damian Chabracki.

---

<p align="center"><a href="https://damreboot.pl"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/damreboot/company-dark.svg"><img src="docs/images/damreboot/company-light.svg" alt="damreboot.pl: company website" height="36"></picture></a><a href="https://www.linkedin.com/in/damian-tchorzewski-3b2388275/"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/damreboot/linkedin-dark.svg"><img src="docs/images/damreboot/linkedin-light.svg" alt="LinkedIn: let's connect" height="36"></picture></a><a href="mailto:damianchabracki@gmail.com"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/damreboot/email-dark.svg"><img src="docs/images/damreboot/email-light.svg" alt="E-mail: write to me" height="36"></picture></a><a href="https://github.com/DamTchorzewski/contact-manager/releases"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/damreboot/release-dark.svg"><img src="docs/images/damreboot/release-light.svg" alt="MIT licence and the latest release" height="36"></picture></a></p>

<p align="center">
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/damreboot/engineered-dark.svg"><img src="docs/images/damreboot/engineered-light.svg" alt="" height="33" align="middle"></picture> Engineered by <b>Damian Chabracki</b> (DamReboot IT)
</p>
