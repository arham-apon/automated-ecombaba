# Section 02 · inventory: automated run

**Run:** 2026-11-30 06:10 UTC · https://app.ecombaba.xyz · spec `tests/02_inventory.spec.ts`

| New bugs | Re-tests | Passed | Failed (triage) | Skipped |
|---|---|---|---|---|
| 6 | 5 | 22 | 12 | 31 |

## New bugs

### S02-01 · Inventory "Expand branch stock" crashes the page (client-side exception)

- **Severity:** High
- **Found by:** IN-A09 on D1
- **Steps:**
  1. Open /admin/inventory
  2. Search QA100
  3. Click the expand arrow "Expand branch stock" on the row
- **Expected:** Branch rows (Main Branch …) with numbers equal to the row
- **Actual:** Whole page replaced by "Application error: a client-side exception has occurred"
- **API proof:**

```json
{
  "consoleErrors": [
    "uncaught: Cannot read properties of undefined (reading 'sku')"
  ]
}
```
- **Screenshots:**
  - [IN-A09_expand_crash_D1.png](../../latest/screenshots/02_inventory/IN-A09_expand_crash_D1.png)
  - [IN-A09_expand_crash_M1.png](../../latest/screenshots/02_inventory/IN-A09_expand_crash_M1.png)

### S02-02 · Store Transfers with one active store: empty destination list and no explanation

- **Severity:** Medium
- **Found by:** IN-B04, IN-F01 on D1
- **Steps:**
  1. Inventory Flow → Move Stock
- **Expected:** Message that a second active store is needed
- **Actual:** Destination store has only "Choose"; Create stays disabled; no message
- **Screenshots:**
  - [IN-B04_move_stock_D1.png](../../latest/screenshots/02_inventory/IN-B04_move_stock_D1.png)
  - [IN-B04_move_stock_M1.png](../../latest/screenshots/02_inventory/IN-B04_move_stock_M1.png)

### S02-03 · "Batch Purge & Write-off" opens the Stock Entry page with no purge controls

- **Severity:** Medium
- **Found by:** IN-D08 on D1
- **Steps:**
  1. Adjust Stock
  2. Click "Batch Purge & Write-off"
- **Expected:** A batch write-off workflow
- **Actual:** Lands on https://app.ecombaba.xyz/admin/inventory/product-batches?purge=1 "Stock Entry" (add stock / batch history only)
- **Screenshots:**
  - [IN-D08_purge_D1.png](../../latest/screenshots/02_inventory/IN-D08_purge_D1.png)
  - [IN-D08_purge_M1.png](../../latest/screenshots/02_inventory/IN-D08_purge_M1.png)

### S02-04 · Defective & Usage page (/admin/inventory/dispositions) returns 404

- **Severity:** Medium
- **Found by:** IN-E01 on D1
- **Steps:**
  1. Open /admin/inventory/dispositions (listed in the 22 Nov plan)
- **Expected:** Dispositions register with Defective / Employee usage / Factory return
- **Actual:** "Page not found"; no link to it in Inventory, Flow or the row actions

### S02-05 · Inventory sort by Available is not numeric

- **Severity:** Low
- **Found by:** IN-A04 on D1
- **Steps:**
  1. Inventory
  2. Click "Available" header
- **Expected:** Numbers ascending or descending
- **Actual:** Order: 75, 43, 33, 26, 21, 13, 12, 10, 9, 8, 8, 6, 5, 5, 5

### S02-06 · Transfer history shows a store number instead of its name

- **Severity:** Low
- **Found by:** IN-F01 on D1
- **Steps:**
  1. Inventory → Store Transfers
  2. Look at Transfer history
- **Expected:** "Main Branch → SW Branch 2"
- **Actual:** e.g. "TR-01M8MC7FDK650H98SWVZZVNDJT · received · 5 → Main"

## Re-test table (known bugs, original IDs)

