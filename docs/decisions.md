# Decisions

The index of architecture decision records in [adr/](adr/) and the decisions that are not about architecture, with
the date and the reason. A changed decision gets a new row; the old one says it was replaced.

## Architecture decision records

| #                                                   | Decision                                                          | Status   |
| --------------------------------------------------- | ----------------------------------------------------------------- | -------- |
| [0001](adr/0001-local-first-react-pwa.md)           | Local-first React PWA with no server of ours                      | accepted |
| [0002](adr/0002-dexie-as-the-single-local-store.md) | IndexedDB through Dexie as the single local store                 | accepted |
| [0003](adr/0003-redux-toolkit-for-ui-state-only.md) | Redux Toolkit for UI state and domain logic, never a copy of data | accepted |
| [0004](adr/0004-optional-firestore-sync-service.md) | Optional sync through Firestore as a separate service             | accepted |
| [0005](adr/0005-store-phones-as-e164.md)            | Phone numbers stored as E.164 next to what the user typed         | accepted |
| [0006](adr/0006-own-vcard-codec.md)                 | Own vCard codec (2.1 read, 3.0/4.0 read and write)                | accepted |

## Other decisions

| Date       | Decision                                                                                                | Why                                                                                               |
| ---------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| 2026-12-14 | `Phonebook` renamed to `contact-manager` and rebuilt in place, history kept                             | the owner's open-source plan; the old code is also archived in `code-learning-platform`           |
| 2026-12-14 | MIT license, holder DamReboot IT Damian Chabracki (was Damian Tchorzewski), year 2023 kept              | the owner's open-source standard; the year is the year of the first commit                        |
| 2026-12-14 | the repository stays public until the owner decides (`open-source.md` says private until 1.0)           | it was public before the rebuild; changing the visibility is the owner's call                     |
| 2026-12-14 | no cookies and no consent banner; a "no network when signed out" e2e test instead                       | nothing optional is stored remotely                                                               |
| 2026-12-14 | the demo is indexable and has no preview mode                                                           | it is a product demo with sample data, not a client site waiting for approval                     |
| 2026-12-15 | the demo offers an "Add sample contacts" button on the empty list instead of seeding on the first visit | a first visit must not write data the user did not ask for; the plan said "seeded on first visit" |
| 2026-12-15 | Zod runs without its JIT (`config({ jitless: true })`)                                                  | the JIT probes `new Function`, a CSP violation without `'unsafe-eval'`                            |
| 2026-12-15 | `SITE_URL` renamed to `APP_URL`                                                                         | `env.md`: the single address of a one-app repository                                              |
| 2026-12-14 | PL and EN with i18next + react-i18next, language from the browser, switch in the header                 | the owner's audience is Polish, an open-source product needs English                              |
