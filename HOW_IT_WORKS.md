# How the eComBaba testing tool works

This explains the whole project in plain words, so you can explain it to someone else.
- **Part 1** is the big picture.
- **Part 2** explains each code file and folder: what it holds, what it does and how.

---

# Part 1 · The big picture

## What problem does it solve?

eComBaba's admin has many screens: products, stock, promotions, reports and more. Checking all of them by hand after every update takes days, and people miss things.

This tool checks them automatically. A program opens the real website in a browser, clicks and types like a person would, and writes down everything that goes wrong in plain language.

## The one-sentence version

> **A robot browser walks through the eComBaba admin following our written test plans, compares what it sees with what the server says is true, and turns every mismatch into a clear bug report that you read in a simple web page.**

## The three pieces

```
 ┌───────────────────────────┐     ┌──────────────────────────┐     ┌────────────────────────┐
 │  1. Test Desk (frontend)  │ ──► │  2. Control server       │ ──► │  3. Test robot         │
 │  The web page you click   │     │  (backend/server)        │     │  (Playwright tests)    │
 │  http://localhost:4545    │ ◄── │  starts runs, streams    │ ◄── │  opens app.ecombaba.xyz│
 │                           │     │  progress, serves results│     │  clicks, checks, writes│
 └───────────────────────────┘     └──────────────────────────┘     │  bug reports           │
                                                                     └────────────────────────┘
```

1. **The Test Desk** is a web page with buttons. You choose a section (for example Products) and screen sizes (desktop, phone …), then press **Start**. When the run ends, the page shows what broke.
2. **The control server** is a small program on your own computer. When you press Start, it launches the test robot, passes its progress to the page as it happens, and hands the page the results afterwards.
3. **The test robot** is Playwright, a well-known tool that drives a real Chrome browser. Our test files tell it what to do on each screen and what the correct result is.

## What happens when you press "Start"

1. **The page asks the server** to run, for example, "Products on Desktop and Phone".
2. **The server starts Playwright** with a fresh **run ID**, for example `UWZ1RI`.
3. **Before testing,** Playwright checks that you are signed in. It uses a saved sign-in, never your password.
4. **For each check** (e.g. "PR-B02 create a product and find it everywhere") the robot:
   - opens the page in a hidden browser at the chosen screen size;
   - clicks and types the way a person would;
   - reads what the page shows;
   - quietly asks the server's API for the true numbers (read-only);
   - compares the two. If they differ, it records a bug with:
     - the steps to see it yourself;
     - what should happen and what happened instead;
     - proof from the server;
     - screenshots on desktop and phone.
5. **Every result streams to the page** while it runs ("Worked" / "Did not pass").
6. **When all checks are done, a clean-up step** removes or switches off everything the test created.
7. **A report file is written** for each section, and the page shows it as easy-to-read results.

## Safety rules built into everything

| Rule | How it is enforced |
|---|---|
| The tool never knows your password | You sign in yourself in a real browser window. The tool only saves the logged-in session (`backend/auth/admin.json`), which never leaves your computer. |
| Real business data is never changed | Tests only create their own records, always named **"SW … <run ID>"**, e.g. `SW PROD Simple UWZ1RI`. Existing products, customers and promotions are only read. |
| Test data is tidied up | At the end of every run:<br>• SW products are archived<br>• SW stock is written back to 0<br>• SW promotions are paused<br>• delivery charge goes back to ৳80 / ৳80 and is checked |
| Nothing reaches customers | No SMS, WhatsApp, e-mail or courier booking is ever sent. Report schedules are opened but never saved. |
| One run at a time | The server refuses a second run while one is going, because all runs share the same live shop. |
| Nothing is lost if a run crashes | Every record a test creates is written to a file on disk straight away, so the clean-up can still find it later ("Clean up last run" button). |

## The words you'll see

