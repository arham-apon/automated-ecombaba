# 11 · Orders: ultimate test plan

**Written:** 2 Dec 2026. Based on `TEST-PLAN-1` Part A, `TEST-PLAN-3` and `TEST-PLAN-4` follow-ups, the bug files (`1_new_bug_Test_plan_1`, `TJB_tests_bugs_found*`, `found bugs*`, `latest/bugs/1.md`, `2.md`, `4_ultimete_1.md`, `locked_1.md`, `mobile_1.md`), `smoke_test_pc.md` (SM-09) and a fresh look at the screens.

**Scope:** `/admin/orders`:
- status tabs All / Needs attention / Today / Pending / Confirmed / Shipped / Delivered / Returned / Cancelled
- "Ready to fulfil", "Same phone", search, Filter, Columns, Rows 10 / 20 / 50 / 100, pager
- row actions: View, Copy, Print, More actions (View details / Print invoice / Copy / Mark shipped)
- bulk bar, **Create Order** dialog
- order window: summary, items, payment summary, timeline, **Edit Order, Collect Payment, Cancel Order, Mark shipped, Mark delivered, Return or Exchange, Print Invoice**, courier selector

**Server:**
- `GET /api/v1/admin/orders?page=&per_page=`
- `GET /api/v1/admin/orders/summary` (tab counts)
- `GET /api/v1/admin/external-accounts` (**500** on 2 Dec)

## Safety
- **Real orders:**
  - Every test that creates, edits, pays, ships or cancels an order is a **real-sale test**.
  - These run only when "Include real-sale tests" is ticked (`RUN_SALE_TESTS=true`).
  - They use the `SW ORD … <RUN>` product, the customer `SW ORD Customer <RUN>` and phones `017000001xx`.
- **Clean-up:**
  - Orders that are not delivered are **cancelled** (reason "SW clean-up").
  - Delivered ones are **fully returned** (Cash, reason "SW clean-up").
  - The SW product's stock is then written back to 0 and the product archived.
- **Never:** no courier send (couriers are not connected), no SMS, no printing.
- **Baseline orders** are only read. The future-dated `ORD-P-1795284727313730` and the returned `ORD-P-1792924984836852` are used as read-only reference rows.

## Known bugs to re-test (original IDs; do not report again)
| ID | Short |
|---|---|
| P1-01 | After a payment, lowering the quantity or cancelling keeps all the money as "paid" |
| P1-02 | A cancelled order accepts a payment and then shows a due again |
| P1-03 | Edit Order lets the phone be changed to anything, even another customer's number |
| P1-06 | Orders search: wildcards list everything; `+880` numbers only partly found |
| P1-07 | Refused Delivery marks "returned" with no Returns Ledger entry |
| P1-09 | Decimal payment shown rounded; the shown due cannot be paid |
| P1-10 | Columns choice forgotten on reload |
| TJB-07 | A cancelled order shows three different payment states |
| TJB-08 | Order window shows old customer figures until reload |
| BUG-002 | POS orders get the time 12:00 AM |
| BUG-023 | Order note / POS address not shown on the order page |
| B2-13 | "Mark shipped" greyed out with no reason |
| B4-06 | Cancelling a paid order keeps the money as income, with no refund or liability |
| B4-13 | After a partial return the order says "partially paid" with Due ৳0 |
| L1-01 | A Social order cannot be shipped on a phone |
| SM-09-05 | Orders from "+ Create Order" get no store and cannot be assigned one |

---

## A. List, tabs, search
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| OR-A01 | P1 | Read every tab count; compare with `orders/summary` and with the API list filtered by status | All equals the sum of the status tabs; each tab = server count | Tab ≠ list (re-check OR-01) |
| OR-A02 | P1 | Open each status tab; every row shows only that status | Exact | Other statuses leak in |
| OR-A03 | P1 | Search: full order number, the numeric part, phone `01…`, phone `+880…`, customer name, `zzzz`, `%`, `_`, `<b>` | Correct matches; wildcards literal; hostile text shown as text | P1-06 |
| OR-A04 | P1 | "Today" tab vs orders whose order date is today in Asia/Dhaka (the future-dated 25 Dec order must not count) | Same rule as the Dashboard | Counted by created_at; future order counted |
| OR-A05 | P1 | "Needs attention" tab: open 3 rows; the reason is shown and true | Each row has a visible reason | Unexplained rows |
| OR-A06 | P2 | Rows 10 / 20 / 50 / 100; Next / Previous; total "1–20 of N" = server total | Exact; no duplicates or gaps across pages | — |
| OR-A07 | P2 | Columns: hide two columns, reload | Choice kept | P1-10 |
| OR-A08 | P2 | "Same phone (this page)" chip: opens orders sharing a phone | Correct grouping | — |
| OR-A09 | P1 | Order list API leaks no staff records, tokens or secrets | Only needed fields | B4-07 family |

