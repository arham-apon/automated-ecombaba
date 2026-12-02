# Section 12 · customers: automated run

**Run:** 2026-12-02 00:09 UTC · https://app.ecombaba.xyz · spec `tests/12_customers.spec.ts`

| New bugs | Re-tests | Passed | Failed (triage) | Skipped |
|---|---|---|---|---|
| 1 | 6 | 12 | 2 | 6 |

## New bugs

### S12-01 · Customers export does not contain every customer

- **Severity:** Medium
- **Found by:** CU-A06 on D1
- **Steps:**
  1. Customers → Export
- **Expected:** 40 rows
- **Actual:** 20 rows

## Re-test table (known bugs, original IDs)

| ID | Status | Devices | Note |
|---|---|---|---|
| B4-03 | Fixed | D1 | global search by phone finds "SW ORD Cancel S2": true |
| B4-16 | Fixed | D1 | "%" → 0 rows |
| BUG-029 | Fixed | D1 | email "abc" → HTTP undefined; message "" |
| P1-04 | Fixed | D1 | New Customer save → HTTP 201 |
| P1-05 | Fixed | D1 | "SKU-180" (a product SKU) → 0 customers |
| P5-09 | Still Failing | D1 | SKU search panel: "ORDERS ORD-P-1795284727313730 Walk-in Customer ORD-S-1796190500762556 SW ORD Cancel S2 ORD-S-1796190489401590 SW ORD Pay" |

## Passed tests

- A. List, chips, search › CU-A01 subtitle = All = server; channel chips add up @primary [D1]
- A. List, chips, search › CU-A02 "Has due" lists only customers with due [D1]
- A. List, chips, search › CU-A03 search: phone, last 4, +880, name, email, %, SKU, <b> [D1]
- A. List, chips, search › CU-A04 row figures = server (orders, spent, due) [D1]
- A. List, chips, search › CU-A06 Export: rows, leading-zero phones, Bangla, formula escaping @primary [D1]
- B. Customer window › CU-B03 Call / WhatsApp links use the customer number (not opened) [D1]
- B. Customer window › CU-B05 "Create Order for Customer" pre-fills the order (not saved) [D1]
- C. New Customer › CU-C01 create SW CUS One; listed and searchable [D1]
- C. New Customer › CU-C02/C03/C04 required fields, invalid phones, duplicate phone [D1]
- C. New Customer › CU-C05 email and hostile names [D1]
- C. New Customer › CU-C06 double-click Save makes one customer [D1]
- D. Consistency › CU-D03 global search by phone finds the customer; a SKU does not [D1]

## Failed assertions to triage

Failures not yet written up as a bug or re-test above. Check each one by hand before raising it.

| Test | Device | Error |
|---|---|---|
| B. Customer window › CU-B01/B02 overview figures and Orders tab = the API | D1 | Error: SW ORD Pay S2 overview = Orders tab  expect(received).toBe(expected) // Object.is equality |
| D. Consistency › CU-D01 total customer due = Dashboard "Customer due" | D1 | Error: expect(received).toBe(expected) // Object.is equality  Expected: 15088 |

## Observations

| Test | Device | Recorded |
|---|---|---|
| CU-A01 | D1 | {"subtitle":40,"chips":{"All":40,"POS":13,"Website":0,"Social":27,"Has due":16},"server":40} |
| CU-A03 | D1 | {"01700000115":1,"0115":1,"+8801700000115":1,"SW":9,"%":0,"SKU-180":0,"<b>x</b>":1} |
| CU-A04 | D1 | rows match the API (6 checked) |
| CU-A06 | D1 | CSV 20 rows (screen 40), BOM false, header Name \| Phone \| Email \| Orders \| Lifetime Sales \| Outstanding Due \| Last Order \| Channels |
| CU-B01/B02 | D1 | SW ORD Pay S2: overview orders 1, tab 2, API 1; method "Cash," vs API cash, cod ;; SW ORD Double S2: overview orders 1, tab 1, API 1; method "Cash" vs API cod ;; SW ORD Customer S2: overview orders 1, tab 1, API 1; method "Cash" vs API cod |
| CU-B03 | D1 | Call tel:01700000115; WhatsApp https://wa.me/8801700000115 |
| CU-B05 | D1 | opened https://app.ecombaba.xyz/admin/social-commerce?customer=phone%3A01700000115; phone pre-filled true |
| CU-C02/C03/C04 | D1 | {"no name":"refused (in form)","no phone":"refused (in form)","phone 0171234":"refused (in form)","phone letters":"refused (in form)","duplicate phone":"refused (422)","duplicate +880":"refused (422)"} |
| CU-D01 | D1 | Σ customer due (API, 42 customers) ৳15087.849999999999; Dashboard "Customer due" ৳16467.85 |

## Skipped

| Test | Device | Reason |
|---|---|---|
| A. List, chips, search › CU-A05 density toggle and pager | D1 |  |
| B. Customer window › CU-B04 Intelligence tab empty state | D1 |  |
| D. Consistency › CU-D02 Customer Intelligence count = this list | D1 |  |
| M. Mobile › CU-M01 list on a phone @mobile | D1 | device policy: not run on D1 |
| M. Mobile › CU-M02 customer window: Back closes it @mobile | D1 | device policy: not run on D1 |
| M. Mobile › CU-M03 New Customer: phone opens the number keypad @mobile | D1 | device policy: not run on D1 |

## 5xx responses seen

- `GET 500 https://app.ecombaba.xyz/api/v1/admin/external-accounts`

## Data created

| Record | Cleaned up | Note |
|---|---|---|
| SW CUS One S2 | see clean-up log | customers cannot be deleted: stays as an SW record |

### Clean-up log

```
RUN S2
customers kept (cannot be deleted): SW CUS One S2, SW CUS Double S2
```
