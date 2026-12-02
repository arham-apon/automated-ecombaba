# 02 · Inventory: ultimate test plan

**Scope:**

| Area | Path |
|---|---|
| Stock list | `/admin/inventory` (Grouped / Sheet, chips All / Low / Out / Reserved, search or scan SKU / barcode, Export CSV, actions per row) |
| Inventory Flow | `/admin/inventory/flow`: Operations Inbox; alert filters Needs Attention / Out / Low / Branch Shortages / Over-reserved / Reserved; saved workspaces All Inventory / Rush Hour View / Branch Shortages; Move Stock, Receive Stock; density Standard / Focus / Relaxed |
| Receive Stock | `/admin/inventory/receive` |
| Adjust Stock | `/admin/inventory/adjust?product_id=…` (reasons: Physical count, Damaged, Lost, Expired, Data correction, Other) and **Batch Purge & Write-off** |
| Defective & Usage | `/admin/inventory/dispositions` (reasons Defective / Employee usage / Factory return; cost bearer Brand loss / Supplier refunded) |
| Store Transfers | `/admin/inventory/transfers` (Requested → Accepted → Out for delivery → Received) |
| Movements | stock movement history (product page and Inventory "Movements") |
| Reservations | Social orders reserve, ship commits, cancel releases |

Purchase Orders have their own plan (`latest/plan/mobile_plan_PO_finance_reporting.md`). Here only their stock effect is checked.

## Known bugs to re-test
| ID | Short |
|---|---|
| TJB-05 | Reservation lines show "+0" / "adjustment 0" |
| T3-12 | Over-write-off message confusing / projected physical |
| B1-03 | Adjust Stock "Change product" does nothing |
| BUG-003 | POS stock label stale after a sale |
| BUG-018 | Out-of-stock simple products vanish in POS / Social search |
| BUG-033 | Exchange replacement stock not checked (partly fixed) |
| P5-04 | Movement lines do not name the source (partly fixed) |
| B4-18 | Exchange replacement logged as type "sale" |
| B4-11 | Dashboard low stock 11 vs Inventory 10 vs Action Center |
| M1-02 | PO receipt overwrites product cost |
| frontend_issues §3 | Design issues |

**Counts on 22 Nov to reconcile:**

| Screen | Records | Low | Out | Reserved | Other |
|---|---|---|---|---|---|
| Inventory | 21 | 9 | 2 | 7 | — |
| Flow | Tracked 16 | 7 | 1 | 6 | Needs Attention 8; Available 358 units; Reserved 28 units |
| Dashboard | — | 11 | — | — | — |
| Action Center | — | — | — | — | Inventory alerts 10 |

## Test data
- Existing: QA100 (33), OV Flow Tee (26), RC Tshirt A / B, category 1 T version 3 (Physical 7, Reserved 5), QA Variant Tee variants, ZZ One Left Tee (1), Test Product-1 (control).
- New: `SW INV Tee` (single, cost ৳100, price ৳200) and `SW INV Var` (S / M). Receive stock as each test needs.

---

## A. Stock list (`/admin/inventory`)

| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| IN-A01 | P1 | For 5 products compare Available / Physical / Reserved with the product page, Flow, POS stock label, Social "Branch availability" and the inventory API | Identical; Available = Physical − Reserved | Any screen differs (BUG-003) |
| IN-A02 | P1 | Chips All 21 / Low 9 / Out 2 / Reserved 7: open each, check every row meets the rule (Low = 0 < Avail ≤ threshold) | Rows match the rule; counts match Flow / Dashboard / Action Center **or each screen says what it counts** | B4-11 mismatch |
| IN-A03 | P1 | Out-of-stock with reserved > physical (category 1 T version 4: Physical 4, Reserved 4, Available 0) | Shown as Out; Over-reserved flagged in Flow if reserved > physical | Negative available shown |
| IN-A04 | P1 | Grouped vs Sheet view; Toggle density; Choose columns; sort by Available / Physical / Reserved | Same numbers in both views; numeric sort | — |
| IN-A05 | P1 | Search: name, SKU, variant SKU, barcode (scan with a USB scanner = type + Enter), unknown code, `%` | Correct match; scan focuses the row | — |
| IN-A06 | P1 | Row actions ("Open inventory actions"): list every action; open each | Each opens the right form, pre-filled with the product and store | Wrong product pre-selected |
| IN-A07 | P1 | Export CSV with and without filters | Rows = screen; numbers match; leading-zero SKUs kept | — |
| IN-A08 | P2 | Archived product (ZZ Inactive Tee, 5 units): shown? counted in stock value? | Rule stated; consistent with Reports > Inventory stock value | — |
| IN-A09 | P1 | "Expand branch stock" on a row | Shows Main Branch numbers equal to the row | — |

