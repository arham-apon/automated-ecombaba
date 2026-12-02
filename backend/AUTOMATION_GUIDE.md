# eComBaba automation guide

Black-box Playwright (TypeScript) tests for https://app.ecombaba.xyz. Run every command from `backend/`.

## 1. Sign in once (no passwords in code)

```powershell
npm run auth:admin
```
```powershell
npm run auth:staff
```

- **What happens:** a Chromium window opens on `/admin/login`.
  - You sign in yourself: the owner (Utsho, Arham Apon) for `admin`, or the staff test user for `staff`.
  - When the dashboard loads, the session is saved to `auth/admin.json` or `auth/staff.json`. Both are git-ignored and must never be shared.
- **Session expired:** every run starts by checking the session. If `/admin` redirects to login, the run stops and tells you to run `npm run auth:admin` again.
- **No staff session:** if `auth/staff.json` is missing or expired, only the permission tests are skipped.
- **Tests never sign out:** AL-A13 (sign-in, sign-out, password change) is skipped so the saved session stays valid.

## 2. Run tests

| What | Command |
|---|---|
| Everything on desktop D1 | `npm test` |
| One section on D1 + M1 (diff rule) | `npx playwright test tests/01_products.spec.ts --project=D1 --project=M1` |
| One test ID | `npx playwright test -g "PR-A01"` |
| Mobile and tablet checks only (`@mobile`) | `npm run test:mobile` |
| Every device | `npm run test:all` |
| Watch it run | add `--headed` |
| Offline sale tests (06 §C) | `$env:RUN_OFFLINE_TESTS='true'; npx playwright test tests/06_offline_operations.spec.ts` |

Devices: `D1` 1440×900 · `D2` 1366×768 · `D3-portrait` 768×1024 · `D3-landscape` 1024×768 · `M1` 375×812 · `M2` 320×640 · `M3` 430×932.

Tests run one at a time (`workers: 1`) because they share one live business.

## 3. Read the results

- **`latest/bugs/section_<nn>_<name>.md`**, one per section:
  - new bugs `S<nn>-xx` with severity, steps, expected/actual, API proof and D1 + M1 screenshots;
  - the re-test table with the original known-bug IDs;
  - passed tests;
  - failures still to triage;
  - skipped tests;
  - 5xx responses;
  - data created and whether it was cleaned up.
- **Other output:**
  - `latest/exports/` holds downloaded CSV/PDF files, checked for BOM, Bangla, leading zeros and formula injection.
  - `latest/screenshots/<section>/` holds bug screenshots.
  - `npm run report` opens the HTML report; traces are kept for failed tests.

## 4. Run ID, test data and clean-up

- **Run ID.** Every run gets a `RUN_ID`, printed at the start, e.g. `RUN_ID T3`.
  - All SW records carry it: `SW PROD Simple T3`, `SW INV Tee T3`, `SW PROMO Sale 10 T3`.
  - To pick it yourself: `$env:RUN_ID='T4'; npx playwright test …`
- **Registry.** Every record a test creates goes into `latest/state/run_<RUN_ID>.json`.
  - That keeps it safe when Playwright restarts a worker after a failure.
  - Later tests in the same run reuse those records instead of creating new ones.
- **Clean-up.** `globalTeardown.ts` runs once at the end and cleans each section that ran:

  | Section | What is cleaned |
  |---|---|
  | 01 | SW products archived; SW categories deleted (a category that still holds archived SW products is protected by the app and stays) |
  | 02 / 03 / 05 | SW stock written back to 0 ("Data correction · SW clean-up"), then archived |
  | 03 | Every active `SW PROMO …` promotion paused |
  | 04 | Delivery charge restored to 80 / 80 and checked with `GET /api/v1/admin/delivery-charges` (also after every test that saves) |
  | 05 | This run's SW alerts dismissed |

  - The log is written to `latest/bugs/section_<nn>_<name>.cleanup.txt` and copied into the report.
  - `$env:SKIP_CLEANUP='true'` keeps the data, for debugging only. Run without it afterwards, with the same RUN_ID, to clean up.
- **Tests that are not automated:** `test.fixme` marks a case that needs a real phone, a second store, a storefront or a completed sale. The reason is in the code and listed under "Skipped" in the report.

## 5. Safety rules built in

- **Test data:** new records are named `SW <SECTION> …` and removed after the run. Baseline records (QA100, OV …, RC …, ZZ …, the paused promotions) are never edited.
- **Settings put back:** delivery charge is reset to 80 / 80 and checked by GET; `SW PROMO` promotions are paused at the end.
- **No outward actions:** no SMS, WhatsApp, email or courier dispatch.

## 6. Layout

```
playwright.config.ts   globalSetup.ts   scripts/save-auth.mts
fixtures/base.ts       page, staffPage, secondPage, api, health (console errors + 5xx)
helpers/m-common.ts    the 12 M-common checks
helpers/api-audit.ts   captured API JSON, read-only GET, secret-leak scan
helpers/export-audit.ts
helpers/report.ts      reportBug / retest / dataCreated / screenshots
reporters/markdown-bug-reporter.ts
pages/  tests/
```
