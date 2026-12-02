# Section 05 · action center: automated run

**Run:** 2026-11-30 06:10 UTC · https://app.ecombaba.xyz · spec `tests/05_action_center.spec.ts`

| New bugs | Re-tests | Passed | Failed (triage) | Skipped |
|---|---|---|---|---|
| 1 | 3 | 11 | 3 | 10 |

## New bugs

### S05-01 · Action Center raises stock alerts for a deactivated store

- **Severity:** Low
- **Found by:** AC-A08 on D1
- **Steps:**
  1. Deactivate a store (SW Branch 2)
  2. Open Action Center
- **Expected:** No alerts for inactive stores
- **Actual:** 1 open alert(s) for SW Branch 2
- **API proof:**

```json
[
  null
]
```

## Re-test table (known bugs, original IDs)

| ID | Status | Devices | Note |
|---|---|---|---|
| B1-02 | Still Failing | D1 | bell: "Notifications Out of stock alert Premium Panjabi reached 0 units Pending orders require review Unconfirmed customer orders need review Inter-branch transfer in transit Mirpur Branch dispatched 40 item"; not matching an open alert: 1 |
| B4-11 | Still Failing | D1 | {"dashboardNeedsAttention":17,"dashboardLow":12,"inventorySummary":{"tracked":34,"physical":466,"available":434,"reserved":32,"healthy":15,"low":16,"out":3,"reserved_rows":9}} |
| P5-05 | Still Failing | D1 | Action Center Active undefined |

## Passed tests

- A. What generates an alert › AC-A01 alert numbers equal Inventory (available, threshold) [D1]
- A. What generates an alert › AC-A02/A03/A04 SW product: low → one alert; out → critical, not duplicated; restock → resolves [D1]
- A. What generates an alert › AC-A05 order queue alert → Fulfill Orders opens a filtered list [D1]
- A. What generates an alert › AC-A06 over-reserved product raises an alert [D1]
- A. What generates an alert › AC-A07 variant alerts name the variant SKU [D1]
- A. What generates an alert › AC-A08 archived / inactive products and stores raise no alerts [D1]
- A. What generates an alert › AC-A09 abandonment / demand signals promised in the subtitle [D1]
- B. Counts and links › AC-B02 Dashboard "need attention" and low stock vs Action Center and Inventory [D1]
- B. Counts and links › AC-B03 notifications bell shows real alerts only [D1]
- B. Counts and links › AC-B05 severity filter with status tab; rows per page [D1]
- C. Actions › AC-C01 "Why am I seeing this?" explains with real numbers [D1]

## Failed assertions to triage

Failures not yet written up as a bug or re-test above. Check each one by hand before raising it.

| Test | Device | Error |
|---|---|---|
| B. Counts and links › AC-B01 tiles = list @primary | D1 | Error: Active = OPEN list  expect(received).toBe(expected) // Object.is equality |
| B. Counts and links › AC-B04 ALL = OPEN + RESOLVED + DISMISSED | D1 | Error: expect(received).toBe(expected) // Object.is equality  Expected: 21 |
| C. Actions › AC-C02 / AC-C03 Receive Stock and View Product open the right product | D1 | Error: View Product opens that product  expect(received).toBe(expected) // Object.is equality |

## Observations

| Test | Device | Recorded |
|---|---|---|
| AC-A01 | D1 | 1 alert(s) for SW Branch 2, which is a deactivated store |
| AC-A02/A03/A04 | D1 | AC-A02: 1 low alert(s) within 2 min |
| AC-A02/A03/A04 | D1 | AC-A03: out alerts 1; open alerts for the product 1 |
| AC-A02/A03/A04 | D1 | AC-A04: after restock to 10, open alerts 0:  |
| AC-A06 | D1 | reserved ≥ physical: category 1 T version 4; without an alert: none |
| AC-A08 | D1 | alerts for archived products: 0; for SW Branch 2: 1 |
| AC-A09 | D1 | insight types seen: ?; subtitle promises abandonments/demand: true |
| AC-B01 | D1 | {"tiles":{"ACTIVE ITEMS":17,"CRITICAL & HIGH ATTENTION":17,"INVENTORY STOCK ALERTS":16,"ORDER QUEUE ATTENTION":1},"listed":17,"apiOpen":17} |
| AC-B02 | D1 | {"dashboardNeedsAttention":17,"dashboardLow":12,"inventorySummary":{"tracked":34,"physical":466,"available":434,"reserved":32,"healthy":15,"low":16,"out":3,"reserved_rows":9}} |
| AC-B04 | D1 | {"OPEN":17,"RESOLVED":3,"DISMISSED":1,"ALL":17} |
| AC-C02 | D1 | SW PROMO A T3: Receive → /admin/inventory/purchase-orders?product_id=209&shop_id=4; View → /admin/products/209; product shown false |

## Skipped

| Test | Device | Reason |
|---|---|---|
| C. Actions › AC-C04/C05/C07 Resolve, Dismiss and double-click on the SW product alert | D1 | No open alert for SW AC Tee right now |
| C. Actions › AC-C06 resolve while still low: re-raised on next check? | D1 |  |
| C. Actions › AC-C08 reopen a resolved / dismissed alert | D1 |  |
| C. Actions › AC-C09 Fulfill Orders → ship → alert drops | D1 |  |
| D. Permissions › AC-D01 staff sees alerts; can resolve / dismiss? | D1 | auth/staff.json missing or expired: run `npm run auth:staff` |
| M. Mobile › AC-M01 first alert within 2 screens; M-common @mobile | D1 | device policy: not run on D1 |
| M. Mobile › AC-M02 status tabs all tappable @mobile | D1 | device policy: not run on D1 |
| M. Mobile › AC-M03 card buttons ≥ 32 px, no overlap @mobile | D1 | device policy: not run on D1 |
| M. Mobile › AC-M04 Resolve/Dismiss confirmation and Back @mobile | D1 | device policy: not run on D1 |
| M. Mobile › AC-M05 long names and SKUs wrap @mobile | D1 | device policy: not run on D1 |

## 5xx responses seen

- `GET 500 https://app.ecombaba.xyz/api/v1/admin/external-accounts`

## Data created

| Record | Cleaned up | Note |
|---|---|---|
| SW AC Tee T3 | see clean-up log | id 210; stock moved 10 → 4 → 0 → 10; written off, archived and its alerts dismissed in teardown |

### Clean-up log

```
RUN T3
stock "SW AC Tee T3": −10 → written off
product #210 "SW AC Tee T3": archived
product #208 "SW INV Tee T3": archived
```