- **Section:** one area of the admin, matching one test plan file (01 Products … 09 Customer insights).
- **Check (test):** one numbered item from the plan, e.g. `PR-A01`. Each section has 20–80.
- **Device / screen size:** desktop D1, laptop D2, tablet D3 (upright and sideways), phones M1 / M2 / M3. Most checks run on desktop only. The main tasks of each section also run on laptop and phone, and the phone-layout checks run only on phones and tablets.
- **New problem (S01-03 …):** a bug this tool found, numbered per section.
- **Old bug (BUG-024, T3-05 …):** a bug reported before. The tool re-checks it and says *Fixed now* or *Still broken*, and never reports it again as new.
- **Needs a person to look:** a check that failed, but where the tool can't yet tell whether the app or the check is wrong.
- **Needs a person (not automated):** checks that need a real phone camera, a finished sale, a second store or similar. They are listed with the reason.
- **Run ID:** a short label for one run (e.g. `UWZ1RI`), added to every test record's name so the clean-up can find them.

## How to run it (cheat sheet)

| What | Command (PowerShell) |
|---|---|
| Start the Test Desk | `cd frontend` then `npm start`, open http://localhost:4545 |
| Same, after the first build | `cd backend` then `npm run ui` |
| Run tests without the UI | see `backend/COMMANDS.txt` |
| Tidy up after a crashed run | `cd backend` then `npm run cleanup -- <RUN_ID>` |

---

# Part 2 · Every file and folder

```
automated ecombaba/
├── HOW_IT_WORKS.md          ← this file
├── backend/                 ← the test robot + the control server
│   ├── package.json         ← list of tools used + short commands (npm run …)
│   ├── tsconfig.json        ← TypeScript settings
│   ├── .gitignore           ← files never to share (sign-ins, results)
│   ├── playwright.config.ts ← how Playwright runs: site address, screen sizes
│   ├── globalSetup.ts       ← runs once BEFORE all tests
│   ├── globalTeardown.ts    ← runs once AFTER all tests (clean-up)
│   ├── auth/                ← saved sign-ins (private)
│   ├── scripts/             ← small helper programs
│   ├── fixtures/            ← extra tools handed to every test
│   ├── helpers/             ← shared checking tools
│   ├── pages/               ← "page objects": how to use each admin screen
│   ├── tests/               ← the actual checks, one file per section
│   ├── cleanup/             ← how to tidy each section's test data
│   ├── reporters/           ← turns results into bug reports
│   ├── server/              ← the control server for the UI
│   ├── section wise plan/   ← the written test plans (the source of every check)
│   ├── latest/              ← output: reports, screenshots, downloads, run records
│   ├── AUTOMATION_GUIDE.md  ← technical guide for running tests
│   └── COMMANDS.txt         ← copy-paste commands
└── frontend/                ← the Test Desk web page (React)
    ├── package.json, vite.config.js, index.html
    └── src/                 ← the page's code
```

## backend/ — the test robot

The tests are written in **TypeScript**: JavaScript with type labels that catch mistakes early. Playwright runs these files directly.

### Settings files

**`package.json`**
- Lists the tools the project needs: Playwright, TypeScript.
- Defines short commands:

  | Command | What it does |
  |---|---|
  | `npm run auth:admin` / `npm run auth:staff` | Opens the sign-in window |
  | `npm test` | All tests on desktop |
  | `npm run test:all` | All tests on every screen size |
  | `npm run test:mobile` | Phone and tablet checks only |
  | `npm run ui` | Starts the control server |
  | `npm run cleanup` | Tidies up after an interrupted run |
  | `npm run typecheck` | Checks the code for mistakes |

**`tsconfig.json`**
- Tells TypeScript how strict to be.
- Only used for checking the code (`npm run typecheck`); it doesn't change how tests run.

**`.gitignore`**
- Keeps private or generated files out of version control: sign-ins, results, downloads.

**`playwright.config.ts`:** the main settings for the robot.
- **Site address:** `https://app.ecombaba.xyz`.
- **Signed in:** every test starts signed in as the owner, using `auth/admin.json`.
- **The 7 screen sizes ("projects"):**

  | Name | Device | Size |
  |---|---|---|
  | D1 | Desktop | 1440×900 |
  | D2 | Laptop | 1366×768 |
  | D3-portrait | Tablet, upright | 768×1024 |
  | D3-landscape | Tablet, sideways | 1024×768 |
  | M1 | Phone | 375×812 |
  | M2 | Small phone | 320×640 |
  | M3 | Large phone | 430×932 |

  The phone sizes act like a touch phone.
