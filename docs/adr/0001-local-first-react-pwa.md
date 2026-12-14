# Build Contact Manager as a local-first React PWA with no server of ours

Status: accepted
Date: 2026-12-14

## Context

The old Phonebook kept the contacts on the GoIT course server: no account meant no app, and the course API can go away
at any time. The rebuilt product promises that an address book works without an account and without a connection, and
that the data stays in the user's browser unless they choose to sync. It must be easy for outside contributors to build
and cost nothing to host. The owner's other open-source products cover Vue, Angular, .NET and Java; this one is React.

## Decision

- A static single-page app: **React 19**, strict **TypeScript**, **Vite 8**, **React Router 8** (data router, HTML5
  history), **Tailwind CSS 4** with own design tokens and Radix-based primitives.
- An installable **PWA** (`vite-plugin-pwa`, Workbox): the app shell and the assets are precached, so every screen
  works offline; a new release shows an "update ready" prompt instead of reloading under the user.
- **No server of ours.** The demo is static files on Firebase Hosting (headers such as the CSP need it); the only
  remote service is the optional sync of [ADR 0004](0004-optional-firestore-sync-service.md).
- The domain logic (contact model, phones, vCard, CSV, duplicates, birthdays) lives in `src/domain/` as framework-free
  TypeScript, unit-tested without a browser.

## Consequences

- Hosting is free and signed-out users send nothing anywhere; an e2e test fails on any request to another origin.
- The data is only as safe as the browser's storage: the app asks for persistent storage and makes the JSON backup easy.
- The service worker must be handled with care at each release (versioned precache, update prompt).

## Alternatives considered

- **Keep the course API**: needs an account on a server we do not own; the opposite of local-first.
- **Next.js or Remix with a server**: server rendering buys nothing for a private address book and adds hosting.
- **A native app (React Native, Tauri)**: an install and store reviews; the PWA installs from the browser on every
  platform.
