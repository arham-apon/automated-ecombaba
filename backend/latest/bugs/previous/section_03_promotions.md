# Section 03 · promotions: automated run

**Run:** 2026-11-30 06:10 UTC · https://app.ecombaba.xyz · spec `tests/03_promotions.spec.ts`

| New bugs | Re-tests | Passed | Failed (triage) | Skipped |
|---|---|---|---|---|
| 2 | 4 | 15 | 0 | 24 |

## New bugs

### S03-01 · Huge fixed discount returns a server error

- **Severity:** Medium
- **Found by:** PM-A04 on D1
- **Steps:**
  1. Create Coupon
  2. Fixed 100000000000000000
  3. Save
- **Expected:** Friendly message
- **Actual:** HTTP 500; " "

### S03-02 · Promotion whose end date has passed is not shown as "Expired"

- **Severity:** Low
- **Found by:** PM-B06 on D1
- **Steps:**
  1. Promotions list
  2. QA Future Coupon (Nov 01 → Nov 02, 2026)
- **Expected:** Status "Expired"
- **Actual:** "QA Future Coupon Coupon · QAFUT Nov 01, 2026 → Nov 02, 2026 ৳30 All products paused 0 used"

## Re-test table (known bugs, original IDs)

| ID | Status | Devices | Note |
|---|---|---|---|
| P5-01 | Fixed | D1 | POS tile with active 10% sale: "SW PROMO A T3 ৳450 ৳500 Sale 2 in stock" |
| P5-03 | Fixed | D1 | 10 activity lines for SW PROMO Toggle (created, activated, paused, re-activated, paused) |
| P5-06 | Still Failing | D1 | OVBIG ৳5,000 on a 1-product scope still saved (vague-error part checked in PM-A03); results {"0":"blocked","0.01":"HTTP 201","-5":"blocked","100000000000000000":"HTTP 500"} |
| T3-11 | Fixed | D1 | card: "SW PROMO Tomorrow T3 Coupon · SWTMRT3 Dec 01, 2026 → Dec 10, 2026 10% All products scheduled 0 used" |

## Passed tests

- A. Create: validation › PM-A01 title: required, spaces, long, <b>, Bangla [D1]
- A. Create: validation › PM-A02 coupon code: empty, lowercase, duplicate (any case), emoji, spaces [D1]
- A. Create: validation › PM-A03 percentage bounds [D1]
- A. Create: validation › PM-A04 fixed amount: 0, > product price, negative, huge [D1]
- A. Create: validation › PM-A05 dates: end < start refused; future start shown as Scheduled [D1]
- A. Create: validation › PM-A06 Selected products / subcategories with none selected is refused [D1]
- A. Create: validation › PM-A07 double-click Create makes one promotion [D1]
- A. Create: validation › PM-A08 description 2,000 chars and <script> stay text [D1]
- B. List, edit, pause, activate › PM-B01 list shows type, code, value, scope, status, uses and dates [D1]
- B. List, edit, pause, activate › PM-B02 filters and search by title and code [D1]
- B. List, edit, pause, activate › PM-B05 quick Activate / Pause / Activate and two tabs: final state correct [D1]
- B. List, edit, pause, activate › PM-B06 expired promotion shown Expired, not applied [D1]
- B. List, edit, pause, activate › PM-B07 delete is offered: unused SW promotion can be deleted [D1]
- B. List, edit, pause, activate › PM-B08 Activity Log lines for create / pause / activate [D1]
- C. Public Sale applied automatically › PM-C01 active 10% sale on SW PROMO A shows ৳450 on the POS tile [D1]

## Observations

| Test | Device | Recorded |
|---|---|---|
| PM-A01 | D1 | {"empty":"blocked","spaces":"blocked","1000 chars":"HTTP 422","html bangla":"HTTP 201"} |
| PM-A02 | D1 | {"empty":"refused in form","dup OVCODE":"refused 422","dup lowercase":"refused 422","emoji":"saved as \"SW🙂\"","inner space":"saved as \"SW CODE\"","1 char":"saved as \"Z\"","lowercase new":"saved as \"SWLOWT3\""} |
| PM-A03 | D1 | {"0":"blocked","100":"HTTP 201 value=100.00","101":"blocked","0.5":"HTTP 201 value=0.50","33.333":"blocked","-10":"blocked","1e3":"blocked"} |
| PM-A08 | D1 | 2,000-char description → 422 |
| PM-B01 | D1 | QAFUT card: "QA Future Coupon Coupon · QAFUT Nov 01, 2026 → Nov 02, 2026 ৳30 All products paused 0 used" |
| PM-B05 | D1 | two-tab pause → 200/200; final active=false |
| PM-B06 | D1 | OV Sale 10 card: "OV Sale 10 Public Sale Oct 30, 2026 → Nov 30, 2026 10% 1 selected products paused 0 used" (ended: false) |
| PM-B07 | D1 | delete unused SW coupon → HTTP 200; gone true. Used-coupon rule: OVCODE (1 use) not touched |

