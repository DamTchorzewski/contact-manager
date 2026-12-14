# Privacy

What Contact Manager stores and sends, as a checkable promise (`reops/standards/open-source.md`, Privacy). The
settings page says the same in one line.

- **No telemetry, analytics or crash reporting.** Nothing is on by default, and nothing exists to switch on.
- **Signed out, nothing leaves the browser.** The app makes no request to any host but its own origin; every e2e
  test fails if it does (`blockExternalRequests` in `tests/e2e/helpers.ts`), and the CSP allows `connect-src 'self'`
  only until sync exists.
- **What is stored, in this browser only:** contacts, groups, photos and settings in IndexedDB; the theme and the
  language in local storage (so the first paint is right). No cookies.
- **Signed in (optional, from M6):** the user's own contacts, groups and photos are synced to Firebase (Google) under
  their account, readable only by that account (Firestore security rules). Signing out asks whether to keep the local
  copy.
- **Third parties:** none while signed out. Fonts and icons are self-hosted.
- **Deleting:** delete contacts in the app, or clear the site's data in the browser.