- **Timing:** one test at a time (`workers: 1`) because the shop is shared; each test may take up to 90 seconds.
- **Time zone:** Dhaka (`Asia/Dhaka`).
- **Kept on failure:** a screenshot and a "trace" (a step-by-step recording).
- **Report writers:**
  - a simple list in the terminal;
  - Playwright's HTML report;
  - our own bug reporter.

**`globalSetup.ts`:** runs once before any test.
1. **Run ID:** creates it (e.g. `UWZ1RI`) and shares it with every test.
2. **Owner sign-in:** checks that `auth/admin.json` exists and still works. It opens `/admin` in a hidden browser; if the site redirects to the login page, the sign-in has expired. In that case it stops with a clear message: "run npm run auth:admin".
3. **Staff sign-in:** if it's missing, only the permission tests are skipped.
4. **Output folders:** creates them.

**`globalTeardown.ts`:** runs once after all tests; this is the clean-up.
1. **Reads the run record,** `latest/state/run_<RUN_ID>.json`, which lists everything the tests created.
2. **Calls the right clean-up** (from `cleanup/`) for each section that ran.
3. **Writes a log** for each section, e.g. `latest/bugs/section_01_products.cleanup.txt`.

### `auth/`
- **`admin.json`, `staff.json`:** the saved logged-in session (cookies and browser storage).
- **No passwords:** they never contain a password.
- **Privacy:** never share these files.

### `scripts/`

**`save-auth.mts`:** behind `npm run auth:admin` and `npm run auth:staff`, and the **Sign in** buttons.
- **How it works:**
  1. Opens a visible Chrome window on the eComBaba login page.
  2. Waits up to 10 minutes for you to log in.
  3. As soon as the address becomes `/admin`, saves the session to `auth/<role>.json` and closes the window.
- **Privacy:** it never looks at what you type.

**`cleanup.mts`:** `npm run cleanup -- <RUN_ID>`, also the **Clean up last run** button.
- **When to use it:** if a run was stopped or crashed, its test data is still on the site.
- **What it does:** starts one tiny read-only check under that run ID. That makes the normal end-of-run clean-up (`globalTeardown.ts`) run for it.

### `fixtures/base.ts`
"Fixtures" are things Playwright hands to each test automatically. Ours adds:

