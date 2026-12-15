# Deployment

How Circlewise is released and hosted. The repository settings that go with it are in [repository.md](repository.md).

## Flow

| Event             | Workflow      | What happens                                                                  |
| ----------------- | ------------- | ----------------------------------------------------------------------------- |
| pull request      | `ci.yml`      | format, lint, typecheck, unit, audit, e2e                                     |
| push to `develop` | `deploy.yml`  | CI without e2e, build (artifact `dist-<run id>`), no upload                   |
| push to `main`    | `deploy.yml`  | CI with e2e, build, upload to Firebase Hosting, `pnpm health`                 |
| tag `v*`          | `release.yml` | CI with e2e, build, GitHub Release with the zipped build and `SHA256SUMS.txt` |
| Monday 06:00 UTC  | `weekly.yml`  | `pnpm health` against the live demo; a failure opens a `weekly-failure` issue |

## Releasing a version

1. On a working branch: bump `version` in `package.json`, run `pnpm changelog`, commit
   `chore(release): vX.Y.Z`, merge it into `develop` with its PR.
2. Release PR `develop` → `main`, merged with **Create a merge commit**, then fast-forward `develop` to `main`.
3. Tag the merge commit of `main`: `git tag -a vX.Y.Z -m "vX.Y.Z" && git push origin vX.Y.Z`.

## Hosting

Firebase Hosting (Spark plan), `contact-manager.damreboot.pl`, serving `dist/`. `firebase.json` sets the security
headers, caching (`/assets/**` for a year, HTML `no-cache`) and the SPA rewrite. By hand:
`pnpm deploy:firebase [<project>]` builds, deploys Hosting and the Firestore rules (`firestore.rules`) and runs the
health check.

**Rollback:** Firebase console → Hosting → release history → roll back (instant).

## Variables and secrets

There is no secret: the deploy job signs in to Google Cloud without a key (Workload Identity Federation, the
`google-github-actions/auth` step), because the owner's organisation blocks service account JSON keys
(`iam.disableServiceAccountKeyCreation`). firebase-tools uses the credentials that step writes for Hosting and for
`firestore.rules`. The app reads only the public Firebase web config of the optional sync (built into the bundle on purpose; the
security rules protect the data); the rest is read by the scripts.

| Name                             | Kind     | Where                      | Required  | Empty means                                                               |
| -------------------------------- | -------- | -------------------------- | --------- | ------------------------------------------------------------------------- |
| `APP_URL`                        | variable | repository, `.env.local`   | no        | `https://contact-manager.damreboot.pl`                                    |
| `FIREBASE_PROJECT`               | variable | `production`, `.env.local` | deploy    | the deploy stops with a message                                           |
| `GCP_SERVICE_ACCOUNT`            | variable | `production`               | CI deploy | the upload fails (a laptop uses `firebase login`)                         |
| `GCP_WORKLOAD_IDENTITY_PROVIDER` | variable | `production`               | CI deploy | the upload fails (a laptop uses `firebase login`)                         |
| `VITE_FIREBASE_API_KEY`          | variable | repository, `.env.local`   | no        | sync is off in the build                                                  |
| `VITE_FIREBASE_APP_ID`           | variable | repository, `.env.local`   | no        | sync is off in the build                                                  |
| `VITE_FIREBASE_PROJECT_ID`       | variable | repository, `.env.local`   | no        | sync is off; mirror of `FIREBASE_PROJECT` (Vite reads `VITE_` names only) |
| `VITE_FIREBASE_AUTH_DOMAIN`      | variable | repository, `.env.local`   | no        | the app's own address (Firebase Hosting serves `/__/auth`)                |
