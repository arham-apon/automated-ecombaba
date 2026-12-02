# Section 08 · activity log: automated run

**Run:** 2026-11-30 06:23 UTC · https://app.ecombaba.xyz · spec `tests/08_activity_log.spec.ts`

| New bugs | Re-tests | Passed | Failed (triage) | Skipped |
|---|---|---|---|---|
| 2 | 2 | 17 | 3 | 17 |

## New bugs

### S08-01 · Activity Log shows UTC times labelled "BST" (6 hours behind Dhaka time)

- **Severity:** Medium
- **Found by:** AL-B01 on D1
- **Steps:**
  1. Do any action (e.g. save a product)
  2. Open Activity Log
- **Expected:** Time in Asia/Dhaka (≈ 12:11)
- **Actual:** Shown "06:10 BST" for an action 6 min ago
- **Screenshots:**
  - [AL-B01_timezone_D1.png](../../latest/screenshots/08_activity_log/AL-B01_timezone_D1.png)
  - [AL-B01_timezone_M1.png](../../latest/screenshots/08_activity_log/AL-B01_timezone_M1.png)

### S08-02 · Activity Log has no module chip for Finance, Purchase Orders, Orders

- **Severity:** Low
- **Found by:** AL-C01 on D1
- **Steps:**
  1. Open Activity Log
  2. Look at module chips
- **Expected:** A chip for every module that has entries
- **Actual:** Chips: Live Stream, Refresh, All Time, Today, Yesterday, All modules, Inventory, Products, Promotions, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect

## Re-test table (known bugs, original IDs)

| ID | Status | Devices | Note |
|---|---|---|---|
| P5-03 | Fixed | D1 | missing entries: products 0, promotions 0 |
| T3-09 | Fixed | D1 | categories without an entry: 0 |

## Passed tests

- A. Completeness › AL-A04/A05/A08 every SW product, category and promotion of this run has an entry [D1]
- A. Completeness › AL-A06 stock adjustments of SW INV Tee are logged [D1]
- A. Completeness › AL-A09 delivery charge change logged [D1]
- A. Completeness › AL-A12 Action Center resolve / dismiss logged [D1]
- A. Completeness › AL-A13b Security & System tile vs security events seen [D1]
- B. Accuracy › AL-B02 amounts formatted like the rest of the app (৳3,000) [D1]
- B. Accuracy › AL-B03 subject labels readable; links open the record [D1]
- B. Accuracy › AL-B04 Inspect: before/after shown; secrets masked [D1]
- B. Accuracy › AL-B05 IP and user agent recorded [D1]
- B. Accuracy › AL-B06 no edit / delete controls on entries [D1]
- C. Filters, search, paging › AL-C01 module chips sum to All; Finance and Purchase Orders chips exist [D1]
- C. Filters, search, paging › AL-C02 action colour filter puts entries in the right group [D1]
- C. Filters, search, paging › AL-C04 period chips: Today ⊆ 7 Days ⊆ 30 Days ⊆ All Time [D1]
- C. Filters, search, paging › AL-C05 search: product name, Bangla, %; Ctrl+K focuses search [D1]
- C. Filters, search, paging › AL-C08 Live Stream adds a new entry without reload [D1]
- C. Filters, search, paging › AL-C09 no polling loop while idle (Live Stream off) [D1]
- D. JSON and Export › AL-D01 JSON button: filtered rows, secrets masked [D1]

## Failed assertions to triage

Failures not yet written up as a bug or re-test above. Check each one by hand before raising it.

| Test | Device | Error |
|---|---|---|
| C. Filters, search, paging › AL-C06 rows per page vs "Showing"; total = AUDIT LOGGED tile | D1 | Error: expect(received).toBe(expected) // Object.is equality  Expected: NaN |
| D. JSON and Export › AL-D02 Export Audit Log with a filter: rows = screen, UTF-8, Dhaka time @primary | D1 | Error: export = filtered total  expect(received).toBe(expected) // Object.is equality |

## Failed because of the bugs above

