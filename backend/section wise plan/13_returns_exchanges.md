# 13 · Returns & Exchanges: ultimate test plan

**Written:** 2 Dec 2026. Sources:
- `TEST-PLAN-1` Part C (RE-01 … RE-16) and `TEST-PLAN-4` (RX-01 … RX-42);
- `found bugs - plan 4` (BUG-031 … 042), `TJB-14`, `B2-16`, `B2-20`, `B4-02`, `B4-13`, `B4-18`, `B4-19`, `M1-15`;
- SM-10-07 / SM-12.

**Scope:** `/admin/returns` ("Returns Ledger"):
- search, chips All / Returns / Exchanges, date filter, density, Export
- row Actions: View details, View order
- **New return** (pick an order → returnable lines with − / +, Reason, Refund Payout Method Cash / bKash / Nagad / Bank → Complete Return)
- **New exchange** (items returned, Return Credit, replacement products, Refund to Customer / Collect, payout, Exchange Reason → Complete Exchange)
- the "Return or Exchange" button in the order window

**Server:** `GET /api/v1/admin/return-requests?page=&per_page=`.

## Safety
- **Return tests are real-sale tests** (`RUN_SALE_TESTS=true`). They first make their own POS sale of the `SW RET … <RUN>` product (cash), then return or exchange it.
- **Returns and exchanges can't be undone.** They stay in the ledger with reason "SW automated test", and the clean-up log lists them.
- **Remaining units:** any unit still not returned is returned in clean-up. The SW product's stock is then written back to 0 and the product archived.
- **Payouts:** only Cash and bKash, as records inside eComBaba; no money leaves any account.

## Known bugs to re-test
| ID | Short |
|---|---|
| BUG-031 / TJB-14 | Refund for money never paid; refund larger than paid |
| BUG-032 | A return changes nothing on the order / customer / Dashboard, but Reports subtract it |
| BUG-033 | Exchange does not check / deduct replacement stock correctly |
| BUG-034 | Cheaper exchange loses the price difference |
| BUG-035 | Exchange does not change the order's item lines |
| BUG-036 | Reports > Returns "Refund value" disagrees; return rate > 100% |
| BUG-037 / B2-16 | Ledger "Returns" / "Exchanges" chips empty / count only the page |
| BUG-038 | A Reason of spaces is accepted |
| BUG-039 | After a partial return the order says "returned" and loses its Return button |
| BUG-040 | Misleading messages after rapid clicks |
| BUG-042 | Activity Log records returns without detail |
| B2-20 / B4-02 | No Nagad payout / payout method not saved (always Cash drawer) |
| B4-13 | After a partial return: "partially paid" with Due ৳0 |
| B4-18 | Exchange stock lines mislabelled as "sale" |
| B4-19 | A partial return silently refunds part of the delivery charge |
| M1-15 | No refund amount shown before saving; Qty starts at 0 |

---

## A. Ledger (read)
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| RE-A01 | P1 | Subtitle "N returns and exchanges" = All chip = server total; Returns + Exchanges = All | Exact; chips count all pages | B2-16 |
| RE-A02 | P1 | Each chip lists only its type | — | BUG-037 |
| RE-A03 | P1 | Search: request number, order number, phone, customer name, `%` | Correct; `%` literal | — |
| RE-A04 | P1 | Refund / Diff column per row = the API refund amount; exchange top-ups shown as +৳ | Exact | — |
| RE-A05 | P1 | View details: items, reason, payout method, amount, who / when | Complete | Missing payout (B4-02) |
| RE-A06 | P2 | Date filter: Today / 7 / 30 / custom; Export rows = screen | — | — |

## B. Return form (no save)
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| RE-B01 | P1 | New return → order picker lists only returnable orders (not cancelled; not fully returned; future-dated?) | Rule stated and followed | Fully returned orders offered |
| RE-B02 | P1 | Pick an order: each line shows price and "N returnable"; quantity limits (− at 0, + at max) | Max = sold − already returned | Over-return possible |
| RE-B03 | P1 | Refund amount shown **before** Complete Return | Visible, = price share after discounts | M1-15 |
| RE-B04 | P1 | Reason required; Reason of spaces; no line selected | Refused with messages | BUG-038 |
| RE-B05 | P1 | Payout methods offered: Cash, bKash, Nagad, Bank | All four | B2-20 |
| RE-B06 | P2 | Close / Back / Escape with typed data: nothing saved | — | Ghost request |

## C. Returns (real-sale)
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| RE-C01 | P1 | POS sale SW RET ×3 (cash, paid) → return 1 (Cash, reason) | Refund = 1 unit price; stock +1; ledger row; order shows partial return; Return button still there | BUG-039; B4-13 |
| RE-C02 | P1 | Return 1 more, then try to return 2 (only 1 left) | Second over-return refused | Over-return |
| RE-C03 | P1 | Order with order discount ৳50 on ৳700: return 1 of 2 | Refund ৳325 (discount shared) | Full list price refunded (RE-11) |
| RE-C04 | P1 | Order with delivery ৳80: partial return | Delivery not refunded (or the rule shown before saving) | B4-19 |
| RE-C05 | P1 | Unpaid / part-paid order: return | Refund ≤ paid; the rest cancels due | BUG-031 / TJB-14 |
| RE-C06 | P1 | Payout bKash: saved method = bKash in the ledger and in Finance | Method kept | B4-02 |
| RE-C07 | P1 | Double-click Complete Return | One request | BUG-040 |
| RE-C08 | P1 | Two tabs return the last unit of the same order | One succeeds | Both |
| RE-C09 | P1 | After a return: customer Refunded / Returns, Dashboard, Reports > Returns, Activity Log (with amount and items) | All updated once | BUG-032, BUG-042 |

## D. Exchanges (real-sale)
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| RE-D01 | P1 | Exchange 1 × SW RET for the same-priced SW RET B | Credit = replacement; difference ৳0; returned +1, replacement −1 | BUG-033 |
| RE-D02 | P1 | Exchange for a cheaper item | Difference refunded and shown | BUG-034 |
| RE-D03 | P1 | Exchange for a dearer item | Difference collected and shown (+৳) | — |
| RE-D04 | P1 | Replacement with 0 stock; replacement quantity above stock | Refused clearly | BUG-033 |
| RE-D05 | P1 | Variant replacement (pick a size / colour) | Variant chooser offered | "Insufficient stock (only 0 available)" (SM-12-05) |
| RE-D06 | P1 | Order lines after an exchange; stock movements labelled "exchange" | Lines updated; label exchange | BUG-035, B4-18 |

## M. Mobile (run M-common, plus)
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| RE-M01 | P1 | Ledger on a phone: request, order, type, amount readable | Cards | Cut off |
| RE-M02 | P1 | Return form on a phone: quantity buttons ≥ 32 px; refund visible; Complete reachable | — | M1-15 |
| RE-M03 | P1 | Exchange form on a phone: replacement search results not hidden | — | M1-01 pattern |
| RE-M04 | P2 | Back closes the form without saving | — | M1-08 |

## Exit criteria
A refund never exceeds what was paid for the units returned. Stock moves exactly once per unit. Every return and exchange is visible with the same amount on the order, the customer, the ledger, Finance and Reports.