| ID | Status | Devices | Note |
|---|---|---|---|
| B1-03 | Fixed | D1 | Change product → picker visible: true |
| B4-11 | Still Failing | D1 | Inventory Low 15 / Out 3 vs Flow Low 10 / Out 1 |
| BUG-003 | Blocked | D1 | POS stock label needs a POS sale: checked in POS section |
| T3-12 | Still Failing | D1 | button enabled false; HTTP —; message: SW INV Tee T3 SKU: SWINV-T3 Change product Store Branch / Location * Main Branch (MAINBRANCH) Adjustment Quantity (+ to increase, − to write off) * −1 |
| TJB-05 | Fixed | D1 | Recent Stock Activity: "" |

## Passed tests

- A. Stock list › IN-A01 Available = Physical − Reserved; list = API = product docket @primary [D1]
- A. Stock list › IN-A02 chips follow their rule; counts vs Flow, Dashboard, Action Center [D1]
- A. Stock list › IN-A03 over-reserved product shown as Out, never negative [D1]
- A. Stock list › IN-A06 row actions open the right form for the right product [D1]
- A. Stock list › IN-A08 archived product: shown? rule recorded [D1]
- B. Inventory Flow › IN-B01 KPI tiles vs API rows [D1]
- B. Inventory Flow › IN-B02 alert filters and saved workspaces: list agrees with count [D1]
- B. Inventory Flow › IN-B03 location / category / search combine (AND) [D1]
- B. Inventory Flow › IN-B05 receive from a Flow row → Flow updates without reload [D1]
- B. Inventory Flow › IN-B07 density options and Export keep the same data [D1]
- C. Receive Stock › IN-C02 quantity 0, −5, 2.5, abc, empty, 1e3, 999999999 refused (Adjust +) [D1]
- C. Receive Stock › IN-C03 double-click Confirm makes one movement [D1]
- D. Adjust Stock and Batch Purge › IN-D01 Change product opens the product picker [D1]
- D. Adjust Stock and Batch Purge › IN-D02 pre-filled −1 is never submitted silently [D1]
- D. Adjust Stock and Batch Purge › IN-D04 over-write-off refused with a clear message [D1]
- D. Adjust Stock and Batch Purge › IN-D06 reason "Other" needs a note [D1]
- D. Adjust Stock and Batch Purge › IN-D07 double-click Submit: one adjustment [D1]
- D. Adjust Stock and Batch Purge › IN-D10 two tabs adjust the same product at once: both applied [D1]
- F. Store Transfers › IN-F01 with one active store the page says what is missing [D1]
- G. Movements and reservations › IN-G09 low-stock threshold per product [D1]
- H. Reconciliation and I. Permissions › IN-H01 5 products: Inventory list = Flow = product docket = API [D1]
- H. Reconciliation and I. Permissions › IN-I02 inventory API leaks no secrets [D1]

## Failed assertions to triage

Failures not yet written up as a bug or re-test above. Check each one by hand before raising it.

| Test | Device | Error |
|---|---|---|
| A. Stock list › IN-A05 search by name, SKU, barcode (scan + Enter), unknown, % | D1 | Error: % is literal  expect(received).toBeLessThan(expected) |
| A. Stock list › IN-A07 Export CSV: rows = screen, numbers match, leading zeros @primary | D1 | Error: rows = All chip  expect(received).toBe(expected) // Object.is equality |
| B. Inventory Flow › IN-B06 Recent Stock Activity has no "+0 / 0" lines | D1 | Error: each line names the product  expect(received).toBe(expected) // Object.is equality |
| C. Receive Stock › IN-C01 receive via the row "Receive stock" link | D1 | TimeoutError: locator.click: Timeout 15000ms exceeded. Call log:   - waiting for locator('main').last().getByRole('button', { name: /receive\|confirm\|save\|add/i }).last() |
| D. Adjust Stock and Batch Purge › IN-D03 −2 Damaged and +1 count: preview = result, movements, activity log | D1 | Error: damaged movement with note  expect(received).toContain(expected) // indexOf |
| D. Adjust Stock and Batch Purge › IN-D05 quantity 0, 2.5, abc, 1e3, huge refused | D1 | TimeoutError: locator.click: Timeout 15000ms exceeded. Call log:   - waiting for locator('main').last().getByRole('button', { name: /^Confirm Adjustment/ }) |
| G. Movements and reservations › IN-G01 Σ movements = physical for SW INV Tee | D1 | Error: Σ movements = physical  expect(received).toBe(expected) // Object.is equality |

