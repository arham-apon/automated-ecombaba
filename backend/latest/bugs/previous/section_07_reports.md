# Section 07 · reports: automated run

**Run:** 2026-11-30 06:23 UTC · https://app.ecombaba.xyz · spec `tests/07_reports.spec.ts`

| New bugs | Re-tests | Passed | Failed (triage) | Skipped |
|---|---|---|---|---|
| 1 | 6 | 15 | 3 | 28 |

## New bugs

### S07-01 · Insight text says sales "increased 0.0%" (no change described as growth)

- **Severity:** Low
- **Found by:** RP2-B16 on D1
- **Steps:**
  1. Open Reports (hub) / Sales
- **Expected:** "No change" or no insight when the change is 0
- **Actual:** hub: "Sales increased: Net sales increased 0.0%"

## Re-test table (known bugs, original IDs)

| ID | Status | Devices | Note |
|---|---|---|---|
| B1-04 | Fixed | D1 | 8 templates |
| L1-02 | Blocked | D1 | Reports Net Sales (Nov) 4545 vs Finance NaN (period on Finance may differ: compare by hand if Blocked) |
| L1-03 | Still Failing | D1 | Oct 18: profit ৳200 > net ৳0; Nov 30: profit ৳30 > net ৳0 |
| L1-06 | Still Failing | D1 | sales: raw column headers net_sales; ledger rows with Gross = Net despite discounts: 0; units "—": 0 |
| M1-14 | Fixed | D1 | no "Go to Admin Login" for a signed-in owner |
| TJB-01 | Still Failing | D1 | page loads (Bangla voice UI); POST /api/v1/admin/master-reports/summary → HTTP 503: "Master Reports baseline has not been verified for this tenant." |

## Passed tests

- A. Foundations › RP2-A01 "Net Sales" means the same in Reports, Finance and Dashboard [D1]
- B. Report pages › RP2-B01/B17/B18 every report loads: no 5xx, NaN, Infinity or raw field names @primary [D1]
- B. Report pages › RP2-B03 gross profit ≤ net sales per day [D1]
- B. Report pages › RP2-B08 Orders report: paid + due = total; Σ paid = KPI [D1]
- B. Report pages › RP2-B11 Inventory report vs Inventory / Flow counts [D1]
- B. Report pages › RP2-B16 Business Health / Weekly Review / Forecast sentences have numbers that exist [D1]
- C. Filters, URL, performance › RP2-C02 custom range: From > To, far future, 2000–2099 give no 5xx [D1]
- C. Filters, URL, performance › RP2-C03 filters live in the URL; Back / Forward; new tab keeps them [D1]
- C. Filters, URL, performance › RP2-C04 stored filters vs URL: URL wins; clearing storage resets [D1]
- C. Filters, URL, performance › RP2-C05 no polling loop: request count stays flat while idle [D1]
- C. Filters, URL, performance › RP2-C06 failed request → error with Retry; no stale numbers [D1]
- D. Export › RP2-D01 Export menu vs capabilities [D1]
- D. Export › RP2-D02/D03 Export sales: rows = screen, Bangla, formula escaping @primary [D1]
- E. Report Studio › RP2-E01 8 templates listed; "Use template" opens the right one [D1]
- G. Permissions and security › RP2-G02 report APIs leak no secrets [D1]

## Failed assertions to triage

Failures not yet written up as a bug or re-test above. Check each one by hand before raising it.

| Test | Device | Error |
|---|---|---|
| B. Report pages › RP2-B02/B05/B06 Sales: KPI = Σ daily ledger; discounts and units filled | D1 | Error: Σ ledger Gross = KPI Gross  expect(received).toBe(expected) // Object.is equality |
| E. Report Studio › RP2-E04 schedule form: shows recipients / channel; NOT saved (no sends) | D1 | TimeoutError: locator.click: Timeout 15000ms exceeded. Call log:   - waiting for locator('main').last().getByRole('button', { name: /schedule/i }).first() |

## Failed because of the bugs above

- F. Master Reports and Voice › RP2-F01 /admin/master-reports loads without 404 / 503 / login prompt [D1]

## Observations

