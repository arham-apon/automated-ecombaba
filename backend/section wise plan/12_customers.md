# 12 · Customers: ultimate test plan

**Written:** 2 Dec 2026, from `TEST-PLAN-1` Part B (CU-01 … CU-11), the bug files and SM-13.

**Scope:** `/admin/customers`:
- search "phone, name or email"
- chips All / POS / Website / Social, "Has due", density, Export
- row Actions: New order, Call, WhatsApp, View details
- **New Customer** dialog
- customer window with tabs Overview / Orders / Intelligence / Contact, "Create Order for Customer"

**Server:** `GET /api/v1/admin/customers?page=&per_page=`.

## Safety
- **Creates:** the New Customer tests create **`SW CUS … <RUN>`** customers with phones `0170000020x`.
- **No delete exists:** customers are permanent. They stay as clearly-named test records, and the clean-up log lists them.
- **No messages sent:** Call and WhatsApp are inspected for their link target only (`tel:` / `wa.me`) and never opened.

## Known bugs to re-test
| ID | Short |
|---|---|
| P1-04 | Create > New Customer does nothing |
| P1-05 | Any text with a digit is treated as a phone search |
| B4-16 | `%` lists everyone; digit search still matches phones |
| B4-17 | Order count leaves out returned orders, but the money does not |
| P5-08 | Customer page shows "Cash on delivery" for a customer who paid by bKash |
| P5-09 | Global search for a SKU lists customers whose phone contains the digits |
| BUG-013 | POS accepts an invalid phone and creates a customer for it |
| BUG-029 | Invalid email gives only "Validation Error" |
| L1-14 | Typed customer name replaced (to confirm) |

---

## A. List, chips, search
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| CU-A01 | P1 | Subtitle "N customers" = All chip = server total; POS + Website + Social = All (or the rule is stated) | Consistent | Chips don't add up |
| CU-A02 | P1 | "Has due" chip: every row has Due > 0; count = customers with due on the server | Exact | — |
| CU-A03 | P1 | Search: full phone, last 4 digits, `+880…` form, name part, email, `%`, `SKU-180`, `<b>` | Correct; wildcards literal; a SKU does not match phones | P1-05, B4-16 |
| CU-A04 | P1 | Columns per row vs the server: Orders, Total spent, Due, Last order | Exact | B4-17 |
| CU-A05 | P2 | Density toggle; rows / pager | — | — |
| CU-A06 | P1 | Export: rows = screen; leading-zero phones `017…` kept; Bangla names readable; formula escaping | — | Phones lose the leading 0 |

## B. Customer window
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| CU-B01 | P1 | Open 3 customers (POS, Social, one with a return): Total spent, Due, Orders, Refunded, Returns, Last payment method vs the API and their orders | Exact | P5-08 |
| CU-B02 | P1 | Orders tab lists exactly the customer's orders (count = Orders) | — | — |
| CU-B03 | P1 | Contact tab: phone and WhatsApp links use the right number (inspect only) | `tel:` / `wa.me` with the same digits | Wrong number |
| CU-B04 | P2 | Intelligence tab: honest empty state when no storefront | No fake numbers | — |
| CU-B05 | P1 | "Create Order for Customer" opens Create Order with the customer pre-filled (do not save) | Pre-filled | Empty form |

## C. New Customer
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| CU-C01 | P1 | Create `SW CUS One <RUN>`, phone `0170000020x`, district, email | Saved once; listed; searchable | P1-04 (nothing happens) |
| CU-C02 | P1 | Required: no name, no phone | Refused next to the field | Saved |
| CU-C03 | P1 | Phone: `0171234`, `12345678901`, `abcdefghijk`, `+8801700000201` (same as an existing customer) | Invalid refused; `+880` form matched as the same customer | Duplicate customer |
| CU-C04 | P1 | Duplicate phone of an existing customer | Refused or "already exists" with a link | Two customers with one phone |
| CU-C05 | P2 | Email `abc`, `a@b`; name with Bangla, quotes, `<b>`, 200 characters | Clear messages; text escaped | BUG-029 |
| CU-C06 | P2 | Double-click Save | One customer | — |

## D. Consistency with other modules
| ID | Pri | Steps | Expected |
|---|---|---|---|
| CU-D01 | P1 | Total customer due here = Dashboard "Customer due" = Reports > Customers dues | Same number |
| CU-D02 | P1 | Customer Intelligence customer count = this list (or labelled) | — |
| CU-D03 | P2 | Global search by phone finds the customer; by a SKU it does not (P5-09) | — |

## M. Mobile (run M-common, plus)
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| CU-M01 | P1 | List on 375 px: name, phone, due readable; Actions reachable | Cards | Table cut off |
| CU-M02 | P1 | Customer window on a phone: tabs reachable; Back closes it | — | M1-08 |
| CU-M03 | P1 | New Customer on a phone: phone field opens the number keypad; Save reachable | — | — |

## Exit criteria
One customer per phone. Every money figure on a customer equals the sum of their orders and payments. Search finds by name, phone (both forms) and email, and nothing else.
