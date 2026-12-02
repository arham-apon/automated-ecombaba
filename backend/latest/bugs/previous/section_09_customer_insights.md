# Section 09 · customer insights: automated run

**Run:** 2026-11-30 06:23 UTC · https://app.ecombaba.xyz · spec `tests/09_customer_insights.spec.ts`

| New bugs | Re-tests | Passed | Failed (triage) | Skipped |
|---|---|---|---|---|
| 0 | 2 | 9 | 6 | 14 |

## New bugs

None.

## Re-test table (known bugs, original IDs)

| ID | Status | Devices | Note |
|---|---|---|---|
| L1-02 | Blocked | D1 | 7 days: page NaN; by order date 6; by created 5 |
| L1-13 | Fixed | D1 | samples: ORD-P-1795284727313730, ORD-P-1792924984836852, ORD-S-1795874984846267 |

## Passed tests

- A. Numbers › CI-A01/A02 revenue pulse vs Orders API by order date and by creation date @primary [D1]
- A. Numbers › CI-A05 Customers tab "With orders" lists customers who have orders [D1]
- A. Numbers › CI-A07/A08 empty tabs are honest: no NaN, no fake zeros [D1]
- B. Checkout recovery and Action Inbox › CI-B03 Action Inbox lists overdue pending orders (or a clear empty state) [D1]
- B. Checkout recovery and Action Inbox › CI-B05 contact buttons only open dialler / app links (nothing sent) [D1]
- C. Live tab and polling › CI-C01 Live polls only while visible [D1]
- D. Lineage tracer › CI-D02 quick samples are real recent orders [D1]
- E. Filters, URL, privacy › CI-E01 tab in the URL; Back / reload keep it [D1]
- F. Permissions › CI-F02 journeys APIs leak no secrets [D1]

## Failed assertions to triage

Failures not yet written up as a bug or re-test above. Check each one by hand before raising it.

| Test | Device | Error |
|---|---|---|
| A. Numbers › CI-A03 fulfillment funnel ≤ 100% and monotonic | D1 | Error: expect(received).toBeLessThanOrEqual(expected)  Expected: <= 5 |
| A. Numbers › CI-A04 segments: open each and check its members against the stated rule | D1 | Error: Repeat segment = customers with ≥ 2 orders  expect(received).toBe(expected) // Object.is equality |
| C. Live tab and polling › CI-C02 request count over 60 s on Today and Dashboard | D1 | Test timeout of 90000ms exceeded. / Error: page.waitForTimeout: Test timeout of 90000ms exceeded. |
| C. Live tab and polling › CI-C03 "Refresh now" sends one request | D1 | Error: expect(received).toBe(expected) // Object.is equality  Expected: 1 |
| D. Lineage tracer › CI-D01 trace real, unknown, empty, %, <b> inputs | D1 | TimeoutError: locator.click: Timeout 15000ms exceeded. Call log:   - waiting for locator('main').last().getByRole('button', { name: 'Trace order' }) |
| E. Filters, URL, privacy › CI-E02 customer search by name and both phone forms | D1 | TypeError: (intermediate value)(intermediate value)(intermediate value).find is not a function |

## Observations

| Test | Device | Recorded |
|---|---|---|
| CI-A01/A02 | D1 | {"7 days":{"page":{"orders":null,"placed":null,"delivered":null},"byOrderDate":{"n":6,"value":3810},"byCreated":{"n":5,"value":3710},"apiReturned":7},"30 days":{"page":{"orders":null,"placed":null,"delivered":null},"byOrderDate":{"n":10,"value":4969.96},"byCreated":{"n":9,"value":4869.96},"apiReturned":11}} |
| CI-A03 | D1 | {"f":{"placed":5,"confirmed":null,"dispatched":null,"delivered":2},"pct":[]} |
| CI-A04 | D1 | segment cards: High value 6, New customers 4, Repeat customers 11, Frequent buyers 2, At risk 0, Dormant 0, At risk · 0; recount from customers API: repeat(≥2) 0, frequent(≥4) 0, total 0 |
| CI-B03 | D1 | Intelligence Customer Intelligence Understand where customers move, review real orders, and identify the next action your team can take. DOC-JRN-2026 Order Journey Lineage Tracer Reconstruct backward conversion lineage from ERP order back to original touchpoint Trace order QUICK SAMPLES: #ORD-P-1795 |
| CI-B05 | D1 | contact links: none; send-type buttons 0 (not clicked) |
| CI-C01 | D1 | requests: 4 in 20 s visible, 0 in 20 s hidden |

## Skipped

| Test | Device | Reason |
|---|---|---|
| A. Numbers › CI-A06 customer evidence trail = Customers page | D1 |  |
| B. Checkout recovery and Action Inbox › CI-B01/B02 abandoned checkout → lead → recover | D1 |  |
| B. Checkout recovery and Action Inbox › CI-B04 staff without order permission: Create case hidden | D1 |  |
| C. Live tab and polling › CI-C04 Active now / Paid social with a storefront session | D1 |  |
| E. Filters, URL, privacy › CI-E03 anonymous visitors stay anonymous | D1 |  |
| E. Filters, URL, privacy › CI-E04 rows and pager on Customers | D1 |  |
| F. Permissions › CI-F01 staff: tabs and phone numbers | D1 | auth/staff.json missing or expired: run `npm run auth:staff` |
| M. Mobile › CI-M01 all 9 tabs reachable on a phone @mobile | D1 | device policy: not run on D1 |
| M. Mobile › CI-M02 tracer input and button usable @mobile | D1 | device policy: not run on D1 |
| M. Mobile › CI-M03 segment cards readable @mobile | D1 | device policy: not run on D1 |
| M. Mobile › CI-M04 Live polling stops in the background on Android @mobile | D1 |  |
| M. Mobile › CI-M05 call button opens the dialler @mobile | D1 |  |
| M. Mobile › CI-M06 charts fit @mobile | D1 | device policy: not run on D1 |
| M. Mobile › CI-M07 Android Back between tabs @mobile | D1 | device policy: not run on D1 |

## Data created

None.