| Fixture | What it does |
|---|---|
| `page` | A browser tab already signed in as the owner |
| `staffPage` | A tab signed in as staff (skips the test if there is no staff sign-in) |
| `secondPage` | A second tab in the same browser, for "two people at once" tests |
| `api` | The API checker (see helpers) |
| `health` (automatic) | Watches every tab and records:<br>• JavaScript errors on the page<br>• any server error (HTTP 500+)<br>• any pop-up dialog (it accepts these so tests don't get stuck) |

It also applies the **device rule**:
- a normal test runs on desktop only, so test data is created once;
- a test tagged `@primary` also runs on laptop and phone, to compare desktop with mobile;
- a test tagged `@mobile` runs only on phones and tablets.

### `helpers/` — shared checking tools

**`api-audit.ts`:** the "server truth" checker.
- **What it collects:**
  - It listens to every call the page makes to `/api/…` and keeps the answers.
  - `get('/admin/products/185')` makes a **read-only** request using the page's own signed-in session.
- **What tests do with it:**
  - Compare the screen with the server (e.g. "the list says 33 in stock; does the API agree?").
  - `sensitiveLeaks()` looks through every answer for fields like `password`, `token` or `api_key` that should never be sent to the browser.
  - `parseMoney("৳1,23,456.50")` turns a money text into a number (Bangla digits too).

**`export-audit.ts`:** checks downloaded files.
- **Saving:** keeps every download in `latest/exports/`.
- **CSV checks:**
  - **UTF-8 BOM:** the file has the invisible marker that lets Excel show Bangla properly.
  - **Garbled text:** Bangla hasn't turned into nonsense like `à¦`.
  - **Formula injection:** no cell starts with `=`, `+`, `-` or `@` without protection (Excel would run it as a formula).
  - **Leading zeros:** codes like `0012…` keep their zeros.
- **PDF check:** a PDF file really is a PDF.

**`m-common.ts`:** the 12 phone-layout checks from the README of the plans ("M-common"). Each one measures the real page:

| # | Check |
|---|---|
| 1 | No sideways scrolling of the whole page |
| 2 | Wide tables become cards, or scroll inside with the first column fixed |
| 3 | Every button and field is at least 32×32 pixels (big enough for a finger) |
| 4 | Pop-up windows fit the screen and their main button can be reached; the phone **Back** button closes the pop-up instead of leaving the page |
| 5 | Drop-down lists are not hidden under other parts of the page |
| 6 | Every tab or filter chip can be reached |
| 7 | Number fields open the number keypad |
| 8 | The bottom bar doesn't cover the last button |
| 9 | Long names, Bangla text and big numbers are not cut off |
| 10 | Turning the phone sideways keeps your place |
| 11 | Reloading keeps your filters |
| 12 | Tapping a button really hits that button, not something lying on top of it |

- **How it measures:** it asks the browser where things are on screen (`getBoundingClientRect`) and what is at a given point (`elementFromPoint`).
- **Running them:** `runMCommon()` runs them all at once.

**`report.ts`:** how a test "files" a finding. Each finding is attached to the test as a note, and the reporter collects the notes at the end.

| Function | What it records |
|---|---|
| `reportBug({...})` | A new problem: title, severity (High / Medium / Low), steps, expected, actual, proof, screenshots |
| `retest('BUG-024', 'Still Failing', note)` | The result for an old, known bug |
| `dataCreated(name, …)` | A test record that was created |
| `shot()` / `dualWidthShots()` | Screenshots; the second one takes them at desktop **and** phone width, as proof for layout bugs |

**`registry.ts`:** the on-disk list of everything a run created.
- **Why it's needed:** after a failed test, Playwright restarts its worker and forgets everything in memory. A file on disk survives that.
- **How tests use it:**
  - `record()` writes a new SW item to `latest/state/run_<RUN_ID>.json`;
  - `find()` lets later tests reuse it (e.g. the inventory tests reuse the same "SW INV Tee");
  - `markSectionRan()` makes sure the clean-up runs even if nothing was created.

### `pages/` — page objects
A **page object** is a small class that knows how to use one screen. It finds buttons by their visible name ("Add Product") or their role, the same way a person or a screen reader would, not by hidden code names. When the site's design changes, only the page object needs updating, not every test.

| File | Screen(s) | What it knows how to do |
|---|---|---|
| `common.ts` | all | open an admin page and wait for its title; `mutation()` clicks something and catches the save request the server receives (so the test sees exactly what was saved and whether the server said OK); test files for upload tests (a tiny real PNG, a fake JPG, an SVG with a hidden script, a PDF) |
| `ProductsPage.ts` | Products list, Add / Edit drawer, product docket | search, filter chips, open the row menu, fill the product form (name, category, prices, SKU, barcode, brand, active switch), the variation builder (generate sizes × colours, apply defaults, read every row) |
| `CatalogPages.ts` | Categories, Barcodes | add / edit / delete categories; read the barcode tiles; edit a barcode; open the label preview |
| `InventoryPages.ts` | Inventory list, Adjust Stock, Inventory Flow | read Available / Physical / Reserved for a row; pick a product and adjust its stock; read the "Stock Balance Preview"; read Flow's numbers and alert filters |
| `PromotionsPage.ts` | Promotions | create a promotion (type, title, code, amount, scope, dates); open one; activate, pause, delete |
| `DeliveryChargePage.ts` | Delivery Charge | read and set Inside / Outside Dhaka; preset buttons; read the tiles; save |
| `ActionCenterPage.ts` | Action Center | read the count tiles; switch status tabs; filter by severity; Resolve / Dismiss an alert |
| `ReportsPage.ts` | Every report page | open a report with a date range; read the big numbers; read any table into rows |

The Activity Log and Customer Insights tests keep their small page objects at the top of their own test files.

### `tests/` — the checks themselves
- **One file per plan section:** each is named after the section and contains every numbered check from that plan.
- **Each check:** a `test('ID description', …)` block that:
  1. goes to the screen;
  2. does the actions;
  3. checks the result with `expect`, which says "this should be true";
  4. files findings with `reportBug` / `retest`.
- **Soft checks:** we use `expect.soft`, so one failed check doesn't stop the rest of that test.

| File | Plan | Highlights |
|---|---|---|
| `00_framework.spec.ts` | — | Two quick self-checks: the sign-in works, and the phone checks run |
| `01_products.spec.ts` | PR-A01 … PR-M10 (80) | Counts on every screen agree. Every bad price or name is refused. Duplicates are blocked. Two tabs editing the same product (lost update). Variations. Categories. Barcodes and labels. CSV export. Phone layout. |
| `02_inventory.spec.ts` | IN-A01 … IN-M07 (65) | Available = Physical − Reserved. Every count matches between screens. Adjust and write-off rules. Sum of stock history = stock now. Two tabs adjusting at once. |
| `03_promotions.spec.ts` | PM-A01 … PM-M05 (39) | Bad discounts and codes refused. Future coupons show "Scheduled". Pause/activate race. An active sale really changes the POS price. |
| `04_delivery_charge.spec.ts` | DC-A01 … DC-M03 (23) | Screen = server. Invalid fees refused. Saving works. **Always restores ৳80 / ৳80**, even if a check fails. |
| `05_action_center.spec.ts` | AC-A01 … AC-M05 (24) | Drives an SW product low → out of stock → restocked and watches the alerts appear, rise and clear. Counts match. Resolve / Dismiss. |
| `06_offline_operations.spec.ts` | OF-A01 … OF-M03 (20) | Page and API health. Heartbeat pings. Offline sale tests only with `RUN_OFFLINE_TESTS=true`. |
| `07_reports.spec.ts` | RP2-A01 … RP2-M08 (46) | All 15 reports load with no NaN or raw field names. Totals add up. Date-range handling. Export. Report Studio. Master Reports. |
| `08_activity_log.spec.ts` | AL-A01 … AL-M04 (36) | Every SW change of the run has a log line. Times are in Dhaka time. Secrets are masked. Filters. Export. (AL-A13 sign-out is skipped on purpose so you are never logged out.) |
| `09_customer_insights.spec.ts` | CI-A01 … CI-M07 (29) | Numbers rebuilt from the orders API. Segments recounted. Polling stops when the tab is hidden. Order tracer. |

**Checks that need a person:**
- **How they're marked:** `test.fixme` (needs a real phone, a sale, a second store …) or `test.skip` (deliberately not automated).
- **Where the reason is:** written in the code next to each one, and shown in the report.

### `cleanup/` — tidying each section
Each file archives or switches off what its section created, and returns a log line for every item. `globalTeardown.ts` calls them at the end of a run.

| File | What it does |
|---|---|
| `products.ts` | Archives every SW product of the run, using the app's own bulk **Archive**. Deletes SW categories, children first. Also sweeps any "SW PROD … <run ID>" it finds, in case a test died before recording it. |
| `inventory.ts` | Writes the SW product's stock back to 0 ("Data correction · SW clean-up"), then archives it. Used by sections 02, 03 and 05. |
| `promotions.ts` | Pauses **every** active "SW PROMO …" promotion, then cleans its test product. |
| `deliveryCharge.ts` | Sets ৳80 / ৳80 through the page, then re-reads it from the server API to prove it. |
| `actionCenter.ts` | Cleans the SW product, then dismisses its leftover alerts. |

### `reporters/markdown-bug-reporter.ts`
A **reporter** is a plug-in that Playwright calls after every test. Ours does this:
1. **Collects** each test's notes: bugs, old-bug results, records created, observations, server errors.
2. **Merges the same bug** found on several screen sizes into one entry, and numbers bugs per section: S01-01, S01-02 …
3. **Sorts failures into two groups:**
   - *explained* (a bug was filed);
   - *needs a person to look* (failed without a filed bug).
4. **Writes, per section:**
   - `latest/bugs/section_<nn>_<name>.md`: a readable report;
   - `latest/bugs/section_<nn>_<name>.json`: the same data for the Test Desk page.

### `server/server.mjs` — the control server
Plain Node.js with no extra libraries. It only listens on your own computer (`127.0.0.1:4545`).

| Address | What it does |
|---|---|
| `GET /api/status` | Are the owner and staff sign-ins saved? Is a run going? |
| `GET /api/sections` | The 9 sections with a friendly description, every check (read straight from the test files) and the last results summary |
| `GET /api/results/<section>` | The full results of the last run (the JSON from the reporter + the clean-up log) |
| `POST /api/run` | Starts Playwright for a section (or all) on the chosen screen sizes, or one single check. Refuses if a run is already going. |
| `POST /api/stop` | Stops the running process (and its browser) |
| `POST /api/cleanup` | Runs `scripts/cleanup.mts` for a run ID |
| `POST /api/signin/admin` or `/staff` | Runs `scripts/save-auth.mts` (opens the sign-in window) |
| `GET /api/events` | A live stream ("server-sent events"): every output line of the run is pushed to the page as it happens, plus "started" and "finished" messages |
| `/files/...` | Screenshots and downloads, for the pictures in bug reports |
| `/report` | Playwright's technical HTML report |
| everything else | The built Test Desk page (`frontend/dist`) |

**How it runs a test:**
1. Spawns the same command you would type, e.g. `npx playwright test tests/01_products.spec.ts --project=D1 …`, with a new `RUN_ID`.
2. Reads its output line by line.
3. Counts finished checks for the progress bar.
4. Sends each line to the page.

### `section wise plan/`
The written test plans (Markdown). They are the source of truth: every check ID in `tests/` comes from these files.
- **`00_README_how_to_use.md`:**
  - the common rules;
  - the 6 screen sizes, which become 7 in the code because the tablet runs upright and sideways;
  - the 12 phone-layout checks;
  - the severity scale.
- **`01` … `09`:** one plan per section.
- **`10_mobile_frontend_ultimate.md`:** not automated (as requested).

### `latest/` — output (created by runs)

| Folder | Contents |
|---|---|
| `bugs/` | Per section:<br>• the readable report (`.md`)<br>• the data for the UI (`.json`)<br>• the clean-up log (`.cleanup.txt`)<br>`previous/` holds older reports. |
| `screenshots/<section>/` | Bug screenshots, named by check and screen size |
| `exports/` | Every CSV / PDF the tests downloaded |
| `state/run_<ID>.json` | What each run created (used by the clean-up) |
| `run_*.log` | Terminal output of some earlier runs |

### `AUTOMATION_GUIDE.md` and `COMMANDS.txt`
- **`AUTOMATION_GUIDE.md`:** the technical guide.
- **`COMMANDS.txt`:** every command, ready to copy.

---

## frontend/ — the Test Desk page

Written in **React**, a JavaScript library for building pages out of small reusable parts called "components". It's built with **Vite**, which turns the source into a small, fast website.

### Settings files

**`package.json`:** React and Vite, plus three commands.

| Command | What it does |
|---|---|
| `npm run dev` | Live-editing mode on port 5173 |
| `npm run build` | Makes the final site in `dist/` |
| `npm start` | Builds, then starts the control server, which shows the site on port 4545 |

**`vite.config.js`:** in live-editing mode, forwards `/api`, `/files` and `/report` to the control server.

**`index.html`:** the empty page that React fills in. It loads the **Open Sans** font from Google Fonts.

**`README.md`:** how to start and use the Test Desk.

### `src/` — the page's code

**`main.jsx`:** the entry point. It starts React inside `index.html` and loads the styles.

**`App.jsx`:** the frame of the whole tool.
- **Layout:** a top bar, the section list on the left, the content on the right.
- **Navigation:** reads the address after `#` to know which page to show: `#/` Overview, `#/s/01_products` a section, `#/help` help.
- **Shared state:**
  - sign-in status and the section list;
  - the current run, its live log lines and its progress.
- **Live updates:** subscribes to the server's live stream. When a run ends, it reloads the results so every page updates by itself.

**`api.js`:** the only place that talks to the server.
- One small function per server address (`api.run`, `api.stop`, `api.cleanup`, `api.signIn` …).
- `listen()` for the live stream.
- `fileUrl()` builds links to screenshots.

**`words.js`:** every friendly word in one place.
- **Screen names:** "Phone, 375 × 812".
- **Severity in plain words:**
  - High → *Serious*
  - Medium → *Needs fixing*
  - Low → *Small thing*
- **Old-bug results:** *Fixed now* / *Still broken* / *Could not check*.
- **`plainReason()`:** turns a technical error into one human sentence, e.g. "We waited, but the "Save" button never showed up or could not be pressed."
- **`plainSkip()`:** explains why a check was not run.
- **`timeAgo()`:** e.g. "5 min ago".

**`styles.css`:** the look, which follows strict rules:
- Open Sans;
- white and light green only, with black text;
- **black straight lines** as dividers instead of boxes;
- square corners everywhere;
- no gaps between areas, no floating buttons;
- the page fills the whole window;
- a simpler stacked layout on narrow screens.

**`components/`:** building blocks used on several pages.

| File | What it shows |
|---|---|
| `Header.jsx` | Top bar: tool name; owner and staff sign-in status; what is running right now; **Sign in as owner / staff** and **How it works** |
| `Nav.jsx` | Left column: Overview + the 9 sections, each with a one-line status ("2 new problems, 1 old still broken", "Running now…") |
| `RunControls.jsx` | The 7 screen-size toggles, "Every size / Desktop only", the offline-tests tick box (section 06 only), and **Start**, **Stop**, **Clean up last run** |
| `LiveLog.jsx` | Progress bar + live list of checks as they finish. It translates raw output lines into "Worked · PR-A01 …" / "Did not pass · …". "Show full log" switches to the raw output. |
| `Results.jsx` | Everything about results; see below |

What `Results.jsx` contains:
- **`SummaryStrip`:** the row of big numbers: new problems, serious ones, old bugs still broken or fixed, checks that worked, need a person.
- **`Problems`:** each new problem as a row (severity, title, where it was seen). Clicking opens the details, with every part filled in:
  - how bad it is;
  - what should happen and what happened instead;
  - the steps to see it yourself;
  - which check found it;
  - pictures;
  - proof from the server.

  Serious ones open automatically.
- **`OldBugs`:** table of old bugs re-checked and their result.
- **`NeedsALook`:** failed checks without a filed bug, with a plain-language reason and a "Technical" button for the raw error.
- **`Checks`:** every check in the section, its type (automatic or needs a person), its last result, and **Run only this**. Filters: All, Did not pass, Needs a person, Phone only.
- **`Notes`:** observations, checks not run (with reasons), server errors, and the clean-up log.
- **`Block`:** the titled band with black lines used everywhere.

**`pages/`:** the three kinds of page.

| File | What it shows |
|---|---|
| `Home.jsx` | Overview: what the tool does, sign-in reminder, total counts, **Start checking everything**, a table of all sections (click a row to open it), and "Good to know" safety notes |
| `SectionPage.jsx` | One section: description and "what this changes on the live site", run controls, live progress, then all results (summary → problems → old bugs → needs a look → every check → notes) |
| `Help.jsx` | How the tool works in three steps, what each part of the results means, severity levels and screen sizes |

### `dist/` (made by `npm run build`)
The finished website. The control server shows it at http://localhost:4545. You never edit it; it is rebuilt from `src/`.

---

## How to explain it in 30 seconds

> "We wrote test plans for every admin screen. A robot browser, Playwright, follows those plans on the real eComBaba site, on desktop, tablet and phone sizes. For every step it checks the screen against the server's own data. Anything wrong becomes a bug report: how serious it is, what should happen, what happened, how to reproduce it, with screenshots and server proof. Old bugs are re-checked and marked fixed or still broken. The robot only touches its own test records, named 'SW …', and cleans them all up afterwards. You drive the whole thing from a simple web page: pick a section, press Start, read the results."