- B. Accuracy › AL-B01 entry time = action time in Asia/Dhaka @primary [D1]

## Observations

| Test | Device | Recorded |
|---|---|---|
| AL-A04/A05/A08 | D1 | checked 16 SW records; missing: none |
| AL-A06 | D1 | 10 entries for SW INV Tee: 7m ago 06:09 BST U Utsho utsho@ecombaba.com Adjusted stock Inventory Inventory #958 Adjust \|\| 18m ago 05:57 BST U Utsho utsho@ecombaba.com Adjusted stock Inventory Inventory #958 Adjus \|\| 18m ago 05:57 BST U Utsho utsho@ecombaba.com Adjusted stock Inventory Inventory #958 Adjus \|\| 19m ago 05:57 BST U Utsho utsho@ecombaba.com Adjusted stock Inventory Inventory #958 Adjus |
| AL-A09 | D1 | entries mentioning delivery: 2 |
| AL-A12 | D1 | resolve/dismiss entries: 0 |
| A. | D1 | tiles {"audit":null,"today":null,"finStock":null,"security":null}; support-session entries 0 |
| AL-B01 | D1 | first row "6m ago 06:10 BST"; expected ≈ 12:11 Dhaka (now 12:17) |
| AL-B03 | D1 | first subject link /admin/activity |
| AL-C01 | D1 | module chips: Live Stream, Refresh, All Time, Today, Yesterday, All modules 386, Inventory, Products, Promotions, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect, Inspect |
| AL-C04 | D1 | {"Today":129,"7 Days":218,"30 Days":259,"All Time":386} |
| AL-C05 | D1 | Bangla hits 4; "%" hits 0 |
| AL-C06 | D1 | "Showing 1–40 of 386", rows select 20, table rows 40, tile NaN |
| AL-C06 | D1 | Rows selector and "Showing" disagree (frontend §34) |
| AL-C08 | D1 | Live Stream on 15 s; top row changed: false |
| AL-D01 | D1 | JSON button → download ecombaba-audit-trail-2026-11-30.json |
| AL-D02 | D1 | export rows 40 vs screen total 129; BOM false; header Event ID \| Timestamp (UTC) \| Module \| Action \| Actor Name \| Actor Role/Code \| Store Location \| Description \| Target Model \| Target ID \| Client IP \| User Agent |

## Skipped

| Test | Device | Reason |
|---|---|---|
| A. Completeness › AL-A13 sign-in / failed sign-in / sign-out / password change (owner only) | D1 |  |
| A. Completeness › AL-A15 refused actions create no entry; double click creates one | D1 | Section 01 PR-B08 not run in this RUN |
| A. Completeness › AL-A01 order created (POS / Social / website) | D1 |  |
| A. Completeness › AL-A02 order edits, payments, cancel, ship, deliver | D1 |  |
| A. Completeness › AL-A03 return / exchange details (BUG-042) | D1 |  |
| A. Completeness › AL-A07 PO and vendor actions | D1 |  |
| A. Completeness › AL-A10 finance money in / out / account (B4-04) | D1 |  |
| A. Completeness › AL-A11 customer create / edit | D1 |  |
| A. Completeness › AL-A14 system jobs under System | D1 |  |
| C. Filters, search, paging › AL-C03 actor filter shows staff names | D1 |  |
| C. Filters, search, paging › AL-C07 combined filters AND | D1 |  |
| D. JSON and Export › AL-D03 export of all rows (not just the page) | D1 |  |
| E. Permissions › AL-E01 staff access to the Activity Log | D1 | auth/staff.json missing or expired: run `npm run auth:staff` |
| M. Mobile › AL-M01 tiles, selects and chips reachable @mobile | D1 | device policy: not run on D1 |
| M. Mobile › AL-M02 rows as cards; text ≥ 12 px @mobile | D1 | device policy: not run on D1 |
| M. Mobile › AL-M03 Inspect sheet wraps; Back closes it @mobile | D1 | device policy: not run on D1 |
| M. Mobile › AL-M04 Export / JSON on Android @mobile | D1 |  |

## Data created

None.
