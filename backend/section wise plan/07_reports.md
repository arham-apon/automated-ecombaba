# 07 · Reports: ultimate test plan

**Scope:**

| Area | What |
|---|---|
| Hub | `/admin/reports`: search, categories All 16 / Sales & Revenue 5 / Products & Stock 3 / Customers & Money 2 / Fulfillment & Geography 2 / Owner Briefing 3 / Custom & Studio 1; pinned reports |
| Report pages | `/admin/reports/` + `sales`, `orders`, `branches`, `channels`, `promotions`, `products`, `inventory`, `returns`, `customers`, `profitability`, `geography`, `fulfillment`, `business-health`, `weekly-review`, `forecast` |
| Legacy tables | `/admin/reports/categories`, `/districts`, `/months` |
| Report Studio | `/admin/reports/studio`: 8 templates, custom builder, saved reports, schedules, runs |
| Other | Master Reports `/admin/master-reports` (404 today); Voice reporting (enabled on the plan) |
| Shared controls | Filters (period Today / 7 / 30 / This month / custom, branch, channel), Compare: Previous, Export |
| Server | `/api/v1/admin/reports/...`; `capabilities` says `export_csv: false` for every report |

**Already in `TEST-PLAN-2` Part B:** RP-01 … RP-40 (worksheets, boundaries, comparisons, consistency matrix, export, midnight). **Run them all again**, now that reports are unlocked. This file adds what they did not cover and the bugs found since.

## Known bugs to re-test
| ID | Short |
|---|---|
| TJB-01 / M1-14 | Master Reports 503 → now 404 with "Go to Admin Login" |
| TJB-09 / TJB-15 | Order Report formats and totals |
| TJB-16 | "N sales channels active" with no sales |
| BUG-036 / L1-08 | Returns report refund value ≠ Sales / Finance |
| B1-04 | Studio templates (fixed 22 Nov) |
| B1-09 / B4-21 | Retry / lock wording (fixed when unlocked) |
| B1-10 | Date range (fixed) |
| B4-12 | Profitability link |
| M1-13 | Export enabled on empty / locked data |
| **L1-02** | Reports (by created_at) vs Finance / Dashboard (by order_date); two meanings of "Net Sales" |
| **L1-03** | Gross profit > net sales on returned orders |
| **L1-04** | Social orders: sales counted, COGS ৳0 until shipped |
| **L1-06** | Daily ledger Gross = Net, Discounts ৳0, Units —, raw debug table |
| **L1-07** | Payment-method split ignores real payments |
| **L1-09** | Orders report Total paid off by ৳1,804 |
| P1-08 | Customer Intelligence misses recent orders (fixed) |
| frontend §5 | Hero, nested tabs, legacy-table styling |

---

## A. Foundations: one written counting rule
Before testing numbers, write down from each report's info icons / definitions (the API returns `definitions`):
- **Net sales:** "non-cancelled order value after recorded refunds".
- **Gross sales:** "grand total of non-cancelled orders before refunds" (includes delivery?).
- **Gross profit:** "recorded gross profit on non-cancelled orders" (returns?).
- **Orders:** count rule.
- **Return rate:** "return requests / non-cancelled orders".
- **Which date is used:** order date or creation date.

| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| RP2-A01 | P1 | Read every definition; compare Reports with Finance Summary and Dashboard for the same names | Same word = same rule across the app | "Net Sales" differs (L1-02) |
| RP2-A02 | P1 | Date basis: the future-dated order `ORD-P-1795284727313730` (order date 25 Dec, created 22 Nov) and `ORD-P-1792924984836852` (30 Nov / 25 Oct) | One basis everywhere | Counted on different days on different screens |
| RP2-A03 | P1 | Time zone: an order at 23:50 and one at 00:10 Asia/Dhaka (RP-33) | Same day split on every report and the Dashboard | — |

## B. Every report page (RP-01 … RP-40 plus)
| ID | Pri | Steps | Expected |
|---|---|---|---|
| RP2-B01 | P1 | Run RP-01 … RP-40 from `TEST-PLAN-2` with the current data; rebuild the W1 / W2 worksheets from the orders API (by both date bases) | All rows filled |
| RP2-B02 | P1 | Each page's KPI cards = its own tables (sum of the daily ledger = KPI total; channels sum = total; branches sum = total) | Exact (L1-06 daily ledger Gross column) |
| RP2-B03 | P1 | Gross profit per order ≤ net sales unless the cost is negative; returned orders reduce profit proportionally | L1-03 |
| RP2-B04 | P1 | Unshipped Social orders: profit and COGS rule (L1-04) | Cost counted with the sale |
| RP2-B05 | P1 | Discounts column per day = sum of order discounts that day | Not ৳0 (L1-06) |
| RP2-B06 | P1 | Units column filled | Not "—" |
| RP2-B07 | P1 | Payment-method breakdown = sum of payments by method (cash, bKash, Nagad, card, bank, online, split) | L1-07 |
| RP2-B08 | P1 | Orders report: Total paid = Σ paid_amount; paid + due = total (+ refunds explained) | L1-09 |
| RP2-B09 | P1 | Returns report refund value = Returns Ledger total = Finance refunds (same period, same rule) | L1-08 |
| RP2-B10 | P1 | Products report: units and revenue per product; variant rows; products with no cost flagged | — |
| RP2-B11 | P1 | Inventory report: stock value = Σ available × cost (`stock_value` 78,100 on 22 Nov), dead stock, reorder, stockout count vs Inventory / Flow / Action Center | Same counts (B4-11 family) |
| RP2-B12 | P1 | Customers report: new vs returning, repeat rate, top buyers, customer dues = Customers page "Has due" total (৳13,888.40) | — |
| RP2-B13 | P1 | Geography: districts incl. "Other" and POS (no district); spelling variants | — |
| RP2-B14 | P1 | Fulfilment: stage times from the real status timestamps; average fulfilment minutes not negative | — |
| RP2-B15 | P1 | Promotions report: uses and discount per promotion; manual discounts excluded | — |
| RP2-B16 | P1 | Business Health, Weekly Review, Forecast: every sentence matches the numbers; no NaN / Infinity / absurd forecasts from one big day (25 Oct ৳17,782) | — |
| RP2-B17 | P1 | Comparison "Previous period": previous ৳0 → shows "New" / "—", never Infinity% (all `change_percent: null` today, so check what the UI prints) | — |
| RP2-B18 | P1 | Raw / debug output anywhere (field names like `net_sales`, unformatted 1319.76) | None (L1-06) |
| RP2-B19 | P2 | Legacy tables categories / districts / months: totals = the new reports | — |
| RP2-B20 | P2 | Order lists inside reports ("Click any row to view underlying orders"): the drill-down opens Orders with the same period and filter | — |