## Skipped

| Test | Device | Reason |
|---|---|---|
| B. List, edit, pause, activate › PM-B03 edit value while a POS 2 / Social cart holds the coupon (T3-02) | D1 |  |
| B. List, edit, pause, activate › PM-B04 pause a coupon after it was applied, then complete the sale (T3-01) | D1 |  |
| C. Public Sale applied automatically › PM-C02 sell with the sale in POS / POS 2 / Social; Reports and Finance count it once | D1 |  |
| C. Public Sale applied automatically › PM-C03 two sales on one product: highest wins | D1 |  |
| C. Public Sale applied automatically › PM-C04 sale on subcategories | D1 |  |
| C. Public Sale applied automatically › PM-C05 sale on a variant product | D1 |  |
| C. Public Sale applied automatically › PM-C06 sale + manual discount / coupon stacking | D1 |  |
| C. Public Sale applied automatically › PM-C07 sale in POS 2 wholesale mode | D1 |  |
| C. Public Sale applied automatically › PM-C08 discount below cost warning | D1 |  |
| D. Coupon › PM-D01 apply SWCODE in Social, POS 2, POS | D1 |  |
| D. Coupon › PM-D02 lowercase / wrong / paused / expired / future codes give clear messages | D1 |  |
| D. Coupon › PM-D03 ৳100 coupon on a ৳19.98 item | D1 |  |
| D. Coupon › PM-D04 use count and limits | D1 |  |
| D. Coupon › PM-D05 change customer / quantity after applying (P5-02) | D1 |  |
| D. Coupon › PM-D06 cancel / return an order that used a coupon | D1 |  |
| D. Coupon › PM-D07 brute force 20 wrong codes | D1 |  |
| E. Reports and Finance › PM-E01 Reports > Promotions after sales | D1 |  |
| E. Reports and Finance › PM-E02 Finance Discounts = Reports = order fields | D1 |  |
| E. Reports and Finance › PM-E03 ROI / lift has no NaN | D1 |  |
| M. Mobile › PM-M01 list on a phone: dates and status visible @mobile | D1 | device policy: not run on D1 |
| M. Mobile › PM-M02 create form on a phone: fits, keypad, Create reachable @mobile | D1 | device policy: not run on D1 |
| M. Mobile › PM-M03 apply a coupon in Social Orders on a phone @mobile | D1 |  |
| M. Mobile › PM-M04 POS tiles show prices unclipped on a phone @mobile | D1 | device policy: not run on D1 |
| M. Mobile › PM-M05 Android Back in the create form @mobile | D1 | device policy: not run on D1 |

## 5xx responses seen

- `POST 500 https://app.ecombaba.xyz/api/v1/admin/coupons`

## Data created

| Record | Cleaned up | Note |
|---|---|---|
| SW PROMO A T3 | see clean-up log | id 209, 2 units; written off and archived in teardown |

### Clean-up log

```
RUN T3
promotion "SW PROMO Double T3": paused
promotion "SW PROMO Fix 0.01 T3": paused
promotion "SW PROMO Pct 100 T3": paused
promotion "SW PROMO Pct 0.5 T3": paused
promotion "SW PROMO Code lowercase new T3": paused
promotion "SW PROMO Code 1 char T3": paused
promotion "SW PROMO Code inner space T3": paused
promotion "SW PROMO Code emoji T3": paused
promotion "SW PROMO <b>x</b> অফার T3": paused
SW PROMO still active: none
SW PROMO promotions created this run: 13 (paused, kept)
stock "SW PROMO A T3": −2 → written off
product #209 "SW PROMO A T3": archived
product #208 "SW INV Tee T3": archived
```
