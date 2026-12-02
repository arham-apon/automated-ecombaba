# Section 07 · reports: automated run

**Run:** 2026-11-30 06:46 UTC · https://app.ecombaba.xyz · spec `tests/07_reports.spec.ts`

| New bugs | Re-tests | Passed | Failed (triage) | Skipped |
|---|---|---|---|---|
| 0 | 0 | 0 | 7 | 315 |

## New bugs

None.

## Re-test table (known bugs, original IDs)

None recorded.

## Passed tests

None.

## Failed assertions to triage

Failures not yet written up as a bug or re-test above. Check each one by hand before raising it.

| Test | Device | Error |
|---|---|---|
| A. Foundations › RP2-A01 "Net Sales" means the same in Reports, Finance and Dashboard | D1 | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. Foundations › RP2-A01 "Net Sales" means the same in Reports, Finance and Dashboard | D2 | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. Foundations › RP2-A01 "Net Sales" means the same in Reports, Finance and Dashboard | D3-portrait | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. Foundations › RP2-A01 "Net Sales" means the same in Reports, Finance and Dashboard | D3-landscape | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. Foundations › RP2-A01 "Net Sales" means the same in Reports, Finance and Dashboard | M1 | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. Foundations › RP2-A01 "Net Sales" means the same in Reports, Finance and Dashboard | M2 | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. Foundations › RP2-A01 "Net Sales" means the same in Reports, Finance and Dashboard | M3 | Error: worker process exited unexpectedly (code=3221225794, signal=null) |

## Skipped

