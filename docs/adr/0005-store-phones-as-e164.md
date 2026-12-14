# Store phone numbers as E.164 next to what the user typed

Status: accepted
Date: 2026-12-14

## Context

The same number appears as `600 100 200`, `+48600100200` and `0048 600-100-200`. Search by digits, duplicate
detection and vCard export all need one form. Some numbers cannot be parsed (short codes, extensions, a number from an
unknown country).

## Decision

- Each phone keeps `raw` (as typed or imported) and `e164` (`+48600100200`) when `libphonenumber-js` can parse it
  with the default region from the settings (`PL` by default); `type` (mobile, home, work, other) and an optional
  label.
- Display uses the national format for the default region and the international one for others; `tel:` links use
  E.164.
- An unparseable number is kept as typed, marked in the editor, and excluded from E.164-based duplicate detection.
- The `min` metadata of `libphonenumber-js` is used (validity by length, not by number range) to keep the bundle small.

## Consequences

- Search by digits and duplicate detection compare E.164; a change of the default region re-normalises numbers that
  had no country code (a migration on the settings change).
- Import never loses a number, even an unparseable one.

## Alternatives considered

- **Only the raw string**: no reliable duplicates or search by digits.
- **Only E.164**: loses what the user typed and fails on numbers that cannot be parsed.
- **`google-libphonenumber`**: the original port, about four times larger.
