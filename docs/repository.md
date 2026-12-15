# Repository settings

What is set by hand on GitHub for `DamTchorzewski/contact-manager` (settings cannot live in the files), as an owner
checklist. The rules behind each item: `reops/standards/github-settings.md` and `reops/standards/open-source.md`.
Renamed from `Phonebook` on 2026-12-14 (GitHub redirects the old URL) and rebuilt in place; `develop` was created
the same day. The repository is **public**, as it was before; nothing below has been changed yet.

## About

Set on GitHub on 2026-12-15 (description and topics; the website is not changed yet).

- **Description:** `Circlewise: local-first personal CRM and contact manager: keep-in-touch reminders, interaction timeline, companies, business-card scan, duplicate merge and vCard/CSV, offline in your browser with optional sync.`
- **Website:** `https://contact-manager.damreboot.pl` (after the Firebase step below); today it still points at the old
  Netlify demo of the course app.
- **Topics (16):** `contacts`, `contact-manager`, `address-book`, `personal-crm`, `vcard`, `ocr`, `local-first`, `offline-first`, `pwa`, `indexeddb`, `dexie`, `react`, `typescript`, `redux-toolkit`, `firebase`, `open-source`
- Show _Releases_ and _Packages_, hide _Deployments_.

```bash
gh repo edit DamTchorzewski/contact-manager \
  --description "Circlewise: local-first personal CRM and contact manager: keep-in-touch reminders, interaction timeline, companies, business-card scan, duplicate merge and vCard/CSV, offline in your browser with optional sync." \
  --add-topic contacts,contact-manager,address-book,personal-crm,vcard,ocr,local-first,offline-first,pwa,indexeddb,dexie,react,typescript,redux-toolkit,firebase,open-source
# once the demo is live:
gh repo edit DamTchorzewski/contact-manager --homepage https://contact-manager.damreboot.pl
```

## Visibility (owner decision)

`open-source.md` keeps a product private until `v1.0.0`. This one was public before the rebuild. Either switch it
now (Settings → General → Danger Zone → Change visibility → Private) and back at the launch, or keep it public and
accept that the work in progress is visible. Nothing in the repository depends on the choice.

## Old leftovers

- [ ] **GitHub Pages** is still on from the branch `gh-pages` and serves the old 2023 course phonebook at
      https://damtchorzewski.github.io/contact-manager/. The owner decides whether to switch it off (Settings → Pages)
      and delete `gh-pages`.
- The old Netlify site `dt-goit-react-hw-08-phonebook` is outside GitHub; remove it in Netlify if it is no longer
  wanted.

## Checklist

- [ ] **1 Pull requests** (Settings → General → Pull Requests): _Allow merge commits_ (message: pull request title and
      description) and _Allow rebase merging_ on, _Allow squash merging_ off, _Automatically delete head branches_
      off; pull request creation: _Collaborators only_.
- [ ] **2 Rulesets** (Settings → Rules → Rulesets), solo profile:
  - `Protect history` on `main`, `develop`: restrict deletions, block force pushes; no bypass.
  - `Protect main` on `main`: require a pull request (0 approvals, dismiss stale, resolve conversations), merge method
    **merge** only, required checks `CI / Format, lint, types, unit tests, audit` and
    `CI / End-to-end (desktop + mobile, WCAG 2.2 AA, CSP, offline)`; bypass: Repository admin, pull requests only.
  - `Protect develop` on `develop`: the same pull request rule, merge method **rebase** only, the same two checks,
    branch up to date; bypass: Repository admin, always.
- [ ] **3 Environment `production`** (Settings → Environments → New environment): Deployment branches → Selected →
      `main`; secret `FIREBASE_SERVICE_ACCOUNT`, variable `FIREBASE_PROJECT` (see [deployment.md](deployment.md)).
- [ ] **4 Actions** (Settings → Actions → General): workflow permissions _Read repository contents and packages_;
      fork pull request workflows: _Require approval for all outside collaborators_.
- [ ] **5 Default branch** `main` (already).
- [ ] **6 Code security**: Dependabot alerts, Dependabot security updates, secret scanning, push protection (whatever
      the Free plan unlocks on a private repository). `.github/dependabot.yml` is in the repository.
- [ ] **Features**: Wiki off, Projects off, Issues on; Discussions stays off until the launch.
- [ ] **Labels**: `bug`, `enhancement`, `documentation`, `good first issue`, `help wanted`, `question`, `breaking`
      (the first six exist by default):

```bash
gh label create breaking --repo DamTchorzewski/contact-manager --color B60205 --description "Breaks a file format, setting or API"
```

## Firebase and DNS (owner)

1. Firebase console → **Add project** (Analytics off) → Build → Hosting → Get started.
2. Hosting → **Add custom domain** `contact-manager.damreboot.pl`; add the records Firebase shows at the DNS host of
   `damreboot.pl`.
3. Google Cloud → IAM → Service accounts → new account with the **Firebase Hosting Admin** and **Firebase Rules Admin** roles (the deploy also
   publishes `firestore.rules`) → Keys → JSON.
4. GitHub environment `production`: the JSON as `FIREBASE_SERVICE_ACCOUNT`, the project id as `FIREBASE_PROJECT`.

For the optional sync (M6), in the same Firebase project:

5. Build → **Authentication** → Get started → sign-in providers **Google** and **Email link (passwordless)**;
   Settings → Authorized domains: add `contact-manager.damreboot.pl`.
6. Build → **Firestore Database** → Create database (production mode, region `europe-central2`); the rules are deployed
   from the repository (`firestore.rules`) by every deploy.
7. Project settings → General → **Your apps** → add a Web app; its `apiKey`, `appId` and `projectId` go to the
   repository variables `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_APP_ID` and `VITE_FIREBASE_PROJECT_ID`
   ([deployment.md](deployment.md)). Google Cloud → APIs → Credentials: restrict that browser key to the
   `contact-manager.damreboot.pl` referrer. Until these three are set the build has sync switched off.

Until this is done a release to `main` fails at the upload step and the weekly health check fails (both visibly);
disable `Weekly` in Actions until the demo exists if the issue it opens is noise.

## At the launch (`v1.0.0`, after the checklist in [status.md](status.md))

- [ ] **Social preview** (Settings → General → Social preview): upload `docs/images/social-preview.png` (1280 × 640).
- [ ] **Discussions** on, categories: Announcements, Q&A, Ideas, Show and tell.
- [ ] **Private vulnerability reporting** on (Settings → Code security) and **CodeQL default setup**.
- [ ] Pull request creation: _All users_; fork workflows from first-time contributors need approval.
- [x] gitleaks 8.30.1 over the full history of every branch: no leaks (2026-12-15). The repository is already public.
- [ ] Add Circlewise to the `DamTchorzewski` profile README.
