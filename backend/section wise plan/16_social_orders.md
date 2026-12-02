# 16 · New Social Order: ultimate test plan

**Written:** 2 Dec 2026. Sources:
- `TEST-PLAN-3` Part B (SO-01 … SO-33);
- `found bugs.md` (BUG-004, 005, 008), `found bugs - plan 3` (BUG-014 … 019, 027, 028);
- `TJB-02`, `TJB-03`, `TJB-12`, `B2-14`, `B2-22`, `P5-01`, SM-09-14.

**Scope:** `/admin/social-commerce`:

| Part | Contents |
|---|---|
| Product search | "Search products by SKU or Name" + Browse; results table: Product, Variant, Stock, Price, Add |
| Branch availability | Branch-wise stock for the selected product |
| Order summary | Cart, Transport cost, Promo code + Apply, Special discount, Total |
| Payment | পূর্ণ COD (full cash on delivery) / পূর্ণ অগ্রিম (full advance) / আংশিক অগ্রিম (part advance) |
| Order details | Outlet / fulfilment store, Order source, Order note |
| Delivery details | Phone *, Name *, District *, Street address *, Thana, Email, Social ID |
| Other | AI Order Assistant (locked), **Confirm & Save Order · ৳N** |

**Server:**
- `GET /api/v1/admin/products?…&channel=social`
- `GET /api/v1/admin/public-promotions`
- `GET /api/v1/admin/external-accounts` (**500** on 2 Dec)

## Safety
- **Saving an order is a real-sale test** (`RUN_SALE_TESTS=true`). It uses the `SW SOC … <RUN>` product, the customer `SW SOC Customer <RUN>` and phones `017000003xx`.
- **Clean-up:** every SW Social order is **cancelled** (they are Confirmed, never shipped). The stock is then written back to 0 and the product archived.
- **Never sent:** no SMS confirmation, no courier.

## Known bugs to re-test
| ID | Short |
|---|---|
| BUG-004 | "Order created" screen shows "SC-ONLINE" instead of the order number |
| BUG-005 | bKash advance saved with the method "cod" |
| BUG-008 | Duplicate "Phone number *" label |
| BUG-014 | Invalid phone numbers accepted |
| BUG-015 | Empty street address accepted |
| BUG-016 | "Shipping charge must be greater than zero" only at the last step |
| BUG-019 / TJB-02 | Repeat clicks on Confirm & Save create duplicate orders |
| BUG-027 | Odd results in product search |
| BUG-028 | Stock numbers in Bangla digits while the interface is English |
| TJB-03 | An abandoned cart returns and is saved into the next customer's order |
| TJB-12 | The date at the top does not change at midnight |
| B2-14 | "Rocket" advance offered but refused |
| B2-22 | "Clear cart" does nothing |
| P5-01 | Active Public Sale not applied |

---

## A. Form and search (read-only)
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| SO-A01 | P1 | Open: empty cart; Confirm disabled at ৳0; outlet list = active stores only | — | Deactivated store offered |
| SO-A02 | P1 | Search name, SKU, `zzzz`, `%`: results table with stock in English digits | Correct | BUG-027, BUG-028 |
| SO-A03 | P1 | Add the product: Branch availability shows per-branch stock = Inventory | Exact | — |
| SO-A04 | P1 | District list vs Create Order and New Customer (64 districts) | One district model | Only 6 here |
| SO-A05 | P1 | Labels: one "Phone number *" | — | BUG-008 |
| SO-A06 | P1 | Required fields one at a time with a product in the cart: phone, name, district, street address | Refused **before** saving, next to the field | BUG-015 |
| SO-A07 | P1 | Phone `0171234`, `12345678901`, `abcdefghijk`, `+8801700000301` | Invalid refused; `+880` accepted as the same number | BUG-014 |
| SO-A08 | P1 | Transport cost `-10`, `abc`, `0` (shown error timing) | Refused early | BUG-016 |
| SO-A09 | P1 | Special discount bigger than the cart; negative | Refused | Negative total |
| SO-A10 | P1 | Coupon box: wrong code → clear message; empty → nothing | — | Generic error |
| SO-A11 | P1 | Payment modes: switching keeps the total; part advance asks for an amount and method; no "Rocket" unless it works | — | B2-14 |
| SO-A12 | P2 | Clear the cart (if a control exists) and leave the page; come back: cart not carried into the next order | — | TJB-03, B2-22 |
| SO-A13 | P2 | Existing customer phone typed: "Use Customer" offered with their name and address | — | — |

## B. Save (real-sale)
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| SO-B01 | P1 | Full COD: SW SOC ×2, delivery 80 | Order created once; "Order created" shows the real ORD-S-… number; status Confirmed; stock reserved 2 | BUG-004 |
| SO-B02 | P1 | Part advance bKash 200 | Payment saved as bKash ৳200; due = total − 200 | BUG-005 |
| SO-B03 | P1 | Double-click Confirm & Save | One order | TJB-02 / BUG-019 |
| SO-B04 | P1 | The order on the Orders page: items, delivery, note, source, store | All shown | BUG-023 |
| SO-B05 | P1 | Customer record created / matched by phone | One customer | Duplicate |
| SO-B06 | P1 | Last unit race in two tabs | One order | Over-reservation |

## M. Mobile (run M-common, plus)
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| SO-M01 | P1 | Form on a phone: search results not hidden; delivery fields usable; Confirm reachable | — | M1-01 pattern |
| SO-M02 | P1 | Phone field opens the number keypad; payment-mode buttons ≥ 32 px | — | — |
| SO-M03 | P2 | Back with a filled form asks before losing it | — | M1-08 |

## Exit criteria
Invalid orders are refused before saving. Saved orders show the right number, payment method, reservation and customer. No duplicates on repeat clicks.
