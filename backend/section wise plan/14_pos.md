# 14 · Classic POS: ultimate test plan

**Written:** 2 Dec 2026. Sources:
- `TEST-PLAN-2` Part A (PO-01 … PO-28) and `TEST-PLAN-3` Part A (PS-01 … PS-37);
- `found bugs.md` (BUG-001 … 008) and `found bugs - plan 3` (BUG-009 … 030);
- `B4-05`, `B4-22`, `L1-05`, `T3-05`, SM-10.

**Scope:** `/admin/pos`:

| Part | Contents |
|---|---|
| Top bar | Search ("name, SKU, or category"), Outlet, Date, QZ, Held, Exit |
| Product tiles | "Add <name>", price, stock |
| Barcode box | "Scan or Enter Barcode" + Add |
| Customer Details | Name / Mobile / Address, Order Note, **Register Customer** (opens "Add Customer") |
| Cart | Qty − / +, Remove, Hold Sale, Clear Cart |
| Amount Details | Order Discount, Transport Cost, Cash / Card / bKash / Nagad, Total Paid, Due |
| Finish | **Complete Sale** → "Sale complete" window |

**Server:**
- `GET /api/v1/admin/pos/bootstrap?shop_id=`
- `GET /api/v1/admin/products?…&channel=pos`
- `GET /api/v1/admin/pos/ping`

## Safety
- **Selling is a real-sale test** (`RUN_SALE_TESTS=true`). It only sells the **`SW POS … <RUN>`** product (stock 20), with small amounts and Cash / bKash records.
- **Clean-up:** every SW POS order is **fully returned** (Cash, reason "SW clean-up"); the stock is then written back to 0 and the product archived.
- **Read-only checks** (search, tiles, guards, validation) run always and never press Complete Sale.
- **Auto-print** is switched off before any sale. Nothing is printed, and no SMS / WhatsApp receipt is sent.

## Known bugs to re-test
| ID | Short |
|---|---|
| BUG-001 | Payment boxes ignored; every sale stored as one full Cash payment |
| BUG-002 | POS orders get the time 12:00 AM |
| BUG-003 | Search keeps showing old stock after a sale |
| BUG-006 | "Receipt sent to printer" even when Auto-print is off |
| BUG-010 | SKU on the tile cannot be searched |
| BUG-011 | Cart above stock; old error stays |
| BUG-012 | Sale dated in the future accepted |
| BUG-013 | Invalid phone accepted and a customer created |
| BUG-017 | Unknown barcode stays in the box; later scans appended |
| BUG-018 | Out-of-stock simple products vanish; barcode "not found" |
| BUG-020 | Price change during an open sale charged but not shown |
| BUG-022 | Decimal discounts rounded to whole taka |
| BUG-024 | ৳0 product sells with no warning |
| BUG-025 | Overpaying shows no change |
| BUG-026 | "Register Customer" help text contradicts the window |
| BUG-030 | Discount bigger than the cart accepted |
| B4-05 | No plan lock shown until the whole sale is built |
| B4-22 | Aborted `pos/ping` requests |
| L1-05 | Customer section unusable on a phone |
| T3-05 | Variant products shown at ৳0 |

---

## A. First look and search (read-only)
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| PS-A01 | P1 | Open POS: outlet = Main Branch; outlet list has only **active** stores; date = today (Dhaka); "N available" = tiles | Correct | Deactivated store offered |
| PS-A02 | P1 | Tile price and stock for 5 products vs the products API (variant products show a price range, never ৳0) | Exact | T3-05 |
| PS-A03 | P1 | Search by name, part, SKU on the tile (`SW-SMK-S1`), category, `zzzz`, `%` | Correct; empty state for zzzz | BUG-010 |
| PS-A04 | P1 | Out-of-stock and archived products: shown as unavailable (not vanished, not sellable) | Rule stated | BUG-018 |
| PS-A05 | P1 | Barcode box: unknown code → "not found" and the box clears; then a real code adds the item | — | BUG-017 |
| PS-A06 | P2 | `pos/ping` over 60 s: one per interval, none aborted | — | B4-22 |

## B. Cart and guards (read-only, never completed)
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| PS-B01 | P1 | Add, + / −, remove: one line per product; totals update | — | Duplicate lines |
| PS-B02 | P1 | Quantity above stock: + stops at stock with a message that clears | — | BUG-011 |
| PS-B03 | P1 | Order discount `50`, `33.33`, `-10`, more than the cart | Negative refused; decimals kept; above-cart refused | BUG-022, BUG-030 |
| PS-B04 | P1 | Transport cost `80`, `-5`, `abc` | Negative / text refused | — |
| PS-B05 | P1 | Date: tomorrow; 2099; yesterday | Future refused | BUG-012 |
| PS-B06 | P1 | Complete Sale with an empty cart | Refused | — |
| PS-B07 | P1 | Register Customer: help text vs dialog ("required" vs "optional") | Consistent | BUG-026 |
| PS-B08 | P1 | Customer mobile `0171234`, `abcdefghijk` | Refused before the sale | BUG-013 |
| PS-B09 | P1 | Hold Sale → Held list shows it → resume → same lines; Clear Cart empties | — | — |
| PS-B10 | P2 | ৳0 product added | Warning | BUG-024 |

## C. Sales (real-sale)
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| PS-C01 | P1 | SW POS ×1, Cash exact | "Sale complete"; order ORD-P-…; paid = total; stock −1; time = now | BUG-002 |
| PS-C02 | P1 | Cash tendered more than the total | Change shown; paid recorded = total | BUG-025 |
| PS-C03 | P1 | Split: Cash 300 + bKash 400 on ৳700 | Two payments by method on the order and in Finance | BUG-001 |
| PS-C04 | P1 | Part payment with a customer: Cash 200 on ৳350 | Due ৳150 on the order and the customer | BUG-001 |
| PS-C05 | P1 | Order discount 50 + transport 30 | Total = subtotal − 50 + 30 everywhere | — |
| PS-C06 | P1 | Double-click Complete Sale | One order, one deduction | BUG-019 family |
| PS-C07 | P1 | After a sale, search the product again: stock shows the new number | — | BUG-003 |
| PS-C08 | P1 | Order page shows the note and customer address | — | BUG-023 |
| PS-C09 | P1 | Two tabs sell the last SW unit | One succeeds | Negative stock |

## M. Mobile (run M-common, plus)
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| PS-M01 | P1 | POS on 375 px: tiles, cart and Complete Sale reachable | — | — |
| PS-M02 | P1 | Customer section usable on a phone | Fields ≥ 32 px wide | L1-05 |
| PS-M03 | P1 | Payment boxes open the number keypad | — | — |
| PS-M04 | P2 | Tablet landscape: two-column layout, nothing cut | — | — |

## Exit criteria
Displayed = charged = recorded for every sale. Every payment is kept by method. No oversell, no future dates, no negative totals.
