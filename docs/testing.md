# Testing

How the tests are organised and run. When they run (pull request, `main`, tags) is in
[deployment.md](deployment.md); the standard is `reops/standards/testing.md`.

## Unit tests: `pnpm test`

Vitest with jsdom, next to the code (`src/domain/contact.ts` → `src/domain/contact.test.ts`). They cover the logic
without a browser: the contact schema, the settings repository, the Redux slices, language detection and the theme,
and from M1 on the phone normalisation, the vCard and CSV codecs, duplicate detection and the birthday dates.
IndexedDB is provided by `fake-indexeddb` (`src/test-setup.ts`); each test file opens its own database name.

## End-to-end tests: `pnpm test:e2e`

Playwright in `tests/e2e/`, against the production build served by `vite preview` on port 4186 with the production
headers (CSP from `firebase.json`) and the real service worker. Two projects: `desktop` (1440 × 900) and `mobile`
(Pixel 7).

| File                     | Proves                                                                                                                                 |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `helpers.ts`             | `ROUTES`, `trackErrors(page)`, `blockExternalRequests(page)`                                                                           |
| `smoke.spec.ts`          | every route answers 200 with one visible `<h1>`, no console error, no horizontal scroll, **no request to another host**; the skip link |
| `a11y.spec.ts`           | axe, WCAG 2.2 AA, light and dark, every route                                                                                          |
| `reduced-motion.spec.ts` | no running animation with `prefers-reduced-motion: reduce`                                                                             |
| `offline.spec.ts`        | after the first visit the service worker serves every screen with the network off                                                      |
| `theme.spec.ts`          | the theme and the language switch apply at once and survive a reload                                                                   |

There is no `cookies.spec.ts`: the app sets no cookie and asks for no consent ([decisions.md](decisions.md)); the
"no network" assertion in the smoke test replaces it. Sync (M6) is tested against the Firebase emulators, never
against a real project.

The first run needs the browser: `pnpm exec playwright install chromium`.