## B. Inventory Flow

| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| IN-B01 | P1 | KPI tiles (Tracked 16, Available 358, Reserved 28, Low 7, Out 1) vs the list totals and Inventory page | Sums equal the rows; labels say whether variants or archived count | Tracked 16 vs 21 records unexplained |
| IN-B02 | P1 | Each alert filter (Needs Attention, Out, Low, Branch Shortages, Over-reserved, Reserved) and each saved workspace | List and count agree; empty states clear | — |
| IN-B03 | P1 | Location / Category / Status selects combined with search | Filters combine (AND); counts update | — |
| IN-B04 | P1 | **Move Stock** with one store (only Main Branch) | Clear "needs a second store" message | Silent dead end |
| IN-B05 | P1 | Receive from a Flow row → done → Flow updates without reload | Live update | Stale until reload |
| IN-B06 | P2 | "RECENT STOCK ACTIVITY" panel: values like "0 Adjustment" | No "+0 / 0" lines (TJB-05); each line names product and source | — |
| IN-B07 | P2 | Density Standard / Focus / Relaxed; Export CSV | Same data | — |

## C. Receive Stock

| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| IN-C01 | P1 | Receive 10 × `SW INV Tee`, unit cost 100, reference `SW-REF-1`, note | Physical +10; one movement "+10" with reference, note, user; Activity Log line; cost rule recorded (does it change product cost? compare M1-02) | Cost silently overwritten |
| IN-C02 | P1 | Quantity 0, −5, 2.5, `abc`, empty, 1e3, 999999999 | Refused with messages | Negative receipt = hidden write-off |
| IN-C03 | P1 | Double-click Receive; reload the result page | One movement | Duplicate batch |
| IN-C04 | P1 | Variant product: receive per variant | Stock on the right variant | On the parent |
| IN-C05 | P1 | Receive at a different cost (৳150) | Cost rule: weighted average (expected ≈ ৳125) or last price; shown before saving | M1-02 |
| IN-C06 | P2 | Receive into an inactive / archived product | Allowed with a warning or blocked clearly | Server error |
| IN-C07 | P2 | Finance: any payable / Money Out created? (B4-08) | Rule recorded; P&L COGS consistent | — |

## D. Adjust Stock and Batch Purge / Write-off

| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| IN-D01 | P1 | Open from a product; **Change product** | Product picker opens | B1-03 (nothing happens) |
| IN-D02 | P1 | Pre-filled "−1" default: submit without touching | A confirmation step; never a silent −1 | Accidental write-off |
| IN-D03 | P1 | −2 Damaged with note; +1 Physical count; check the Stock Balance Preview, product page, movements, Activity Log, Finance (any loss?), Reports > Inventory value | Preview = result; one movement each with reason and note; log entry | No log; preview wrong |
| IN-D04 | P1 | Write off more than available; more than physical; exactly available; units that are reserved | Over-physical refused with a clear message (T3-12); reserved units protected or warned | Negative stock; confusing message |
| IN-D05 | P1 | Quantity 0, 2.5, `abc`, 1e3, huge | Refused | — |
| IN-D06 | P1 | Reason "Other" with an empty note; note of spaces | Note required for Other | — |
| IN-D07 | P1 | Double-click Submit | One adjustment | Duplicate |
| IN-D08 | P1 | Batch Purge & Write-off: 3 products at once, mixed quantities, one invalid | Whole batch validated first; all or nothing (or clear per-row results) | Half applied silently |
| IN-D09 | P2 | Adjustment on a variant | Right variant | — |
| IN-D10 | P2 | Two tabs adjust the same product at the same time | Both applied correctly, or a conflict message; no lost update | — |

## E. Defective & Usage (dispositions)

| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| IN-E01 | P1 | Record Defective, cost bearer Brand loss, 1 × `SW INV Tee`, note | Stock −1; register row; movement with reason; Activity Log; Finance / Reports loss rule recorded | No stock change, or a double deduction |
| IN-E02 | P1 | Supplier refunded / pending claim | Claim status visible; later "claim settled" path (if any) | — |
| IN-E03 | P1 | Employee usage; Factory return | Correct reason in the register and the movement | — |
| IN-E04 | P1 | Quantity > available; 0; decimal; no product | Refused | — |
| IN-E05 | P2 | Register filters / totals; Export | Totals = sum | — |
| IN-E06 | P2 | Does a disposition show in Reports > Inventory / Profitability as a loss? | Rule stated | Silent |