## Failed because of the bugs above

- A. Stock list › IN-A04 Grouped vs Sheet same numbers; numeric sort on Available [D1]
- A. Stock list › IN-A09 Expand branch stock shows branch numbers equal to the row [D1]
- B. Inventory Flow › IN-B04 Move Stock with one active store says what is missing [D1]
- D. Adjust Stock and Batch Purge › IN-D08 Batch Purge & Write-off link opens a purge workflow [D1]
- E. Defective & Usage › IN-E01 Defective & Usage page exists [D1]

## Observations

| Test | Device | Recorded |
|---|---|---|
| IN-A02 | D1 | {"inventoryChips":{"All":31,"Low":15,"Out":3,"Reserved":9},"apiLowByRule":15,"apiOutByRule":3,"flow":{"tracked":21,"available":409,"reserved":32,"low":10,"out":1}} |
| IN-A04 | D1 | QA100 grouped: {"available":33,"physical":33,"reserved":0,"status":"Healthy"} |
| IN-A06 | D1 | actions: Receive stock, Adjust stock, Transfer stock, View details, View movements |
| IN-A06 | D1 | Receive stock link: /admin/inventory/purchase-orders?product_id=173&shop_id=4 |
| IN-A07 | D1 | CSV 30 rows, header Product \| Product code \| SKU \| Variant \| Location \| Physical \| Reserved \| Available \| Incoming \| Sold 30d \| Days cover \| Stock status \| Last movement |
| IN-A08 | D1 | ZZ Inactive Tee: API rows 31, list rows 1 |
| IN-B01 | D1 | {"kpis":{"tracked":21,"available":409,"reserved":32,"low":10,"out":1},"apiAvailable":409,"apiReserved":32,"inventoryRecords":31,"summary":{"tracked":31,"physical":441,"available":409,"reserved":32,"healthy":13,"low":15,"out":3,"reserved_rows":9,"products_tracked":21,"products_healthy":10,"products_low":10,"products_out":1,"products_reserved":8}} |
| IN-B02 | D1 | {"Needs Attention":"badge 11, rows 11","Out of Stock":"badge 1, rows 1","Low Stock":"badge 10, rows 10","Reserved Stock":"badge 8, rows 8","All Inventory":"21 rows","Rush Hour View":"11 rows","Branch Shortages":"3 rows"} |
| IN-B05 | D1 | Flow row before " · SW INV Tee T3 PRD-208 · category 1 SWINV-T3 10 0 10 10 — — Healthy Move" / after 8 s " · SW INV Tee T3 PRD-208 · category 1 SWINV-T3 10 0 10 10 — — Healthy Move" (no reload) |
| IN-C01 | D1 | Receive stock → https://app.ecombaba.xyz/admin/inventory/purchase-orders?product_id=208&shop_id=4; quantity field: true |
| IN-C02 | D1 | {"\"0\"":"button disabled","\"2.5\"":"not sent","\"abc\"":"not sent","\"\"":"button disabled","\"999999999\"":"not sent"} |
| IN-D02 | D1 | prefilled "-1", review step false |
| IN-D03 | D1 | activity lines for SW INV Tee: 12; movements via API: 0 |
| IN-D08 | D1 | link → https://app.ecombaba.xyz/admin/inventory/product-batches?purge=1 H1 "Stock Entry"; purge controls false |
| IN-F01 | D1 | destinations: none; explanation shown: false |
| IN-G01 | D1 | 0 movements, Σ 0, physical 13; sample keys  |
| IN-G09 | D1 | thresholds in use: 5 |
| IN-H01 | D1 | category 1 T version 4: API phys 4 res 4 avail 0 \| Flow " · category 1 T version 4 PRD-162 · category 1 — 4 4 0 0 STOCKOUT — — Out of Stock Receive" ;; SW SMK M Simple: API phys 0 res 0 avail 0 \| Flow " · SW SMK M Simple PRD-184 · SW SMK CatA SW-SMK-M1 13 3 10 10 — — Low Stock Move" ;; Test Product-1: API phys 1 res 0 avail 1 \| Flow " · Test Product-1 PRD-156 · Category Test 1 — 1 0 1 1 1 pcs 30d  |

