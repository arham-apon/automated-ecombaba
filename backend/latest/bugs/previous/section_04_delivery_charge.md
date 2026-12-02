# Section 04 · delivery charge: automated run

**Run:** 2026-11-30 06:10 UTC · https://app.ecombaba.xyz · spec `tests/04_delivery_charge.spec.ts`

| New bugs | Re-tests | Passed | Failed (triage) | Skipped |
|---|---|---|---|---|
| 3 | 0 | 10 | 3 | 10 |

## New bugs

### S04-01 · Delivery Charge page: GET /api/v1/admin/external-accounts returns HTTP 500

- **Severity:** Medium
- **Found by:** DC-A01 on D1
- **Steps:**
  1. Open /admin/delivery-charge
  2. Watch network calls
- **Expected:** 200 with courier account status
- **Actual:** HTTP 500
- **API proof:**

```json
{
  "success": false,
  "message": "An unexpected server error occurred."
}
```

### S04-02 · Delivery charge saved with Inside Dhaka ""

- **Severity:** Medium
- **Found by:** DC-B01 on D1
- **Steps:**
  1. Delivery Charge
  2. Inside Dhaka ""
  3. Save Schedule
- **Expected:** Refused
- **Actual:** Saved; API now 0

### S04-03 · "Active at Checkout" badge shown while the storefront checkout returns 404

- **Severity:** Low
- **Found by:** DC-A04 on D1
- **Steps:**
  1. Open Delivery Charge (badge "Active at Checkout")
  2. Open /arham-apon/e-commerce
- **Expected:** Badge reflects that no storefront is live
- **Actual:** Badge shown; storefront 404

## Re-test table (known bugs, original IDs)

None recorded.

## Passed tests

- A. Read and display › DC-A02 "Couriers Active" tile shows the real status [D1]
- A. Read and display › DC-A03 "63 Districts" vs the Social order district list [D1]
- A. Read and display › DC-A04 "Active at Checkout" badge vs storefront [D1]
- B. Validation › DC-B01 inside: empty, −10, abc, 0.5, 80.555, 1e3, huge (not saved unless the button allows it) [D1]
- B. Validation › DC-B02 outside lower than inside: rule shown [D1]
- B. Validation › DC-B04 unsaved changes warned; Reset Defaults confirms and shows the defaults [D1]
- B. Validation › DC-B05 double-click Save: one save [D1]
- C. Save and its effect › DC-C07 Activity Log has an entry for a rate change [D1]
- C. Save and its effect › DC-C09 restored to 80 / 80 (API) [D1]
- D. Permissions › DC-D02 two admins save at once: last write wins or conflict [D1]

## Failed assertions to triage

Failures not yet written up as a bug or re-test above. Check each one by hand before raising it.

| Test | Device | Error |
|---|---|---|
| B. Validation › DC-B03 presets and typing update field, tile and Live Checkout Preview | D1 | Error: expect(received).toBe(expected) // Object.is equality  Expected: 60 |
| C. Save and its effect › DC-C01 70 / 120 saved, kept after reload, spread +৳50 @primary | D1 | Error: expect(received).toBe(expected) // Object.is equality  Expected: 50 |

## Failed because of the bugs above

- A. Read and display › DC-A01 page values = API values @primary [D1]

## Observations

| Test | Device | Recorded |
|---|---|---|
| DC-A02 | D1 | tile ""; Not Configured ×3 |
| DC-A03 | D1 | Delivery page: "Remaining 63 Districts"; Social district options: Select District, Dhaka, Chattogram, Sylhet, Rajshahi, Khulna, Other |
| DC-A04 | D1 | badge true; storefront HTTP 404 |
| DC-B01 | D1 | {"\"\"":"HTTP 200; field shows \"0\"","\"-10\"":"Save disabled; field shows \"-10\"","\"abc\"":"Save disabled; field shows \"0\"","\"0.5\"":"Save enabled (not saved); field shows \"0.5\"","\"80.555\"":"Save enabled (not saved); field shows \"80.555\"","\"1e3\"":"Save enabled (not saved); field shows \"1e3\"","\"100000000000000000\"":"Save disabled; field shows \"100000000000000000\""} |
| DC-B02 | D1 | spread text: undefined; warning: false |
| DC-B04 | D1 | leaving with unsaved 95: warning false |
| DC-B04 | D1 | Reset Defaults: confirmation false; fields → {"inside":"60","outside":"120"} |
| DC-C01 | D1 | Activity Log lines mentioning delivery after the save: 1 |
| DC-C09 | D1 | before restore: 80 / 80 \| after (GET /api/v1/admin/delivery-charges): 80 / 80 → restored 80 / 80 |
| DC-D02 | D1 | A 90/90 → 200, B 100/100 → 200; final {"inside":90,"outside":90}; conflict message: none checked |

## Skipped

| Test | Device | Reason |
|---|---|---|
| C. Save and its effect › DC-C02 New Social Order defaults to 70 / 120 by district | D1 |  |
| C. Save and its effect › DC-C03 Social cart open while the rate changes | D1 |  |
| C. Save and its effect › DC-C04 existing orders keep their delivery charge | D1 |  |
| C. Save and its effect › DC-C05 Edit Order: change district | D1 |  |
| C. Save and its effect › DC-C06 website checkout uses the new rates | D1 |  |
| C. Save and its effect › DC-C08 Finance / Reports: delivery inside sales (B2-08) | D1 |  |
| D. Permissions › DC-D01 staff: view / save | D1 | auth/staff.json missing or expired: run `npm run auth:staff` |
| M. Mobile › DC-M01 tiles, presets and rate document reachable @mobile | D1 | device policy: not run on D1 |
| M. Mobile › DC-M02 numeric keypad; Save above the bottom nav @mobile | D1 | device policy: not run on D1 |
| M. Mobile › DC-M03 long zone descriptions wrap @mobile | D1 | device policy: not run on D1 |

## 5xx responses seen

- `GET 500 https://app.ecombaba.xyz/api/v1/admin/external-accounts`

## Data created

None.

### Clean-up log

```
RUN T3
before restore: 80 / 80
after (GET /api/v1/admin/delivery-charges): 80 / 80 → restored 80 / 80
```
