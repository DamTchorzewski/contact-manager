# Front end

The look and the UI rules of Contact Manager. Tokens live in `src/styles/main.css`; the layout in
`src/app/Layout.tsx`.

## Direction

An address book on a desk: the light theme is a paper index card (warm paper `#f6f1e7`, card `#fffdf8`, ink
`#1d1b18`), the dark theme the same card under a lamp (`#121417`, `#1b1e22`, ink `#ece6da`). One accent, the red of
an index tab (`#a83b28` light, `#ee8a72` dark), used for the active navigation edge, the logo and primary actions.

## Type

- **Fraunces** (variable, self-hosted) for headings and contact names: a warm serif that reads like a written card.
- **Inter Tight** (variable, self-hosted) for the interface and data (numbers, e-mails).

## Layout

- Wide screens: a left rail (wordmark, navigation with an accent edge on the active item), content on the right.
- Phones: a top bar with the wordmark and a bottom tab bar (Contacts, Birthdays, Settings), clear of the safe area.
- One `<h1>` per page (`PageHeader`), a skip link to `#main`, focus rings in `--focus`.

## Rules

- Contrast: every text token pair meets WCAG 2.2 AA in both themes (checked by axe in the e2e tests).
- Segmented controls are real radio buttons (`Choice` in the settings page); never a `div` with a click handler.
- Motion is short and stops with `prefers-reduced-motion: reduce` (global rule in `main.css`).
- Every text is in `src/locales/en.json` and `pl.json`; no string in a component.
