# Changelog

All notable changes to Circlewise. Generated from the commits by [git-cliff](https://git-cliff.org); versions
follow [SemVer](https://semver.org).

## [1.0.1] - 2026-12-15

### Fixes

- **deps:** Security floors for glob and minimatch

### Documentation

- **repository:** The short description and the website link
- **images:** A new social preview in the shared layout

## [1.0.0] - 2026-12-15

### Features

- **app:** Add the app shell, design tokens, PL/EN, settings, Dexie schema and PWA
- **contacts:** Add the contact list, detail, editor and delete with undo
- **contacts:** Add groups, fuzzy search, photos, profile links and a 30-day trash
- **exchange:** Import and export vCard, CSV and a full JSON backup, with a QR code
- **duplicates:** Find contacts that may be one person and merge them without loss
- **birthdays:** Add the upcoming birthdays widget, reminders and a calendar export
- **sync:** Add optional sign-in and sync between devices through Firestore
- **relationships:** Store an interaction log, keep-in-touch cadence and how you met
- **app:** Name the app Circlewise and add groups, birthdays and an interaction log to the rail

### Fixes

- **app:** Keep the popups clear of the editor's save bar on phones
- **launch:** Run Zod without its JIT under the CSP and rename SITE_URL to APP_URL

### Performance

- **app:** Paint the first screen in one frame and load smaller font files
- **app:** Keep Zod, the merge undo and the sample data out of the entry chunk

### Documentation

- Plan the rebuild of Phonebook as contact-manager with ADRs
- **license:** Name DamReboot IT Damian Chabracki as the copyright holder
- Add community files, project docs and the README
- **plan:** Cover every owner requirement and mark M1 done
- **plan:** Record the review against the standards and where each gap is handled
- **readme:** Describe the features, the sync configuration and the rules tests
- Describe Circlewise, its relationship features and the new look
- **readme:** Add the banner, showcase, screenshots and the social preview image
- **readme:** Add the hero GIF and record the gitleaks scan
- **repository:** Record the GitHub About set on 2026-12-15 and the old Pages site
- **readme:** Use the shared header with the icon, name, badges and hero GIF
- **readme:** Put the icon next to the name

### Wip

- Relationship screens, card scan and new look (in progress)

