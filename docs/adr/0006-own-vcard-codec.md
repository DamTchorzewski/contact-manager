# Read and write vCard with a small own codec

Status: accepted
Date: 2026-12-14

## Context

Import and export must handle files from Google Contacts, iCloud, Android and Outlook: vCard 2.1 (with
`QUOTED-PRINTABLE` and `CHARSET`), 3.0 and 4.0, folded lines, escaped commas and semicolons, inline base64 photos and
many contacts in one file. The `vcf` package was last released in 2023 and handles 3.0/4.0 only; `ical.js` parses vCard
but is built around iCalendar and does not write 2.1-era quirks back out cleanly.

## Decision

- An own codec in `src/domain/vcard/`: a tokenizer (unfolding, parameters, escaping, `QUOTED-PRINTABLE`, charsets via
  `TextDecoder`), a mapper from properties to the contact model (`FN`, `N`, `TEL`, `EMAIL`, `ADR`, `ORG`, `TITLE`,
  `BDAY`, `NOTE`, `URL`, `PHOTO`, `CATEGORIES`), and a writer for 3.0 (default, widest support) and 4.0.
- Unknown properties are kept in `extra` on the contact so an import followed by an export loses nothing.
- A fixture set of real-looking (anonymised) exports from each source is tested both ways in Vitest.

## Consequences

- About 400 lines of code that we own and test; no dependency to wait for.
- New quirks are added as a fixture and a test.

## Alternatives considered

- **`vcf`**: unmaintained since 2023, no 2.1.
- **`ical.js`**: larger, iCalendar-first API, would still need a mapper.
- **CSV only**: loses structure (several phones, addresses, photos) and is not what phones export.
