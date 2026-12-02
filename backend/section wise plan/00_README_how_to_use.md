# Section-wise ultimate test plans: how to use them

**Site:** https://app.ecombaba.xyz · workspace "Arham Apon" · Main Branch · admin Utsho
**Written:** 22 Nov 2026, after reading every earlier plan (`TEST-PLAN-1` … `TEST-PLAN-7`, `TEST-PLAN-products-stock-barcode-pos2`), every bug file (`done tests/*`, `latest/bugs/1.md`, `2.md`, `4_ultimete_1.md`, `mobile_1.md`, `locked_1.md`), `frontend_issues.md`, and a fresh look at every screen.

## Files

| File | Section | Main paths |
|---|---|---|
| `01_products.md` | Products, Add / Edit product, variants, Categories, Barcodes & labels | `/admin/products`, `/admin/products/{id}`, `?add=1`, `?edit={id}`, `/admin/products/categories`, `/admin/barcodes` |
| `02_inventory.md` | Stock list, Inventory Flow, Receive, Adjust, Batch Purge, Defective & Usage, Store Transfers, Movements, reservations | `/admin/inventory`, `/flow`, `/receive`, `/adjust`, `/dispositions`, `/transfers` |
| `03_promotions.md` | Public Sale, Coupon, apply in POS / POS 2 / Social / Edit Order | `/admin/promotions` |
| `04_delivery_charge.md` | Delivery rate schedule and its use everywhere | `/admin/delivery-charge` |
| `05_action_center.md` | Alerts, severities, resolve / dismiss, Dashboard link | `/admin/action-center` |
| `06_offline_operations.md` | Offline devices, sync, reconciliation refunds | `/admin/offline-operations`, POS offline mode |
| `07_reports.md` | Every report, Report Studio, schedules, Master Reports, Export | `/admin/reports/*` |
| `08_activity_log.md` | Audit log, filters, Inspect, JSON, Export | `/admin/activity` |
| `09_customer_insights.md` | Customer Intelligence (all 9 tabs), checkout recovery, lineage tracer | `/admin/journeys` |
| `11_orders.md` (2 Dec) | Orders list, tabs, order window, Create / Edit / Pay / Ship / Cancel | `/admin/orders` |
| `12_customers.md` (2 Dec) | Customers list, customer window, New Customer | `/admin/customers` |
| `13_returns_exchanges.md` (2 Dec) | Returns Ledger, New return, New exchange | `/admin/returns` |
| `14_pos.md` (2 Dec) | Classic POS: search, cart, payments, sale | `/admin/pos` |
| `15_pos2.md` (2 Dec) | POS 2 (Bangla): catalogue, filters, carts, sale | `/admin/pos2` |
| `16_social_orders.md` (2 Dec) | New Social Order form and save | `/admin/social-commerce` |

| `17_reports_reconciliation.md` (2 Dec) | Reports checked against Orders, Returns, Customers and the new sales | `/admin/reports/*` |
| `18_action_center_followups.md` (2 Dec) | Action Center follow-ups: order alerts, links, severity, Dashboard | `/admin/action-center` |

**Real-sale tests (sections 11 and 13–16).**
- **What they do:** create real orders, payments and refunds on the live shop.
- **When they run:** only with `RUN_SALE_TESTS=true`, the "Include real-sale tests" box in the Test Desk.
- **What they use:** only `SW … <RUN>` products and customers.
- **Clean-up:**
  - every SW order is cancelled (if not delivered) or fully returned (if delivered);
  - the SW product's stock goes back to 0;
  - the product is archived.
- **What stays:** returns, exchanges and customers cannot be deleted. They stay as clearly-named SW records.

## Common rules (apply to every file)

**Access:** the plan is active (Starter, since 21 Nov). Locked on Starter: Social AI, AI Marketing, Meta, WooCommerce.

**Credentials:** the tester **never types passwords, tokens, API keys or pairing codes**. A staff account for permission tests is created and signed in by the owner.

**Test data:**
- Existing data first:
  - products QA100, OV Flow Tee, RC Tshirt A / B, category 1 T (+ versions), Test Product-1, QA Variant Tee, QA Simple Img, ZZ One Left Tee, ZZ Inactive Tee, OV Zero Price, OV Whole High
  - customers Ret / Soc / Note / Race testers
  - promotions OV Coupon, OVBIG, QAONLY, QAFUT, OV Sale 10 (all paused)
- New data is named **`SW <section> …`** (e.g. `SW PROD Tee 1`) so it is easy to find. Small amounts.
- Nothing is permanently deleted unless the test is about delete, and then only `SW …` data.

**Outward actions:** no SMS / WhatsApp, no real courier dispatch. Export / Print / Download are allowed only in the tests that are about them; save the files into `latest/exports/` and check them.

**No duplicates:** before writing a bug, search the bug files above. A known bug gets a re-test row, not a new ID.

**Proof:** every bug is confirmed with a real click or tap. Money and stock figures are checked against the server (read-only GET). Screenshot every bug at both widths if it is a layout bug.

**Results:** `latest/bugs/section_<nn>_<name>.md`, with:
- new bugs (IDs `S<nn>-01 …`)
- a re-test table
- passed tests
- data created

## Device matrix (every file has a Mobile section that uses it)

| Code | Device | How |
|---|---|---|
| D1 | Desktop 1440 x 900 | default |
| D2 | Laptop 1366 x 768 | resize |
| D3 | Tablet 768 x 1024 (portrait) and 1024 x 768 (landscape) | tablet preset |
| M1 | Android phone 375 x 812 (Pixel 8, Chrome, touch) | mobile preset |
| M2 | Small phone 320 x 640 | custom size |
| M3 | Large phone 430 x 932 | custom size |

**Mobile checklist on every page (the "M-common" block)**
1. No page-level sideways scroll (`scrollWidth = innerWidth`).
2. Tables become cards or have a sticky first column, and the action buttons are reachable without losing the row's name.
3. Every button and input ≥ 32 px high and wide. No input squeezed (the POS customer card was 26 px wide, L1-05).
4. Dialogs and sheets:
   - fit the screen and scroll inside
   - the primary button is reachable (sticky footer)
   - **Android Back closes the sheet, not the page** (M1-08)
5. Dropdowns, result lists and date pickers are not hidden under other sections (the PO product finder was hidden under the memo, M1-01).
6. Tabs / chip strips: every option reachable by tap (Finance period tabs needed a hidden swipe, M1-09).
7. Numeric fields open the number keypad (`inputmode` / `type=number`).
8. The bottom nav does not cover content or the last button.
9. Long names, Bangla text and big numbers (৳1,23,45,678.90) do not overflow or clip.
10. Rotation (portrait → landscape) keeps state.
11. Pull-to-refresh / reload keeps filters (URL state).
12. Tap targets are not duplicated or overlapping (`elementFromPoint` hits the intended control).

**Desktop-vs-mobile diff rule:** for every feature in a file, do the main path once on D1 and once on M1. Any step that works on D1 but fails, is hidden, or behaves differently on M1 is a bug.

## Severity scale
- **High:** money, stock or audit data wrong; a main flow blocked; security or privacy.
- **Medium:** wrong or misleading result, with a workaround; mobile-only blockers of secondary flows.
- **Low:** cosmetic, wording, minor UX.
