# Section 16 · social orders: automated run

**Run:** 2026-12-02 00:09 UTC · https://app.ecombaba.xyz · spec `tests/16_social_orders.spec.ts`

| New bugs | Re-tests | Passed | Failed (triage) | Skipped |
|---|---|---|---|---|
| 1 | 11 | 15 | 0 | 4 |

## New bugs

### S16-01 · New Social Order offers only a few districts; other forms list all 64

- **Severity:** Low
- **Found by:** SO-A04 on D1
- **Steps:**
  1. New Social Order
  2. Open District
- **Expected:** Same 64 districts as Create Order and New Customer
- **Actual:** 6 districts (Dhaka, Chattogram, Sylhet, Rajshahi, Khulna, Other)

## Re-test table (known bugs, original IDs)

| ID | Status | Devices | Note |
|---|---|---|---|
| B2-14 | Fixed | D1 | advance methods offered: বিকাশ (bKash) নগদ (Nagad) \| Main Branch (Current Store) SW Branch 2 \| Select order source (Optional) Facebook Instagram WhatsApp Phone Call Website TikTok Other |
| BUG-004 | Fixed | D1 | success screen shows ORD-S-1796191464389337 |
| BUG-005 | Fixed | D1 | ORD-S-1796191492230528: advance method saved "bkash" |
| BUG-008 | Fixed | D1 | "Phone number *" labels: 1 |
| BUG-014 | Still Failing | D1 | phone 0171234: button on, no message |
| BUG-015 | Still Failing | D1 | empty street address: button on, no message |
| BUG-016 | Blocked | D1 | message timing for ৳0 shipping needs the save step (not pressed) |
| BUG-023 | Fixed | D1 | note saved on ORD-S-1796191516312467: true |
| BUG-028 | Still Failing | D1 | English screen shows stock "৩৩ pcs" |
| TJB-02 | Fixed | D1 | double-click → 1 order(s) |
| TJB-03 | Fixed | D1 | after leaving and coming back the cart is empty |

## Passed tests

- A. Form and search › SO-A01 empty: Confirm disabled; outlet list = active stores only @primary [D1]
- A. Form and search › SO-A02 search: name, SKU, nonsense, %; stock in English digits [D1]
- A. Form and search › SO-A03 branch availability = Inventory [D1]
- A. Form and search › SO-A04 district list matches the other forms [D1]
- A. Form and search › SO-A05 one "Phone number *" label [D1]
- A. Form and search › SO-A06/A07 required fields and phone checks happen before saving [D1]
- A. Form and search › SO-A08/A09 transport and special discount: negative / above total [D1]
- A. Form and search › SO-A10 wrong coupon gives a clear message [D1]
- A. Form and search › SO-A11 payment modes keep the total; no unusable methods [D1]
- A. Form and search › SO-A12 an abandoned cart is not carried into the next order [D1]
- A. Form and search › SO-A13 an existing customer phone offers "Use Customer" [D1]
- B. Save › SO-B01 full COD: one order, real number, Confirmed, 2 reserved @primary [D1]
- B. Save › SO-B02 part advance bKash 200 is saved as bKash [D1]
- B. Save › SO-B03 double-click Confirm & Save: one order [D1]
- B. Save › SO-B04/B05 order page shows note, source, store; one customer per phone [D1]

## Observations

| Test | Device | Recorded |
|---|---|---|
| SO-A02 | D1 | {"OV-100":"1 product found","zzzz-none":"0 products found","%":"24 products found"} |
| SO-A03 | D1 | panel "Branch availability QA100 ✕ Main Branch (This Store) 33 pcs SW Branch 2 Out of Stock (0 pcs) ● Order summary · 1 Clear cart Product Qty Amount QA100 × − 1 + ৳50"; API available 33 |
| SO-A06/A07 | D1 | {"no phone":"button on, no message","no name":"button on, no message","no address":"button on, no message","phone 0171234":"button on, no message","phone letters":"button on, no message"} (Confirm was never pressed) |
| SO-A08/A09 | D1 | transport −10 → total ৳500; special discount 9999 → total ৳80 |
| SO-A13 | D1 | phone 01700000115 (SW ORD Cancel S2) → "Use Customer" offered: false |

## Skipped

| Test | Device | Reason |
|---|---|---|
| B. Save › SO-B06 last unit race in two tabs | D1 |  |
| M. Mobile › SO-M01 form on a phone: results not hidden; Confirm reachable @mobile | D1 | device policy: not run on D1 |
| M. Mobile › SO-M02 phone opens the number keypad; payment buttons ≥ 32 px @mobile | D1 | device policy: not run on D1 |
| M. Mobile › SO-M03 Back with a filled form asks first @mobile | D1 |  |

## 5xx responses seen

- `GET 500 https://app.ecombaba.xyz/api/v1/admin/external-accounts`

## Data created

| Record | Cleaned up | Note |
|---|---|---|
| SW SOC S2 | see clean-up log | id 253, 20 units; written off and archived in clean-up |
| ORD-S-1796191464389337 | see clean-up log | social order; cancelled or fully returned in clean-up |
| ORD-S-1796191492230528 | see clean-up log | social order; cancelled or fully returned in clean-up |
| ORD-S-1796191504137900 | see clean-up log | social order; cancelled or fully returned in clean-up |
| ORD-S-1796191516312467 | see clean-up log | social order; cancelled or fully returned in clean-up |

### Clean-up log

```
RUN S2
order ORD-S-1796191464389337 (confirmed): cancelled
order ORD-S-1796191492230528 (confirmed): cancelled
order ORD-S-1796191504137900 (confirmed): cancelled
order ORD-S-1796191516312467 (confirmed): cancelled
stock "SW SOC S2": error page.goto: net::ERR_ABORTED at https://app.ecombaba.xyz/admin/inventory/adjust?p
product #253 "SW SOC S2": archived
```
