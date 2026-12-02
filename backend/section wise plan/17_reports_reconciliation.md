# 17 · Reports: reconciliation with orders, returns and sales

**Written:** 2 Dec 2026. A follow-up to `07_reports.md`, built from the automated runs of 30 Nov and the old bug files (`TJB_tests_bugs_found*`, `found bugs - plan 4`, `latest/bugs/*.md`).
It reads the same screens as `07_reports.md` and adds the cross-checks with the new order sections (11–16). Read-only.

**Known bugs added** (re-test them, do not report them again):

| ID | Short |
|---|---|
| TJB-15 | Order Report totals do not match the Dashboard, the Orders list or each other |
| TJB-16 | "N sales channels active today" with no sales |
| BUG-036 | Returns report refund value and return rate wrong |
| B4-12 | Finance links to a locked report showing ৳0 |
| S07-01 | Insight text "Net sales increased 0.0%" (found 30 Nov) |

| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| RP2-H01 | P1 | Orders report "Orders" for a month = Orders page count for the same dates (non-cancelled), by order date | Same | TJB-15 |
| RP2-H02 | P1 | Sales Summary Orders KPI = Orders report = `orders` API count for the period | Same | TJB-15 |
| RP2-H03 | P1 | Returns report: refund value = Σ Returns Ledger refunds for the period; return rate ≤ 100% | Exact | BUG-036 |
| RP2-H04 | P1 | Channels report: POS + Social + Website = total net sales | Exact | — |
| RP2-H05 | P1 | Customers report dues = Customers page "Has due" total | Same | — |
| RP2-H06 | P1 | Today's Snapshot (hub) "Orders today" vs Orders "Today" tab | Same | Future-dated order counted |
| RP2-H07 | P2 | Dashboard "sales channels active today" with no sales today | Says 0 | TJB-16 |
| RP2-H08 | P1 | After the real-sale tests of sections 14 / 15 / 16: today's Sales Summary rises by exactly those SW sales; after the clean-up returns, refunds equal them | Exact | Double counting |

## Exit criteria
Every number checked here equals the same number on the Orders, Returns, Customers and Dashboard screens, or the screen says why it differs.
