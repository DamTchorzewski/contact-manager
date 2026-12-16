# Front end

The look and the UI rules of Circlewise. Tokens live in `src/styles/main.css`; the layout in
`src/app/Layout.tsx`.

## Direction

A calm personal CRM (owner's concept, 2026-12-15): the dark theme is plum-black (paper `#141017`, card `#1e1823`, ink
`#f4ece3`) with a cream/peach accent (`#f5c9a3`) for primary actions and a lavender ring (`#c8b5f4`) for the
keep-in-touch rings, the avatar ring and focus. The light theme is warm cream (`#f7f1ea` paper, `#fffaf5` card, ink
`#221a27`) with a burnt-peach accent (`#96441f`) and a violet ring (`#8a6fd6`). The logo is a peach-to-lavender ring
around a dot (`public/favicon.svg`; `node scripts/icons.mjs` renders the PNG icons).

## Type

- **Inter Tight** (variable, self-hosted, Latin subsets) for everything: headings, the interface and data.

## Layout

- Wide screens: a top bar across the window (wordmark, one search for every page focused with Ctrl K or ⌘K,
  New contact, Import vCard/CSV, sync state), under it a left rail (navigation, groups as quick filters with
  counts, the next two birthdays) and the content. The contacts page hides its own search and New contact there.
- The contact detail: the first phone and e-mail as large chips with a copy button and a text button, then Edit,
  Favourite and Delete; a side column with the duplicate hint, vCard QR, insights and the private notes.
- Phones: a top bar with the wordmark and a bottom tab bar (Contacts, Keep in touch, Companies, Birthdays,
  Settings), clear of the safe area; the interaction log opens from Keep in touch.
- One `<h1>` per page (`PageHeader`), a skip link to `#main`, focus rings in `--focus`.

## Rules

- Contrast: every text token pair meets WCAG 2.2 AA in both themes (checked by axe in the e2e tests).
- Segmented controls are real radio buttons (`Choice` in the settings page); never a `div` with a click handler.
- Motion is short and stops with `prefers-reduced-motion: reduce` (global rule in `main.css`).
- Every text is in `src/locales/en.json` and `pl.json`; no string in a component.