## Skipped

| Test | Device | Reason |
|---|---|---|
| C. Receive Stock › IN-C04 receive per variant | D1 |  |
| C. Receive Stock › IN-C05 receive at a different cost (weighted average vs last price, M1-02) | D1 |  |
| C. Receive Stock › IN-C06 receive into an archived product | D1 |  |
| C. Receive Stock › IN-C07 Finance: payable / Money Out created by a receipt | D1 |  |
| D. Adjust Stock and Batch Purge › IN-D09 adjustment on a variant | D1 |  |
| E. Defective & Usage › IN-E02 supplier refunded / claim status | D1 |  |
| E. Defective & Usage › IN-E03 employee usage and factory return | D1 |  |
| E. Defective & Usage › IN-E04 invalid quantities refused | D1 |  |
| E. Defective & Usage › IN-E05 register filters, totals, export | D1 |  |
| E. Defective & Usage › IN-E06 dispositions in Reports as a loss | D1 |  |
| F. Store Transfers › IN-F02 request → accept → out for delivery → receive | D1 |  |
| F. Store Transfers › IN-F03 receive directly from Accepted | D1 |  |
| F. Store Transfers › IN-F04 over-transfer, double accept, cancel at each stage | D1 |  |
| F. Store Transfers › IN-F05 transfer one variant | D1 |  |
| F. Store Transfers › IN-F06 sell transferred units before receive | D1 |  |
| F. Store Transfers › IN-F07 Activity Log names the transfer at both ends | D1 |  |
| G. Movements and reservations › IN-G02 Social order reserve → ship → deliver | D1 |  |
| G. Movements and reservations › IN-G03 cancel releases reservation once | D1 |  |
| G. Movements and reservations › IN-G04 return / exchange labels (B4-18) | D1 |  |
| G. Movements and reservations › IN-G05 POS sale movement names the order | D1 |  |
| G. Movements and reservations › IN-G07 refused delivery restocks once | D1 |  |
| G. Movements and reservations › IN-G08 over-reserved after write-off of reserved units | D1 |  |
| G. Movements and reservations › IN-G06 two tabs sell the last unit at the same time | D1 |  |
| H. Reconciliation and I. Permissions › IN-I01 staff can adjust / write off? | D1 | auth/staff.json missing or expired: run `npm run auth:staff` |
| M. Mobile › IN-M01 inventory list on a phone @mobile | D1 | device policy: not run on D1 |
| M. Mobile › IN-M02 Flow on a phone @mobile | D1 | device policy: not run on D1 |
| M. Mobile › IN-M03 Adjust form on a phone: picker visible, keypad, submit reachable, preview @mobile | D1 | device policy: not run on D1 |
| M. Mobile › IN-M04 camera / Bluetooth scan into search @mobile | D1 |  |
| M. Mobile › IN-M05 Android Back with the Movements panel open @mobile | D1 | device policy: not run on D1 |
| M. Mobile › IN-M06 Batch Purge table on a phone @mobile | D1 |  |
| M. Mobile › IN-M07 Transfers on a phone (2 stores) @mobile | D1 |  |

## Data created

| Record | Cleaned up | Note |
|---|---|---|
| SW INV Tee T3 | see clean-up log | id 208, seeded 10 units via Adjust (+), written off and archived in teardown |

### Clean-up log

```
RUN T3
stock "SW INV Tee T3": −13 → written off
product #208 "SW INV Tee T3": archived
```