## F. Store Transfers (needs a second store; the branch limit is 1/1, so ask the owner to raise it or use a test tenant)

| ID | Pri | Steps | Expected |
|---|---|---|---|
| IN-F01 | P1 | With one store: page says what is missing | Clear message (frontend §17) |
| IN-F02 | P1 | (2 stores) Request 4 units A→B; Accept; Out for delivery; Receive. Stock at each step: A physical, A reserved / held, B incoming, B physical | A −4 only once; B +4 on receive; "incoming_transit" shown |
| IN-F03 | P1 | Receive directly from Accepted (as the page says) | Atomic dispatch + receive; no double movement |
| IN-F04 | P1 | Transfer more than available; the same transfer accepted twice in two tabs; cancel / reject at each stage | Refused; one action wins; held stock released on cancel |
| IN-F05 | P1 | Transfer one variant of a multi-variant product | Only that variant moves |
| IN-F06 | P2 | Sell the transferred units in B (POS with outlet B) before receive | Blocked until received |
| IN-F07 | P2 | Activity Log and movements name the transfer number at both ends | Yes |

## G. Movements and reservations (stock integrity)

| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| IN-G01 | P1 | For `SW INV Tee`, sum every movement = Physical on the product page | Equal | Gap |
| IN-G02 | P1 | Social order 2 units → reserved +2 (movement "reserved 2", not "+0") → ship → physical −2, reserved −2 → deliver (no change) | One deduction | TJB-05; double deduction on deliver |
| IN-G03 | P1 | Cancel a confirmed order → reservation released once | Available back | — |
| IN-G04 | P1 | Return with restock → +1 "return" with RR number; exchange → +1 return, −1 replacement **labelled exchange** (B4-18) | Clear labels | — |
| IN-G05 | P1 | POS sale → −1 "sale" with order number | — | — |
| IN-G06 | P1 | Last unit: two tabs sell the last unit (POS + Social) at the same time | One succeeds; no negative stock | — |
| IN-G07 | P1 | Refused delivery → restock once | — | — |
| IN-G08 | P2 | Over-reserved state (reserved > physical) after a write-off of reserved units | Flagged in Flow "Over-reserved"; shipping blocked or warned | — |
| IN-G09 | P2 | Low-stock threshold (5): per product? editable? | Edit and alerts follow | — |

## H. Cross-module reconciliation (end of run)
Fill one table for 5 products: Inventory, Flow, product page, POS label, Social availability, Reports > Inventory (units and value), Dashboard low / out, Action Center alerts, sum of movements.

Also check:
- Stock value = Σ(available × cost), and the rule for archived and no-cost products.
- Every movement from this run appears once in the Activity Log.

## I. Permissions and security
- A staff account can adjust or write off? A manager approval is needed for write-offs above N? Record the actual rule.
- The API exposes no other tenant's stock (only with a second tenant provided by the owner).

## M. Mobile (run M-common, plus)

| ID | Pri | Steps | Expected | Bug if (desktop OK, mobile fails) |
|---|---|---|---|---|
| IN-M01 | P1 | Inventory list on 375 px: cards or table? Available / Reserved / actions visible together | Readable; actions reachable without losing the product name | 6-column table cut off |
| IN-M02 | P1 | Flow on a phone: Operations Inbox, KPI row, filter chips, table headers (frontend: cut on the right) | All reachable | Cut off; 5 filters before any row |
| IN-M03 | P1 | Receive / Adjust / Disposition forms on a phone: product finder results **not hidden under other sections** (M1-01 pattern), numeric keypad, sticky submit, Stock Balance Preview visible | Usable | Result list covered; submit off-screen |
| IN-M04 | P1 | Scan with the phone camera (if a camera scan button exists) or a Bluetooth scanner in the search field | Finds the product | No camera option |
| IN-M05 | P1 | Android Back while a form is open | Closes the form / asks first | Leaves the page, losing input |
| IN-M06 | P2 | Batch Purge table on a phone | Rows stack; totals visible | — |
| IN-M07 | P2 | Transfers on a phone (with 2 stores) | Each step button reachable | — |

## Exit criteria
For every tested product, sum of movements = physical = the number on every screen. No negative stock. Every change is logged with its source. The counts on the stock screens agree or are labelled.