## B. Order window (read)
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| OR-B01 | P1 | Open 5 orders (POS, Social, returned, cancelled, future-dated): Total, Paid, Due, items, delivery vs the API | Paid + Due = Total; items sum = subtotal; delivery shown | Numbers disagree |
| OR-B02 | P1 | Time shown for POS orders | Real time of sale, Asia/Dhaka | 12:00 AM (BUG-002) |
| OR-B03 | P1 | A cancelled order: payment state shown in the list, the window and the customer page | One state everywhere | TJB-07 |
| OR-B04 | P1 | Actions offered per status: Confirmed (Edit, Collect, Cancel, Ship), Delivered (Return or Exchange, Print), Cancelled (none that change money) | Matches the status | Payment allowed on a cancelled order (P1-02) |
| OR-B05 | P2 | Window URL `?order=<id>`: reload keeps it open; an unknown id shows a friendly message | — | Crash / "Validation Error" (TJB-11) |
| OR-B06 | P2 | Escape and the Close button close the window; Back closes it on a phone | — | B1-08 / M1-08 |

## C. Create Order (real-sale)
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| OR-C01 | P1 | Create: SW customer, valid phone, address, district, SW product ×2, COD, delivery ৳80 | Order created once; Confirmed; total = 2 × price + 80; customer created or matched; stock reserved | Wrong total; no reservation |
| OR-C02 | P1 | Required fields one at a time: no phone, phone `0171234`, `abcdefghijk`, no address, no product | Each refused with a message next to the field | Saved with invalid data |
| OR-C03 | P1 | Delivery fee: `0`, `-10`, `80.5`, `abc` | Negative / text refused; decimals kept or the rule stated | Rounded silently (BUG-022) |
| OR-C04 | P1 | Double-click Create Order | One order | Duplicates (BUG-019 family) |
| OR-C05 | P1 | The created order gets a store | "Main Branch" assigned | No store (SM-09-05) |
| OR-C06 | P2 | District list in Create Order vs New Social Order vs New Customer | Same district model everywhere | 64 districts here, 6 on Social |

## D. Lifecycle (real-sale)
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| OR-D01 | P1 | Edit Order: quantity 2 → 3, add a second SW line, change address | Totals recalculated; stock reservation follows; Activity Log has before / after | Total stale |
| OR-D02 | P1 | Edit Order: phone to `123`, then to another customer's number | Refused / warned | P1-03 |
| OR-D03 | P1 | Collect Payment: ৳100 of the due (Cash), then a decimal ৳10.55 | Paid +100; Due −100; decimals kept; ledger entry | P1-09 rounding |
| OR-D04 | P1 | Mark shipped (with a store) → stock: reserved → physical −qty | One deduction | Greyed out with no reason (B2-13) |
| OR-D05 | P1 | Mark delivered → due shown as COD to collect | — | — |
| OR-D06 | P1 | Cancel a confirmed order with a payment taken | Reservation released once; the paid money shown as refund due / liability | Money kept as income (B4-06); P1-01 |
| OR-D07 | P1 | Payment on the cancelled order | Refused | P1-02 |
| OR-D08 | P1 | Illegal moves: deliver before ship, ship a cancelled order, cancel a delivered order | Refused with a clear message | Allowed |
| OR-D09 | P1 | Two tabs: tab A cancels while tab B collects a payment | One wins; no payment on a cancelled order | Both applied |

## E. Bulk and export
| ID | Pri | Steps | Expected |
|---|---|---|---|
| OR-E01 | P1 | Select 2 rows: bulk bar actions listed; courier assign offers only connected couriers (none connected) | No "send" to an unconnected courier |
| OR-E02 | P1 | Export (if offered) with a status filter: rows = screen, leading-zero phones kept, BOM, formula escaping | — |
| OR-E03 | P2 | Print Selected Invoices: opens a printable view (not printed) | — |

## M. Mobile (run M-common, plus)
| ID | Pri | Steps | Expected | Bug if (desktop OK, mobile fails) |
|---|---|---|---|---|
| OR-M01 | P1 | Orders list on 375 px: number, customer, total, due and status readable; actions reachable | Cards or a sticky first column | Table cut off |
| OR-M02 | P1 | Status tabs on a phone: all 9 reachable | Scroll hint or wrap | Hidden tabs (M1-09) |
| OR-M03 | P1 | Order window on a phone: action buttons reachable above the bottom nav; Mark shipped works | — | L1-01 |
| OR-M04 | P1 | Create Order dialog on a phone: district select, product search results not hidden, Create button reachable | — | M1-01 pattern |
| OR-M05 | P2 | Android Back closes the order window | — | M1-08 |

## Exit criteria
Tab counts equal the server. Paid + Due = Total on every order. No payment on a cancelled order. Every lifecycle step changes stock exactly once and is logged.