## C. Filters, URL and performance
| ID | Pri | Steps | Expected |
|---|---|---|---|
| RP2-C01 | P1 | Branch / Channel filters combine; Website channel empty state; "All channels" = sum | — |
| RP2-C02 | P1 | Custom range: From > To, future, 2000–2099, the same day, empty | Clear handling; no 500 |
| RP2-C03 | P1 | Filters in the URL; copy into a new tab; Back / Forward; switching report keeps filters | — |
| RP2-C04 | P1 | Filter remembered in browser storage (`ecombaba-reporting-filters-v1`) vs URL: which wins? Clear storage → defaults | Predictable |
| RP2-C05 | P2 | Large range speed; 16 reports opened in a row; no repeated requests (no polling loops like B2-15) | — |
| RP2-C06 | P2 | Request fails (block it) → an error with Retry; stale numbers never shown with a new filter | — |

## D. Export (save files to `latest/exports/`)
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| RP2-D01 | P1 | Export menu on each report: formats offered vs `capabilities.export_csv: false` | Menu matches capabilities (hide or disable when unsupported) | Export offered but fails / downloads nothing |
| RP2-D02 | P1 | Export with filters: rows and totals = screen; title shows period and filters; UTF-8 Bangla; phone leading zeros; dates in Asia/Dhaka; numbers as numbers | — | — |
| RP2-D03 | P1 | Formula injection: customer named `=1+1 Test` / `@SUM(1)` exported | Escaped | Executes in Excel |
| RP2-D04 | P2 | Empty period export | A file with headers only, or a message | — |

## E. Report Studio
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| RP2-E01 | P1 | Each of the 8 templates: saves once (22 Nov: "Weekly Business Review" saved, no duplicate on a second tap); preview numbers = the matching report page | — | Template ignores filters |
| RP2-E02 | P1 | Custom builder (RP-22): no measure → blocked; 6 measures × grouping by product / channel / branch / none | Totals match | — |
| RP2-E03 | P1 | Saved reports: rename, re-run with a new period, delete (SW only), names with `<b>` / 200 characters | — | — |
| RP2-E04 | P1 | **Schedules:** create a schedule (ask the owner: does it **send e-mail / SMS**? If yes, use only the owner's own address with an OK); frequency, time zone, next run time; pause; delete | Next run correct in Asia/Dhaka; nothing sent without consent | "Create schedule" button text invisible (frontend 1.0:1 contrast) |
| RP2-E05 | P1 | Runs list: each run shows status, time, a link to the output | — | — |
| RP2-E06 | P2 | Studio on a period with no data | Empty state, not ৳0 as data | — |

## F. Master Reports and Voice
| ID | Pri | Steps | Expected |
|---|---|---|---|
| RP2-F01 | P1 | `/admin/master-reports`: page restored or the link removed everywhere (sidebar, More page, Studio) | No 404; never "Go to Admin Login" for a signed-in user (M1-14) |
| RP2-F02 | P2 | Voice reporting (enabled on the plan): where is it? microphone permission prompt; deny → clear message; allow → ask "sales today" → answer = Dashboard | Correct, or the feature is hidden |

## G. Permissions and security
- A staff account: which reports? Is profitability / cost hidden from cashiers?
- Report APIs return only this tenant's data.
- Customer names / phones in report exports are visible only to allowed roles.

## M. Mobile (run M-common, plus)
| ID | Pri | Steps | Expected | Bug if (desktop OK, mobile fails) |
|---|---|---|---|---|
| RP2-M01 | P1 | Hub on 375 px: categories, search, pinned | Usable | — |
| RP2-M02 | P1 | Each report: KPI cards 2 per row readable (৳30,243 not clipped); charts fit (330 px SVG today) and can be read (tooltips on tap) | — | — |
| RP2-M03 | P1 | Tables: the Daily Sales Ledger is 664 px in 375 → sticky date column or cards; "Click any row" works with a tap | — | Row tap does nothing |
| RP2-M04 | P1 | Filters sheet on a phone: period chips / custom date pickers (Android native), branch / channel selects, Apply; Back closes the sheet (M1-08) | — | Chips hidden (M1-09 pattern) |
| RP2-M05 | P1 | Export from a phone: file saved and opens | — | — |
| RP2-M06 | P1 | Report Studio on a phone: template cards (frontend: description one word per line), builder steps, schedule form | Usable | — |
| RP2-M07 | P2 | Landscape: charts re-flow | — | — |
| RP2-M08 | P2 | Very large numbers (৳1,23,45,678) in cards on 320 px | No overflow | — |

## Exit criteria
One counting rule, written and used by Reports, Finance and the Dashboard. Every KPI equals its own table and the orders data. Returns and unshipped orders are handled consistently. Export matches the screen. No report shows raw / debug data.