| Test | Device | Recorded |
|---|---|---|
| RP2-A01 | D1 | {"reportNetNov":4545,"financeNetShown":null,"financePeriod":"Today","definitions":{"net_sales":{"label":"Net Sales","format":"money","description":"Non-cancelled order value after recorded refunds."},"gross_sales":{"label":"Gross Sales","format":"money","description":"Grand total of non-cancelled orders before recorded refunds."},"orders":{"label":"Orders","format":"number","description":"Count of |
| RP2-B01/B17/B18 | D1 | sales: raw column headers net_sales |
| RP2-B02/B05/B06 | D1 | {"kpis":{"Net Sales":4545,"Gross Sales":4970,"Orders":10,"Average Order Value":455,"Units Sold":17,"Cancellation Rate":9.1},"ledgerRows":4,"sumNet":4545,"sumGross":5050,"sumOrders":10,"sumUnits":17,"sumDiscounts":80} |
| RP2-B02/B05/B06 | D1 | rows where Gross − Discounts ≠ Net (refunds/cancellations?): Nov 27: ৳1,400 − ৳50 vs ৳1,025; Nov 30: ৳100 − ৳0 vs ৳0 |
| RP2-B08 | D1 | {"kpis":{"Total Orders":11,"Order Value":4970,"Paid Amount":3600,"Unpaid":1370},"rows":0,"sumPaid":null} |
| RP2-B11 | D1 | {"reportKpis":{"Holding Value":87830,"Reorder Required":0,"Stockouts":5,"Dead Stock Risk":10},"inventorySummary":{"tracked":34,"physical":441,"available":409,"reserved":32,"healthy":13,"low":15,"out":6,"reserved_rows":9,"products_tracked":24,"products_healthy":10,"products_low":10,"products_out":4,"products_reserved":8},"apiKeys":["currency","period","filters","summary","actions","rows"]} |
| RP2-C02 | D1 | {"2026-12-01→2026-11-01":"HTTP 422; ok","2099-01-01→2099-12-31":"HTTP 200; No sales recorded in this period","2000-01-01→2099-12-31":"HTTP 422; ok","2026-11-30→2026-11-30":"HTTP 200; ok"} |
| RP2-C03 | D1 | switch report keeps range: true; url https://app.ecombaba.xyz/admin/reports/orders |
| RP2-C04 | D1 | stored filters: {"preset":"custom","customFrom":"2026-11-10","customTo":"2026-11-20","channel":"all","branch":"all","compareMode":"previ; URL wins: true; after clearing → "Nov 1 – 30, 2026" |
| RP2-C05 | D1 | 0 report requests in 20 s idle |
| RP2-C06 | D1 | forced 503: retry buttons 2; old November figure still shown false; "Sales Summary Export Oct 1 – 31, 2026 All branches All channels Compare: Previous Oct 1 – 31, 2026 · vs Aug 31 – Sep 30, 2026 Updated just now · Asia/Dhaka Some" |
| RP2-D01 | D1 | export menu: PDF report Branded A4 · summary, table, totals, CSV UTF-8 BOM · unformatted numbers, Excel (.xlsx) Typed cells + Summary sheet; capabilities {"success":true,"message":"Reporting capabilities.","data":{"meta":{"generated_at":"2026-11-30T12:15:21+06:00","data_as_of":"2026-11-30T12:15:21+06:00","timezone":"Asia/Dhaka","currency":"BDT","filters":{"shop_id":null,"channel":"all","compare":" |
| RP2-D01 | D1 | CSV offered although capabilities say export_csv:false: checked in RP2-D02 |
| RP2-D02/D03 | D1 | CSV 16 rows (screen 4), BOM true, header Report: \| Sales Summary |
| RP2-E01 | D1 | templates: Weekly Business Review, Business Health, Inventory Action Report, Customer Retention Report, Profitability Review, Returns & Cancellations, Fulfilment Review, Directional Forecast |

## Skipped

| Test | Device | Reason |
|---|---|---|
| A. Foundations › RP2-A02 date basis: future-dated orders counted on the same day everywhere | D1 |  |
| A. Foundations › RP2-A03 23:50 vs 00:10 Asia/Dhaka split | D1 |  |
| B. Report pages › RP2-B04 unshipped Social orders: COGS with the sale (L1-04) | D1 |  |
| B. Report pages › RP2-B07 payment-method split = payments (L1-07) | D1 |  |
| B. Report pages › RP2-B09 Returns refund = Returns Ledger = Finance (L1-08) | D1 |  |
| B. Report pages › RP2-B10 Products report per product / variant | D1 |  |
| B. Report pages › RP2-B12 Customers report dues = Customers page | D1 |  |
| B. Report pages › RP2-B13 Geography districts incl. Other / POS | D1 |  |
| B. Report pages › RP2-B14 Fulfilment stage times from real timestamps | D1 |  |
| B. Report pages › RP2-B15 Promotions report excludes manual discounts | D1 |  |
| B. Report pages › RP2-B19 legacy tables = new reports | D1 |  |
| B. Report pages › RP2-B20 drill-down opens Orders with the same filter | D1 |  |
| C. Filters, URL, performance › RP2-C01 branch / channel filters combine; All = sum | D1 |  |
| D. Export › RP2-D04 empty period export | D1 |  |
| E. Report Studio › RP2-E02 custom builder measures × groupings | D1 |  |
| E. Report Studio › RP2-E03 saved reports rename / re-run / delete | D1 |  |
| E. Report Studio › RP2-E05 runs list | D1 |  |
| E. Report Studio › RP2-E06 Studio on an empty period | D1 |  |
| F. Master Reports and Voice › RP2-F02 voice: microphone permission, "sales today" = Dashboard | D1 |  |
| G. Permissions and security › RP2-G01 staff: which reports; profitability hidden? | D1 | auth/staff.json missing or expired: run `npm run auth:staff` |
| M. Mobile › RP2-M01 hub on a phone @mobile | D1 | device policy: not run on D1 |
| M. Mobile › RP2-M02 KPI cards and charts fit on a phone @mobile | D1 | device policy: not run on D1 |
| M. Mobile › RP2-M03 Daily Sales Ledger: sticky date or cards; row tap works @mobile | D1 | device policy: not run on D1 |
| M. Mobile › RP2-M04 filter sheet on a phone; Back closes it @mobile | D1 | device policy: not run on D1 |
| M. Mobile › RP2-M05 export from a phone @mobile | D1 |  |
| M. Mobile › RP2-M06 Report Studio template cards readable @mobile | D1 | device policy: not run on D1 |
| M. Mobile › RP2-M07 landscape re-flow @mobile | D1 | device policy: not run on D1 |
| M. Mobile › RP2-M08 large numbers in cards on 320 px @mobile | D1 | device policy: not run on D1 |

## 5xx responses seen

- `GET 503 https://app.ecombaba.xyz/api/v1/admin/reports/intelligence/sales?from=2026-10-01&to=2026-10-31&compare=previous&limit=100`
- `POST 503 https://app.ecombaba.xyz/api/v1/admin/master-reports/summary`

## Data created

None.
