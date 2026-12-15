# Status

What works, what waits, what is missing, per milestone of [plan.md](plan.md). As of 2026-12-15.

| Milestone | Branch                         | State                     | Notes                                                                                                                                                                     |
| --------- | ------------------------------ | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M0        | `chore/bootstrap`              | done                      | tooling, CI, community files, docs; tokens, shell, PL/EN, theme, Dexie schema, PWA shell                                                                                  |
| M1        | `feat/contacts-core`           | done                      | list with A–Z index and favourites, detail, editor, E.164, delete with undo, sample data                                                                                  |
| M2        | `feat/groups-search`           | done                      | groups, fuzzy search, photo cropper, socials, map links, copy, live phone flag, 30-day trash                                                                              |
| M3        | `feat/exchange-tidy-birthdays` | done                      | vCard 2.1/3.0/4.0, CSV with mapping, JSON backup and restore, QR code                                                                                                     |
| M4        | `feat/exchange-tidy-birthdays` | done                      | duplicates by number, e-mail or name; side-by-side merge without loss, undo                                                                                               |
| M5        | `feat/exchange-tidy-birthdays` | done                      | widget (today, week, month), list with ages, Web Notifications, `.ics`                                                                                                    |
| M6        | `feat/cloud-sync`              | built, waits for Firebase | Google and e-mail link sign-in, Dexie ↔ Firestore sync (last write wins), indicator, rules tested on the emulator in CI; off until the owner sets the Firebase variables  |
| M7        | `chore/launch`                 | done (images with M8)     | Lighthouse mobile 99–100 (fonts subset, one-frame first paint); CSP clean (Zod without JIT); `APP_URL`; history scanned for keys (none); README comparison and departures |

## Waiting for the owner

- Visibility: the repository is **public** (it was before the rebuild); `open-source.md` keeps a product private
  until `v1.0.0`. The owner decides whether to switch it to private now.
- GitHub settings from [repository.md](repository.md).
- Firebase project and the DNS record for `contact-manager.damreboot.pl`.
