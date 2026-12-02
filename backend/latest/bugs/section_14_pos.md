# Section 14 · pos: automated run

**Run:** 2026-12-02 00:09 UTC · https://app.ecombaba.xyz · spec `tests/14_pos.spec.ts`

| New bugs | Re-tests | Passed | Failed (triage) | Skipped |
|---|---|---|---|---|
| 3 | 12 | 15 | 8 | 4 |

## New bugs

### S14-01 · POS cart lets the quantity go above the stock

- **Severity:** High
- **Found by:** PS-B01/B02 on D1
- **Steps:**
  1. POS
  2. Add "QA Simple Img" (2 in stock) three times
- **Expected:** Quantity stops at 2 with a message
- **Actual:** Quantity 3

### S14-02 · Classic POS refuses every sale: "The order date field must be a date before or equal to today"

- **Severity:** High
- **Found by:** PS-C01, PS-C03, PS-C04, PS-C05, PS-C07, PS-C08 on D1
- **Steps:**
  1. Open POS (in the morning, Dhaka time)
  2. Add a product, pay the exact amount in Cash
  3. Complete Sale
- **Expected:** Sale saved with today's date
- **Actual:** HTTP 422. The Date box shows 2026-12-02 (today in Dhaka) but its own limit is max="2026-12-01", one day behind; POS 2 sells normally at the same time
- **API proof:**

```json
{
  "success": false,
  "message": "The order date field must be a date before or equal to today.",
  "errors": {
    "order_date": [
      "The order date field must be a date before or equal to today."
    ]
  }
}
```

### S14-03 · POS date picker's latest allowed date is yesterday (UTC), not today in Dhaka

- **Severity:** Medium
- **Found by:** PS-B05 on D1
- **Steps:**
  1. Open POS in the morning (Dhaka time)
  2. Look at the Date field limit
- **Expected:** Latest date = today in Dhaka (2026-12-02)
- **Actual:** max="2026-12-01" while the box defaults to 2026-12-02

## Re-test table (known bugs, original IDs)

| ID | Status | Devices | Note |
|---|---|---|---|
| B4-22 | Still Failing | D1 | 5 pings / 60 s, 4 aborted |
| BUG-010 | Fixed | D1 | searching the SKU shown on a tile → 1 result(s) |
| BUG-011 | Still Failing | D1 | 3 taps on a 2-stock item → qty 3 |
| BUG-012 | Fixed | D1 | date box accepts 2026-12-03; max attribute 2026-12-01 |
| BUG-013 | Still Failing | D1 | no validation message for 0171234 before Complete Sale (not pressed) |
| BUG-017 | Still Failing | D1 | after unknown code the box holds "0000000000000"; next real scan added "SW RET B S2": true |
| BUG-022 | Still Failing | D1 | discount 33.33 on ৳500 → total 500, complete enabled true |
| BUG-024 | Still Failing | D1 | adding the ৳0 product "category 1 T version 2" shows no warning |
| BUG-025 | Fixed | D1 | cash 1000 on ৳350 → change shown 650 |
| BUG-026 | Still Failing | D1 | help "Opens full customer form (name + phone required)" vs dialog "Add Customer Optional. A walk-in sale can be charged without customer details. Phone numbe" |
| BUG-030 | Still Failing | D1 | discount 99999 on ৳500 → total 500, complete enabled true |
| T3-05 | Still Failing | D1 | POS tiles: variant products at ৳0: Category 3 T, cat 4 T, category 4 T v2 |

## Passed tests

- A. First look and search › PS-A01 outlet = Main Branch, only active stores, date = today @primary [D1]
- A. First look and search › PS-A02 tile price / stock = products API; variants never ৳0 [D1]
- A. First look and search › PS-A03 search by name, SKU, category, zzzz, % [D1]
- A. First look and search › PS-A04 out-of-stock and archived products are not sellable [D1]
- A. First look and search › PS-A05 unknown barcode clears; a real code then adds the item [D1]
- A. First look and search › PS-A06 pos/ping: none aborted in 60 s [D1]
- B. Cart and guards › PS-B01/B02 one line per product; quantity stops at stock [D1]
- B. Cart and guards › PS-B03 order discount: decimals, negative, above the cart [D1]
- B. Cart and guards › PS-B04 transport cost negative / text [D1]
- B. Cart and guards › PS-B05 future sale date refused [D1]
- B. Cart and guards › PS-B06 Complete Sale with an empty cart is refused [D1]
- B. Cart and guards › PS-B07 Register Customer help text vs dialog [D1]
- B. Cart and guards › PS-B08 invalid customer mobile refused before the sale [D1]
- B. Cart and guards › PS-B09 Hold Sale → Held → resume [D1]
- B. Cart and guards › PS-B10 ৳0 product gives a warning [D1]

## Failed assertions to triage

Failures not yet written up as a bug or re-test above. Check each one by hand before raising it.

| Test | Device | Error |
|---|---|---|
| C. Sales › PS-C02 overpay shows change; paid = total | D1 | Error: expect(received).toBeTruthy()  Received: undefined |
| C. Sales › PS-C06 double-click Complete Sale: one order, one deduction | D1 | Error: expect(received).toBe(expected) // Object.is equality  Expected: 1 |

## Failed because of the bugs above

- C. Sales › PS-C01 exact cash sale: order, paid, stock, time @primary [D1]
- C. Sales › PS-C03 split Cash 300 + bKash 400 kept by method [D1]
- C. Sales › PS-C04 part payment leaves a due on order and customer [D1]
- C. Sales › PS-C05 discount 50 + transport 30 → total everywhere [D1]
- C. Sales › PS-C07 after a sale, search shows the new stock [D1]
- C. Sales › PS-C08 note and customer address shown on the order page [D1]

## Observations

| Test | Device | Recorded |
|---|---|---|
| PS-A01 | D1 | "22 available"; 12 tiles drawn (quick-add shows a first page) |
| PS-A03 | D1 | {"QA100":1,"SW-SMK-S1":1,"category 1":10,"zzzz-none":0,"%":0} |
| PS-A04 | D1 | out-of-stock "SW RET Zero S2": tile shown false |
| PS-B03 | D1 | {"99999":"total 500, complete enabled true","33.33":"total 500, complete enabled true","-10":"total 500, complete enabled true"} |
| PS-B08 | D1 | mobile 0171234: message "none"; Complete enabled true |

## Skipped

| Test | Device | Reason |
|---|---|---|
| C. Sales › PS-C09 two tabs sell the last unit | D1 |  |
| M. Mobile › PS-M01/M03 POS on a phone: M-common; payment boxes open the keypad @mobile | D1 | device policy: not run on D1 |
| M. Mobile › PS-M02 customer section usable on a phone @mobile | D1 | device policy: not run on D1 |
| M. Mobile › PS-M04 tablet landscape layout @mobile | D1 |  |

## Data created

| Record | Cleaned up | Note |
|---|---|---|
| SW POS S2 | see clean-up log | id 251, 20 units; written off and archived in clean-up |

### Clean-up log

```
RUN S2
stock "SW POS S2": −20 → written off
product #251 "SW POS S2": archived
```