| Test | Device | Reason |
|---|---|---|
| A. Foundations › RP2-A02 date basis: future-dated orders counted on the same day everywhere | D1 |  |
| A. Foundations › RP2-A03 23:50 vs 00:10 Asia/Dhaka split | D1 |  |
| B. Report pages › RP2-B01/B17/B18 every report loads: no 5xx, NaN, Infinity or raw field names @primary | D1 |  |
| B. Report pages › RP2-B02/B05/B06 Sales: KPI = Σ daily ledger; discounts and units filled | D1 |  |
| B. Report pages › RP2-B03 gross profit ≤ net sales per day | D1 |  |
| B. Report pages › RP2-B08 Orders report: paid + due = total; Σ paid = KPI | D1 |  |
| B. Report pages › RP2-B11 Inventory report vs Inventory / Flow counts | D1 |  |
| B. Report pages › RP2-B16 Business Health / Weekly Review / Forecast sentences have numbers that exist | D1 |  |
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
| C. Filters, URL, performance › RP2-C02 custom range: From > To, far future, 2000–2099 give no 5xx | D1 |  |
| C. Filters, URL, performance › RP2-C03 filters live in the URL; Back / Forward; new tab keeps them | D1 |  |
| C. Filters, URL, performance › RP2-C04 stored filters vs URL: URL wins; clearing storage resets | D1 |  |
| C. Filters, URL, performance › RP2-C05 no polling loop: request count stays flat while idle | D1 |  |
| C. Filters, URL, performance › RP2-C06 failed request → error with Retry; no stale numbers | D1 |  |
| C. Filters, URL, performance › RP2-C01 branch / channel filters combine; All = sum | D1 |  |
| D. Export › RP2-D01 Export menu vs capabilities | D1 |  |
| D. Export › RP2-D02/D03 Export sales: rows = screen, Bangla, formula escaping @primary | D1 |  |
| D. Export › RP2-D04 empty period export | D1 |  |
| E. Report Studio › RP2-E01 8 templates listed; "Use template" opens the right one | D1 |  |
| E. Report Studio › RP2-E04 schedule form: shows recipients / channel; NOT saved (no sends) | D1 |  |
| E. Report Studio › RP2-E02 custom builder measures × groupings | D1 |  |
| E. Report Studio › RP2-E03 saved reports rename / re-run / delete | D1 |  |
| E. Report Studio › RP2-E05 runs list | D1 |  |
| E. Report Studio › RP2-E06 Studio on an empty period | D1 |  |
| F. Master Reports and Voice › RP2-F01 /admin/master-reports loads without 404 / 503 / login prompt | D1 |  |
| F. Master Reports and Voice › RP2-F02 voice: microphone permission, "sales today" = Dashboard | D1 |  |
| G. Permissions and security › RP2-G01 staff: which reports; profitability hidden? | D1 |  |
| G. Permissions and security › RP2-G02 report APIs leak no secrets | D1 |  |
| M. Mobile › RP2-M01 hub on a phone @mobile | D1 |  |
| M. Mobile › RP2-M02 KPI cards and charts fit on a phone @mobile | D1 |  |
| M. Mobile › RP2-M03 Daily Sales Ledger: sticky date or cards; row tap works @mobile | D1 |  |
| M. Mobile › RP2-M04 filter sheet on a phone; Back closes it @mobile | D1 |  |
| M. Mobile › RP2-M05 export from a phone @mobile | D1 |  |
| M. Mobile › RP2-M06 Report Studio template cards readable @mobile | D1 |  |
| M. Mobile › RP2-M07 landscape re-flow @mobile | D1 |  |
| M. Mobile › RP2-M08 large numbers in cards on 320 px @mobile | D1 |  |
| A. Foundations › RP2-A02 date basis: future-dated orders counted on the same day everywhere | D2 |  |
| A. Foundations › RP2-A03 23:50 vs 00:10 Asia/Dhaka split | D2 |  |
| B. Report pages › RP2-B01/B17/B18 every report loads: no 5xx, NaN, Infinity or raw field names @primary | D2 |  |
| B. Report pages › RP2-B02/B05/B06 Sales: KPI = Σ daily ledger; discounts and units filled | D2 |  |
| B. Report pages › RP2-B03 gross profit ≤ net sales per day | D2 |  |
| B. Report pages › RP2-B08 Orders report: paid + due = total; Σ paid = KPI | D2 |  |
| B. Report pages › RP2-B11 Inventory report vs Inventory / Flow counts | D2 |  |
| B. Report pages › RP2-B16 Business Health / Weekly Review / Forecast sentences have numbers that exist | D2 |  |
| B. Report pages › RP2-B04 unshipped Social orders: COGS with the sale (L1-04) | D2 |  |
| B. Report pages › RP2-B07 payment-method split = payments (L1-07) | D2 |  |
| B. Report pages › RP2-B09 Returns refund = Returns Ledger = Finance (L1-08) | D2 |  |
| B. Report pages › RP2-B10 Products report per product / variant | D2 |  |
| B. Report pages › RP2-B12 Customers report dues = Customers page | D2 |  |
| B. Report pages › RP2-B13 Geography districts incl. Other / POS | D2 |  |
| B. Report pages › RP2-B14 Fulfilment stage times from real timestamps | D2 |  |
| B. Report pages › RP2-B15 Promotions report excludes manual discounts | D2 |  |
| B. Report pages › RP2-B19 legacy tables = new reports | D2 |  |
| B. Report pages › RP2-B20 drill-down opens Orders with the same filter | D2 |  |
| C. Filters, URL, performance › RP2-C02 custom range: From > To, far future, 2000–2099 give no 5xx | D2 |  |
| C. Filters, URL, performance › RP2-C03 filters live in the URL; Back / Forward; new tab keeps them | D2 |  |
| C. Filters, URL, performance › RP2-C04 stored filters vs URL: URL wins; clearing storage resets | D2 |  |
| C. Filters, URL, performance › RP2-C05 no polling loop: request count stays flat while idle | D2 |  |
| C. Filters, URL, performance › RP2-C06 failed request → error with Retry; no stale numbers | D2 |  |
| C. Filters, URL, performance › RP2-C01 branch / channel filters combine; All = sum | D2 |  |
| D. Export › RP2-D01 Export menu vs capabilities | D2 |  |
| D. Export › RP2-D02/D03 Export sales: rows = screen, Bangla, formula escaping @primary | D2 |  |
| D. Export › RP2-D04 empty period export | D2 |  |
| E. Report Studio › RP2-E01 8 templates listed; "Use template" opens the right one | D2 |  |
| E. Report Studio › RP2-E04 schedule form: shows recipients / channel; NOT saved (no sends) | D2 |  |
| E. Report Studio › RP2-E02 custom builder measures × groupings | D2 |  |
| E. Report Studio › RP2-E03 saved reports rename / re-run / delete | D2 |  |
| E. Report Studio › RP2-E05 runs list | D2 |  |
| E. Report Studio › RP2-E06 Studio on an empty period | D2 |  |
| F. Master Reports and Voice › RP2-F01 /admin/master-reports loads without 404 / 503 / login prompt | D2 |  |
| F. Master Reports and Voice › RP2-F02 voice: microphone permission, "sales today" = Dashboard | D2 |  |
| G. Permissions and security › RP2-G01 staff: which reports; profitability hidden? | D2 |  |
| G. Permissions and security › RP2-G02 report APIs leak no secrets | D2 |  |
| M. Mobile › RP2-M01 hub on a phone @mobile | D2 |  |
| M. Mobile › RP2-M02 KPI cards and charts fit on a phone @mobile | D2 |  |
| M. Mobile › RP2-M03 Daily Sales Ledger: sticky date or cards; row tap works @mobile | D2 |  |
| M. Mobile › RP2-M04 filter sheet on a phone; Back closes it @mobile | D2 |  |
| M. Mobile › RP2-M05 export from a phone @mobile | D2 |  |
| M. Mobile › RP2-M06 Report Studio template cards readable @mobile | D2 |  |
| M. Mobile › RP2-M07 landscape re-flow @mobile | D2 |  |
| M. Mobile › RP2-M08 large numbers in cards on 320 px @mobile | D2 |  |
| A. Foundations › RP2-A02 date basis: future-dated orders counted on the same day everywhere | D3-portrait |  |
| A. Foundations › RP2-A03 23:50 vs 00:10 Asia/Dhaka split | D3-portrait |  |
| B. Report pages › RP2-B01/B17/B18 every report loads: no 5xx, NaN, Infinity or raw field names @primary | D3-portrait |  |
| B. Report pages › RP2-B02/B05/B06 Sales: KPI = Σ daily ledger; discounts and units filled | D3-portrait |  |
| B. Report pages › RP2-B03 gross profit ≤ net sales per day | D3-portrait |  |
| B. Report pages › RP2-B08 Orders report: paid + due = total; Σ paid = KPI | D3-portrait |  |
| B. Report pages › RP2-B11 Inventory report vs Inventory / Flow counts | D3-portrait |  |
| B. Report pages › RP2-B16 Business Health / Weekly Review / Forecast sentences have numbers that exist | D3-portrait |  |
| B. Report pages › RP2-B04 unshipped Social orders: COGS with the sale (L1-04) | D3-portrait |  |
| B. Report pages › RP2-B07 payment-method split = payments (L1-07) | D3-portrait |  |
| B. Report pages › RP2-B09 Returns refund = Returns Ledger = Finance (L1-08) | D3-portrait |  |
| B. Report pages › RP2-B10 Products report per product / variant | D3-portrait |  |
| B. Report pages › RP2-B12 Customers report dues = Customers page | D3-portrait |  |
| B. Report pages › RP2-B13 Geography districts incl. Other / POS | D3-portrait |  |
| B. Report pages › RP2-B14 Fulfilment stage times from real timestamps | D3-portrait |  |
| B. Report pages › RP2-B15 Promotions report excludes manual discounts | D3-portrait |  |
| B. Report pages › RP2-B19 legacy tables = new reports | D3-portrait |  |
| B. Report pages › RP2-B20 drill-down opens Orders with the same filter | D3-portrait |  |
| C. Filters, URL, performance › RP2-C02 custom range: From > To, far future, 2000–2099 give no 5xx | D3-portrait |  |
| C. Filters, URL, performance › RP2-C03 filters live in the URL; Back / Forward; new tab keeps them | D3-portrait |  |
| C. Filters, URL, performance › RP2-C04 stored filters vs URL: URL wins; clearing storage resets | D3-portrait |  |
| C. Filters, URL, performance › RP2-C05 no polling loop: request count stays flat while idle | D3-portrait |  |
| C. Filters, URL, performance › RP2-C06 failed request → error with Retry; no stale numbers | D3-portrait |  |
| C. Filters, URL, performance › RP2-C01 branch / channel filters combine; All = sum | D3-portrait |  |
| D. Export › RP2-D01 Export menu vs capabilities | D3-portrait |  |
| D. Export › RP2-D02/D03 Export sales: rows = screen, Bangla, formula escaping @primary | D3-portrait |  |
| D. Export › RP2-D04 empty period export | D3-portrait |  |
| E. Report Studio › RP2-E01 8 templates listed; "Use template" opens the right one | D3-portrait |  |
| E. Report Studio › RP2-E04 schedule form: shows recipients / channel; NOT saved (no sends) | D3-portrait |  |
| E. Report Studio › RP2-E02 custom builder measures × groupings | D3-portrait |  |
| E. Report Studio › RP2-E03 saved reports rename / re-run / delete | D3-portrait |  |
| E. Report Studio › RP2-E05 runs list | D3-portrait |  |
| E. Report Studio › RP2-E06 Studio on an empty period | D3-portrait |  |
| F. Master Reports and Voice › RP2-F01 /admin/master-reports loads without 404 / 503 / login prompt | D3-portrait |  |
| F. Master Reports and Voice › RP2-F02 voice: microphone permission, "sales today" = Dashboard | D3-portrait |  |
| G. Permissions and security › RP2-G01 staff: which reports; profitability hidden? | D3-portrait |  |
| G. Permissions and security › RP2-G02 report APIs leak no secrets | D3-portrait |  |
| M. Mobile › RP2-M01 hub on a phone @mobile | D3-portrait |  |
| M. Mobile › RP2-M02 KPI cards and charts fit on a phone @mobile | D3-portrait |  |
| M. Mobile › RP2-M03 Daily Sales Ledger: sticky date or cards; row tap works @mobile | D3-portrait |  |
| M. Mobile › RP2-M04 filter sheet on a phone; Back closes it @mobile | D3-portrait |  |
| M. Mobile › RP2-M05 export from a phone @mobile | D3-portrait |  |
| M. Mobile › RP2-M06 Report Studio template cards readable @mobile | D3-portrait |  |
| M. Mobile › RP2-M07 landscape re-flow @mobile | D3-portrait |  |
| M. Mobile › RP2-M08 large numbers in cards on 320 px @mobile | D3-portrait |  |
| A. Foundations › RP2-A02 date basis: future-dated orders counted on the same day everywhere | D3-landscape |  |
| A. Foundations › RP2-A03 23:50 vs 00:10 Asia/Dhaka split | D3-landscape |  |
| B. Report pages › RP2-B01/B17/B18 every report loads: no 5xx, NaN, Infinity or raw field names @primary | D3-landscape |  |
| B. Report pages › RP2-B02/B05/B06 Sales: KPI = Σ daily ledger; discounts and units filled | D3-landscape |  |
| B. Report pages › RP2-B03 gross profit ≤ net sales per day | D3-landscape |  |
| B. Report pages › RP2-B08 Orders report: paid + due = total; Σ paid = KPI | D3-landscape |  |
| B. Report pages › RP2-B11 Inventory report vs Inventory / Flow counts | D3-landscape |  |
| B. Report pages › RP2-B16 Business Health / Weekly Review / Forecast sentences have numbers that exist | D3-landscape |  |
| B. Report pages › RP2-B04 unshipped Social orders: COGS with the sale (L1-04) | D3-landscape |  |
| B. Report pages › RP2-B07 payment-method split = payments (L1-07) | D3-landscape |  |
| B. Report pages › RP2-B09 Returns refund = Returns Ledger = Finance (L1-08) | D3-landscape |  |
| B. Report pages › RP2-B10 Products report per product / variant | D3-landscape |  |
| B. Report pages › RP2-B12 Customers report dues = Customers page | D3-landscape |  |
| B. Report pages › RP2-B13 Geography districts incl. Other / POS | D3-landscape |  |
| B. Report pages › RP2-B14 Fulfilment stage times from real timestamps | D3-landscape |  |
| B. Report pages › RP2-B15 Promotions report excludes manual discounts | D3-landscape |  |
| B. Report pages › RP2-B19 legacy tables = new reports | D3-landscape |  |
| B. Report pages › RP2-B20 drill-down opens Orders with the same filter | D3-landscape |  |
| C. Filters, URL, performance › RP2-C02 custom range: From > To, far future, 2000–2099 give no 5xx | D3-landscape |  |
| C. Filters, URL, performance › RP2-C03 filters live in the URL; Back / Forward; new tab keeps them | D3-landscape |  |
| C. Filters, URL, performance › RP2-C04 stored filters vs URL: URL wins; clearing storage resets | D3-landscape |  |
| C. Filters, URL, performance › RP2-C05 no polling loop: request count stays flat while idle | D3-landscape |  |
| C. Filters, URL, performance › RP2-C06 failed request → error with Retry; no stale numbers | D3-landscape |  |
| C. Filters, URL, performance › RP2-C01 branch / channel filters combine; All = sum | D3-landscape |  |
| D. Export › RP2-D01 Export menu vs capabilities | D3-landscape |  |
| D. Export › RP2-D02/D03 Export sales: rows = screen, Bangla, formula escaping @primary | D3-landscape |  |
| D. Export › RP2-D04 empty period export | D3-landscape |  |
| E. Report Studio › RP2-E01 8 templates listed; "Use template" opens the right one | D3-landscape |  |
| E. Report Studio › RP2-E04 schedule form: shows recipients / channel; NOT saved (no sends) | D3-landscape |  |
| E. Report Studio › RP2-E02 custom builder measures × groupings | D3-landscape |  |
| E. Report Studio › RP2-E03 saved reports rename / re-run / delete | D3-landscape |  |
| E. Report Studio › RP2-E05 runs list | D3-landscape |  |
| E. Report Studio › RP2-E06 Studio on an empty period | D3-landscape |  |
| F. Master Reports and Voice › RP2-F01 /admin/master-reports loads without 404 / 503 / login prompt | D3-landscape |  |
| F. Master Reports and Voice › RP2-F02 voice: microphone permission, "sales today" = Dashboard | D3-landscape |  |
| G. Permissions and security › RP2-G01 staff: which reports; profitability hidden? | D3-landscape |  |
| G. Permissions and security › RP2-G02 report APIs leak no secrets | D3-landscape |  |
| M. Mobile › RP2-M01 hub on a phone @mobile | D3-landscape |  |
| M. Mobile › RP2-M02 KPI cards and charts fit on a phone @mobile | D3-landscape |  |
| M. Mobile › RP2-M03 Daily Sales Ledger: sticky date or cards; row tap works @mobile | D3-landscape |  |
| M. Mobile › RP2-M04 filter sheet on a phone; Back closes it @mobile | D3-landscape |  |
| M. Mobile › RP2-M05 export from a phone @mobile | D3-landscape |  |
| M. Mobile › RP2-M06 Report Studio template cards readable @mobile | D3-landscape |  |
| M. Mobile › RP2-M07 landscape re-flow @mobile | D3-landscape |  |
| M. Mobile › RP2-M08 large numbers in cards on 320 px @mobile | D3-landscape |  |
| A. Foundations › RP2-A02 date basis: future-dated orders counted on the same day everywhere | M1 |  |
| A. Foundations › RP2-A03 23:50 vs 00:10 Asia/Dhaka split | M1 |  |
| B. Report pages › RP2-B01/B17/B18 every report loads: no 5xx, NaN, Infinity or raw field names @primary | M1 |  |
| B. Report pages › RP2-B02/B05/B06 Sales: KPI = Σ daily ledger; discounts and units filled | M1 |  |
| B. Report pages › RP2-B03 gross profit ≤ net sales per day | M1 |  |
| B. Report pages › RP2-B08 Orders report: paid + due = total; Σ paid = KPI | M1 |  |
| B. Report pages › RP2-B11 Inventory report vs Inventory / Flow counts | M1 |  |
| B. Report pages › RP2-B16 Business Health / Weekly Review / Forecast sentences have numbers that exist | M1 |  |
| B. Report pages › RP2-B04 unshipped Social orders: COGS with the sale (L1-04) | M1 |  |
| B. Report pages › RP2-B07 payment-method split = payments (L1-07) | M1 |  |
| B. Report pages › RP2-B09 Returns refund = Returns Ledger = Finance (L1-08) | M1 |  |
| B. Report pages › RP2-B10 Products report per product / variant | M1 |  |
| B. Report pages › RP2-B12 Customers report dues = Customers page | M1 |  |
| B. Report pages › RP2-B13 Geography districts incl. Other / POS | M1 |  |
| B. Report pages › RP2-B14 Fulfilment stage times from real timestamps | M1 |  |
| B. Report pages › RP2-B15 Promotions report excludes manual discounts | M1 |  |
| B. Report pages › RP2-B19 legacy tables = new reports | M1 |  |
| B. Report pages › RP2-B20 drill-down opens Orders with the same filter | M1 |  |
| C. Filters, URL, performance › RP2-C02 custom range: From > To, far future, 2000–2099 give no 5xx | M1 |  |
| C. Filters, URL, performance › RP2-C03 filters live in the URL; Back / Forward; new tab keeps them | M1 |  |
| C. Filters, URL, performance › RP2-C04 stored filters vs URL: URL wins; clearing storage resets | M1 |  |
| C. Filters, URL, performance › RP2-C05 no polling loop: request count stays flat while idle | M1 |  |
| C. Filters, URL, performance › RP2-C06 failed request → error with Retry; no stale numbers | M1 |  |
| C. Filters, URL, performance › RP2-C01 branch / channel filters combine; All = sum | M1 |  |
| D. Export › RP2-D01 Export menu vs capabilities | M1 |  |
| D. Export › RP2-D02/D03 Export sales: rows = screen, Bangla, formula escaping @primary | M1 |  |
| D. Export › RP2-D04 empty period export | M1 |  |
| E. Report Studio › RP2-E01 8 templates listed; "Use template" opens the right one | M1 |  |
| E. Report Studio › RP2-E04 schedule form: shows recipients / channel; NOT saved (no sends) | M1 |  |
| E. Report Studio › RP2-E02 custom builder measures × groupings | M1 |  |
| E. Report Studio › RP2-E03 saved reports rename / re-run / delete | M1 |  |
| E. Report Studio › RP2-E05 runs list | M1 |  |
| E. Report Studio › RP2-E06 Studio on an empty period | M1 |  |
| F. Master Reports and Voice › RP2-F01 /admin/master-reports loads without 404 / 503 / login prompt | M1 |  |
| F. Master Reports and Voice › RP2-F02 voice: microphone permission, "sales today" = Dashboard | M1 |  |
| G. Permissions and security › RP2-G01 staff: which reports; profitability hidden? | M1 |  |
| G. Permissions and security › RP2-G02 report APIs leak no secrets | M1 |  |
| M. Mobile › RP2-M01 hub on a phone @mobile | M1 |  |
| M. Mobile › RP2-M02 KPI cards and charts fit on a phone @mobile | M1 |  |
| M. Mobile › RP2-M03 Daily Sales Ledger: sticky date or cards; row tap works @mobile | M1 |  |
| M. Mobile › RP2-M04 filter sheet on a phone; Back closes it @mobile | M1 |  |
| M. Mobile › RP2-M05 export from a phone @mobile | M1 |  |
| M. Mobile › RP2-M06 Report Studio template cards readable @mobile | M1 |  |
| M. Mobile › RP2-M07 landscape re-flow @mobile | M1 |  |
| M. Mobile › RP2-M08 large numbers in cards on 320 px @mobile | M1 |  |
| A. Foundations › RP2-A02 date basis: future-dated orders counted on the same day everywhere | M2 |  |
| A. Foundations › RP2-A03 23:50 vs 00:10 Asia/Dhaka split | M2 |  |
| B. Report pages › RP2-B01/B17/B18 every report loads: no 5xx, NaN, Infinity or raw field names @primary | M2 |  |
| B. Report pages › RP2-B02/B05/B06 Sales: KPI = Σ daily ledger; discounts and units filled | M2 |  |
| B. Report pages › RP2-B03 gross profit ≤ net sales per day | M2 |  |
| B. Report pages › RP2-B08 Orders report: paid + due = total; Σ paid = KPI | M2 |  |
| B. Report pages › RP2-B11 Inventory report vs Inventory / Flow counts | M2 |  |
| B. Report pages › RP2-B16 Business Health / Weekly Review / Forecast sentences have numbers that exist | M2 |  |
| B. Report pages › RP2-B04 unshipped Social orders: COGS with the sale (L1-04) | M2 |  |
| B. Report pages › RP2-B07 payment-method split = payments (L1-07) | M2 |  |
| B. Report pages › RP2-B09 Returns refund = Returns Ledger = Finance (L1-08) | M2 |  |
| B. Report pages › RP2-B10 Products report per product / variant | M2 |  |
| B. Report pages › RP2-B12 Customers report dues = Customers page | M2 |  |
| B. Report pages › RP2-B13 Geography districts incl. Other / POS | M2 |  |
| B. Report pages › RP2-B14 Fulfilment stage times from real timestamps | M2 |  |
| B. Report pages › RP2-B15 Promotions report excludes manual discounts | M2 |  |
| B. Report pages › RP2-B19 legacy tables = new reports | M2 |  |
| B. Report pages › RP2-B20 drill-down opens Orders with the same filter | M2 |  |
| C. Filters, URL, performance › RP2-C02 custom range: From > To, far future, 2000–2099 give no 5xx | M2 |  |
| C. Filters, URL, performance › RP2-C03 filters live in the URL; Back / Forward; new tab keeps them | M2 |  |
| C. Filters, URL, performance › RP2-C04 stored filters vs URL: URL wins; clearing storage resets | M2 |  |
| C. Filters, URL, performance › RP2-C05 no polling loop: request count stays flat while idle | M2 |  |
| C. Filters, URL, performance › RP2-C06 failed request → error with Retry; no stale numbers | M2 |  |
| C. Filters, URL, performance › RP2-C01 branch / channel filters combine; All = sum | M2 |  |
| D. Export › RP2-D01 Export menu vs capabilities | M2 |  |
| D. Export › RP2-D02/D03 Export sales: rows = screen, Bangla, formula escaping @primary | M2 |  |
| D. Export › RP2-D04 empty period export | M2 |  |
| E. Report Studio › RP2-E01 8 templates listed; "Use template" opens the right one | M2 |  |
| E. Report Studio › RP2-E04 schedule form: shows recipients / channel; NOT saved (no sends) | M2 |  |
| E. Report Studio › RP2-E02 custom builder measures × groupings | M2 |  |
| E. Report Studio › RP2-E03 saved reports rename / re-run / delete | M2 |  |
| E. Report Studio › RP2-E05 runs list | M2 |  |
| E. Report Studio › RP2-E06 Studio on an empty period | M2 |  |
| F. Master Reports and Voice › RP2-F01 /admin/master-reports loads without 404 / 503 / login prompt | M2 |  |
| F. Master Reports and Voice › RP2-F02 voice: microphone permission, "sales today" = Dashboard | M2 |  |
| G. Permissions and security › RP2-G01 staff: which reports; profitability hidden? | M2 |  |
| G. Permissions and security › RP2-G02 report APIs leak no secrets | M2 |  |
| M. Mobile › RP2-M01 hub on a phone @mobile | M2 |  |
| M. Mobile › RP2-M02 KPI cards and charts fit on a phone @mobile | M2 |  |
| M. Mobile › RP2-M03 Daily Sales Ledger: sticky date or cards; row tap works @mobile | M2 |  |
| M. Mobile › RP2-M04 filter sheet on a phone; Back closes it @mobile | M2 |  |
| M. Mobile › RP2-M05 export from a phone @mobile | M2 |  |
| M. Mobile › RP2-M06 Report Studio template cards readable @mobile | M2 |  |
| M. Mobile › RP2-M07 landscape re-flow @mobile | M2 |  |
| M. Mobile › RP2-M08 large numbers in cards on 320 px @mobile | M2 |  |
| A. Foundations › RP2-A02 date basis: future-dated orders counted on the same day everywhere | M3 |  |
| A. Foundations › RP2-A03 23:50 vs 00:10 Asia/Dhaka split | M3 |  |
| B. Report pages › RP2-B01/B17/B18 every report loads: no 5xx, NaN, Infinity or raw field names @primary | M3 |  |
| B. Report pages › RP2-B02/B05/B06 Sales: KPI = Σ daily ledger; discounts and units filled | M3 |  |
| B. Report pages › RP2-B03 gross profit ≤ net sales per day | M3 |  |
| B. Report pages › RP2-B08 Orders report: paid + due = total; Σ paid = KPI | M3 |  |
| B. Report pages › RP2-B11 Inventory report vs Inventory / Flow counts | M3 |  |
| B. Report pages › RP2-B16 Business Health / Weekly Review / Forecast sentences have numbers that exist | M3 |  |
| B. Report pages › RP2-B04 unshipped Social orders: COGS with the sale (L1-04) | M3 |  |
| B. Report pages › RP2-B07 payment-method split = payments (L1-07) | M3 |  |
| B. Report pages › RP2-B09 Returns refund = Returns Ledger = Finance (L1-08) | M3 |  |
| B. Report pages › RP2-B10 Products report per product / variant | M3 |  |
| B. Report pages › RP2-B12 Customers report dues = Customers page | M3 |  |
| B. Report pages › RP2-B13 Geography districts incl. Other / POS | M3 |  |
| B. Report pages › RP2-B14 Fulfilment stage times from real timestamps | M3 |  |
| B. Report pages › RP2-B15 Promotions report excludes manual discounts | M3 |  |
| B. Report pages › RP2-B19 legacy tables = new reports | M3 |  |
| B. Report pages › RP2-B20 drill-down opens Orders with the same filter | M3 |  |
| C. Filters, URL, performance › RP2-C02 custom range: From > To, far future, 2000–2099 give no 5xx | M3 |  |
| C. Filters, URL, performance › RP2-C03 filters live in the URL; Back / Forward; new tab keeps them | M3 |  |
| C. Filters, URL, performance › RP2-C04 stored filters vs URL: URL wins; clearing storage resets | M3 |  |
| C. Filters, URL, performance › RP2-C05 no polling loop: request count stays flat while idle | M3 |  |
| C. Filters, URL, performance › RP2-C06 failed request → error with Retry; no stale numbers | M3 |  |
| C. Filters, URL, performance › RP2-C01 branch / channel filters combine; All = sum | M3 |  |
| D. Export › RP2-D01 Export menu vs capabilities | M3 |  |
| D. Export › RP2-D02/D03 Export sales: rows = screen, Bangla, formula escaping @primary | M3 |  |
| D. Export › RP2-D04 empty period export | M3 |  |
| E. Report Studio › RP2-E01 8 templates listed; "Use template" opens the right one | M3 |  |
| E. Report Studio › RP2-E04 schedule form: shows recipients / channel; NOT saved (no sends) | M3 |  |
| E. Report Studio › RP2-E02 custom builder measures × groupings | M3 |  |
| E. Report Studio › RP2-E03 saved reports rename / re-run / delete | M3 |  |
| E. Report Studio › RP2-E05 runs list | M3 |  |
| E. Report Studio › RP2-E06 Studio on an empty period | M3 |  |
| F. Master Reports and Voice › RP2-F01 /admin/master-reports loads without 404 / 503 / login prompt | M3 |  |
| F. Master Reports and Voice › RP2-F02 voice: microphone permission, "sales today" = Dashboard | M3 |  |
| G. Permissions and security › RP2-G01 staff: which reports; profitability hidden? | M3 |  |
| G. Permissions and security › RP2-G02 report APIs leak no secrets | M3 |  |
| M. Mobile › RP2-M01 hub on a phone @mobile | M3 |  |
| M. Mobile › RP2-M02 KPI cards and charts fit on a phone @mobile | M3 |  |
| M. Mobile › RP2-M03 Daily Sales Ledger: sticky date or cards; row tap works @mobile | M3 |  |
| M. Mobile › RP2-M04 filter sheet on a phone; Back closes it @mobile | M3 |  |
| M. Mobile › RP2-M05 export from a phone @mobile | M3 |  |
| M. Mobile › RP2-M06 Report Studio template cards readable @mobile | M3 |  |
| M. Mobile › RP2-M07 landscape re-flow @mobile | M3 |  |
| M. Mobile › RP2-M08 large numbers in cards on 320 px @mobile | M3 |  |

## Data created

None.
