# Section 09 · customer insights: automated run

**Run:** 2026-11-30 06:46 UTC · https://app.ecombaba.xyz · spec `tests/09_customer_insights.spec.ts`

| New bugs | Re-tests | Passed | Failed (triage) | Skipped |
|---|---|---|---|---|
| 0 | 0 | 0 | 7 | 196 |

## New bugs

None.

## Re-test table (known bugs, original IDs)

None recorded.

## Passed tests

None.

## Failed assertions to triage

Failures not yet written up as a bug or re-test above. Check each one by hand before raising it.

| Test | Device | Error |
|---|---|---|
| A. Numbers › CI-A01/A02 revenue pulse vs Orders API by order date and by creation date @primary | D1 | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. Numbers › CI-A01/A02 revenue pulse vs Orders API by order date and by creation date @primary | D2 | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. Numbers › CI-A01/A02 revenue pulse vs Orders API by order date and by creation date @primary | D3-portrait | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. Numbers › CI-A01/A02 revenue pulse vs Orders API by order date and by creation date @primary | D3-landscape | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. Numbers › CI-A01/A02 revenue pulse vs Orders API by order date and by creation date @primary | M1 | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. Numbers › CI-A01/A02 revenue pulse vs Orders API by order date and by creation date @primary | M2 | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. Numbers › CI-A01/A02 revenue pulse vs Orders API by order date and by creation date @primary | M3 | Error: worker process exited unexpectedly (code=3221225794, signal=null) |

## Skipped

| Test | Device | Reason |
|---|---|---|
| A. Numbers › CI-A03 fulfillment funnel ≤ 100% and monotonic | D1 |  |
| A. Numbers › CI-A04 segments: open each and check its members against the stated rule | D1 |  |
| A. Numbers › CI-A05 Customers tab "With orders" lists customers who have orders | D1 |  |
| A. Numbers › CI-A07/A08 empty tabs are honest: no NaN, no fake zeros | D1 |  |
| A. Numbers › CI-A06 customer evidence trail = Customers page | D1 |  |
| B. Checkout recovery and Action Inbox › CI-B01/B02 abandoned checkout → lead → recover | D1 |  |
| B. Checkout recovery and Action Inbox › CI-B03 Action Inbox lists overdue pending orders (or a clear empty state) | D1 |  |
| B. Checkout recovery and Action Inbox › CI-B05 contact buttons only open dialler / app links (nothing sent) | D1 |  |
| B. Checkout recovery and Action Inbox › CI-B04 staff without order permission: Create case hidden | D1 |  |
| C. Live tab and polling › CI-C01 Live polls only while visible | D1 |  |
| C. Live tab and polling › CI-C02 request count over 60 s on Today and Dashboard | D1 |  |
| C. Live tab and polling › CI-C03 "Refresh now" sends one request | D1 |  |
| C. Live tab and polling › CI-C04 Active now / Paid social with a storefront session | D1 |  |
| D. Lineage tracer › CI-D01 trace real, unknown, empty, %, <b> inputs | D1 |  |
| D. Lineage tracer › CI-D02 quick samples are real recent orders | D1 |  |
| E. Filters, URL, privacy › CI-E01 tab in the URL; Back / reload keep it | D1 |  |
| E. Filters, URL, privacy › CI-E02 customer search by name and both phone forms | D1 |  |
| E. Filters, URL, privacy › CI-E03 anonymous visitors stay anonymous | D1 |  |
| E. Filters, URL, privacy › CI-E04 rows and pager on Customers | D1 |  |
| F. Permissions › CI-F01 staff: tabs and phone numbers | D1 |  |
| F. Permissions › CI-F02 journeys APIs leak no secrets | D1 |  |
| M. Mobile › CI-M01 all 9 tabs reachable on a phone @mobile | D1 |  |
| M. Mobile › CI-M02 tracer input and button usable @mobile | D1 |  |
| M. Mobile › CI-M03 segment cards readable @mobile | D1 |  |
| M. Mobile › CI-M04 Live polling stops in the background on Android @mobile | D1 |  |
| M. Mobile › CI-M05 call button opens the dialler @mobile | D1 |  |
| M. Mobile › CI-M06 charts fit @mobile | D1 |  |
| M. Mobile › CI-M07 Android Back between tabs @mobile | D1 |  |
| A. Numbers › CI-A03 fulfillment funnel ≤ 100% and monotonic | D2 |  |
| A. Numbers › CI-A04 segments: open each and check its members against the stated rule | D2 |  |
| A. Numbers › CI-A05 Customers tab "With orders" lists customers who have orders | D2 |  |
| A. Numbers › CI-A07/A08 empty tabs are honest: no NaN, no fake zeros | D2 |  |
| A. Numbers › CI-A06 customer evidence trail = Customers page | D2 |  |
| B. Checkout recovery and Action Inbox › CI-B01/B02 abandoned checkout → lead → recover | D2 |  |
| B. Checkout recovery and Action Inbox › CI-B03 Action Inbox lists overdue pending orders (or a clear empty state) | D2 |  |
| B. Checkout recovery and Action Inbox › CI-B05 contact buttons only open dialler / app links (nothing sent) | D2 |  |
| B. Checkout recovery and Action Inbox › CI-B04 staff without order permission: Create case hidden | D2 |  |
| C. Live tab and polling › CI-C01 Live polls only while visible | D2 |  |
| C. Live tab and polling › CI-C02 request count over 60 s on Today and Dashboard | D2 |  |
| C. Live tab and polling › CI-C03 "Refresh now" sends one request | D2 |  |
| C. Live tab and polling › CI-C04 Active now / Paid social with a storefront session | D2 |  |
| D. Lineage tracer › CI-D01 trace real, unknown, empty, %, <b> inputs | D2 |  |
| D. Lineage tracer › CI-D02 quick samples are real recent orders | D2 |  |
| E. Filters, URL, privacy › CI-E01 tab in the URL; Back / reload keep it | D2 |  |
| E. Filters, URL, privacy › CI-E02 customer search by name and both phone forms | D2 |  |
| E. Filters, URL, privacy › CI-E03 anonymous visitors stay anonymous | D2 |  |
| E. Filters, URL, privacy › CI-E04 rows and pager on Customers | D2 |  |
| F. Permissions › CI-F01 staff: tabs and phone numbers | D2 |  |
| F. Permissions › CI-F02 journeys APIs leak no secrets | D2 |  |
| M. Mobile › CI-M01 all 9 tabs reachable on a phone @mobile | D2 |  |
| M. Mobile › CI-M02 tracer input and button usable @mobile | D2 |  |
| M. Mobile › CI-M03 segment cards readable @mobile | D2 |  |
| M. Mobile › CI-M04 Live polling stops in the background on Android @mobile | D2 |  |
| M. Mobile › CI-M05 call button opens the dialler @mobile | D2 |  |
| M. Mobile › CI-M06 charts fit @mobile | D2 |  |
| M. Mobile › CI-M07 Android Back between tabs @mobile | D2 |  |
| A. Numbers › CI-A03 fulfillment funnel ≤ 100% and monotonic | D3-portrait |  |
| A. Numbers › CI-A04 segments: open each and check its members against the stated rule | D3-portrait |  |
| A. Numbers › CI-A05 Customers tab "With orders" lists customers who have orders | D3-portrait |  |
| A. Numbers › CI-A07/A08 empty tabs are honest: no NaN, no fake zeros | D3-portrait |  |
| A. Numbers › CI-A06 customer evidence trail = Customers page | D3-portrait |  |
| B. Checkout recovery and Action Inbox › CI-B01/B02 abandoned checkout → lead → recover | D3-portrait |  |
| B. Checkout recovery and Action Inbox › CI-B03 Action Inbox lists overdue pending orders (or a clear empty state) | D3-portrait |  |
| B. Checkout recovery and Action Inbox › CI-B05 contact buttons only open dialler / app links (nothing sent) | D3-portrait |  |
| B. Checkout recovery and Action Inbox › CI-B04 staff without order permission: Create case hidden | D3-portrait |  |
| C. Live tab and polling › CI-C01 Live polls only while visible | D3-portrait |  |
| C. Live tab and polling › CI-C02 request count over 60 s on Today and Dashboard | D3-portrait |  |
| C. Live tab and polling › CI-C03 "Refresh now" sends one request | D3-portrait |  |
| C. Live tab and polling › CI-C04 Active now / Paid social with a storefront session | D3-portrait |  |
| D. Lineage tracer › CI-D01 trace real, unknown, empty, %, <b> inputs | D3-portrait |  |
| D. Lineage tracer › CI-D02 quick samples are real recent orders | D3-portrait |  |
| E. Filters, URL, privacy › CI-E01 tab in the URL; Back / reload keep it | D3-portrait |  |
| E. Filters, URL, privacy › CI-E02 customer search by name and both phone forms | D3-portrait |  |
| E. Filters, URL, privacy › CI-E03 anonymous visitors stay anonymous | D3-portrait |  |
| E. Filters, URL, privacy › CI-E04 rows and pager on Customers | D3-portrait |  |
| F. Permissions › CI-F01 staff: tabs and phone numbers | D3-portrait |  |
| F. Permissions › CI-F02 journeys APIs leak no secrets | D3-portrait |  |
| M. Mobile › CI-M01 all 9 tabs reachable on a phone @mobile | D3-portrait |  |
| M. Mobile › CI-M02 tracer input and button usable @mobile | D3-portrait |  |
| M. Mobile › CI-M03 segment cards readable @mobile | D3-portrait |  |
| M. Mobile › CI-M04 Live polling stops in the background on Android @mobile | D3-portrait |  |
| M. Mobile › CI-M05 call button opens the dialler @mobile | D3-portrait |  |
| M. Mobile › CI-M06 charts fit @mobile | D3-portrait |  |
| M. Mobile › CI-M07 Android Back between tabs @mobile | D3-portrait |  |
| A. Numbers › CI-A03 fulfillment funnel ≤ 100% and monotonic | D3-landscape |  |
| A. Numbers › CI-A04 segments: open each and check its members against the stated rule | D3-landscape |  |
| A. Numbers › CI-A05 Customers tab "With orders" lists customers who have orders | D3-landscape |  |
| A. Numbers › CI-A07/A08 empty tabs are honest: no NaN, no fake zeros | D3-landscape |  |
| A. Numbers › CI-A06 customer evidence trail = Customers page | D3-landscape |  |
| B. Checkout recovery and Action Inbox › CI-B01/B02 abandoned checkout → lead → recover | D3-landscape |  |
| B. Checkout recovery and Action Inbox › CI-B03 Action Inbox lists overdue pending orders (or a clear empty state) | D3-landscape |  |
| B. Checkout recovery and Action Inbox › CI-B05 contact buttons only open dialler / app links (nothing sent) | D3-landscape |  |
| B. Checkout recovery and Action Inbox › CI-B04 staff without order permission: Create case hidden | D3-landscape |  |
| C. Live tab and polling › CI-C01 Live polls only while visible | D3-landscape |  |
| C. Live tab and polling › CI-C02 request count over 60 s on Today and Dashboard | D3-landscape |  |
| C. Live tab and polling › CI-C03 "Refresh now" sends one request | D3-landscape |  |
| C. Live tab and polling › CI-C04 Active now / Paid social with a storefront session | D3-landscape |  |
| D. Lineage tracer › CI-D01 trace real, unknown, empty, %, <b> inputs | D3-landscape |  |
| D. Lineage tracer › CI-D02 quick samples are real recent orders | D3-landscape |  |
| E. Filters, URL, privacy › CI-E01 tab in the URL; Back / reload keep it | D3-landscape |  |
| E. Filters, URL, privacy › CI-E02 customer search by name and both phone forms | D3-landscape |  |
| E. Filters, URL, privacy › CI-E03 anonymous visitors stay anonymous | D3-landscape |  |
| E. Filters, URL, privacy › CI-E04 rows and pager on Customers | D3-landscape |  |
| F. Permissions › CI-F01 staff: tabs and phone numbers | D3-landscape |  |
| F. Permissions › CI-F02 journeys APIs leak no secrets | D3-landscape |  |
| M. Mobile › CI-M01 all 9 tabs reachable on a phone @mobile | D3-landscape |  |
| M. Mobile › CI-M02 tracer input and button usable @mobile | D3-landscape |  |
| M. Mobile › CI-M03 segment cards readable @mobile | D3-landscape |  |
| M. Mobile › CI-M04 Live polling stops in the background on Android @mobile | D3-landscape |  |
| M. Mobile › CI-M05 call button opens the dialler @mobile | D3-landscape |  |
| M. Mobile › CI-M06 charts fit @mobile | D3-landscape |  |
| M. Mobile › CI-M07 Android Back between tabs @mobile | D3-landscape |  |
| A. Numbers › CI-A03 fulfillment funnel ≤ 100% and monotonic | M1 |  |
| A. Numbers › CI-A04 segments: open each and check its members against the stated rule | M1 |  |
| A. Numbers › CI-A05 Customers tab "With orders" lists customers who have orders | M1 |  |
| A. Numbers › CI-A07/A08 empty tabs are honest: no NaN, no fake zeros | M1 |  |
| A. Numbers › CI-A06 customer evidence trail = Customers page | M1 |  |
| B. Checkout recovery and Action Inbox › CI-B01/B02 abandoned checkout → lead → recover | M1 |  |
| B. Checkout recovery and Action Inbox › CI-B03 Action Inbox lists overdue pending orders (or a clear empty state) | M1 |  |
| B. Checkout recovery and Action Inbox › CI-B05 contact buttons only open dialler / app links (nothing sent) | M1 |  |
| B. Checkout recovery and Action Inbox › CI-B04 staff without order permission: Create case hidden | M1 |  |
| C. Live tab and polling › CI-C01 Live polls only while visible | M1 |  |
| C. Live tab and polling › CI-C02 request count over 60 s on Today and Dashboard | M1 |  |
| C. Live tab and polling › CI-C03 "Refresh now" sends one request | M1 |  |
| C. Live tab and polling › CI-C04 Active now / Paid social with a storefront session | M1 |  |
| D. Lineage tracer › CI-D01 trace real, unknown, empty, %, <b> inputs | M1 |  |
| D. Lineage tracer › CI-D02 quick samples are real recent orders | M1 |  |
| E. Filters, URL, privacy › CI-E01 tab in the URL; Back / reload keep it | M1 |  |
| E. Filters, URL, privacy › CI-E02 customer search by name and both phone forms | M1 |  |
| E. Filters, URL, privacy › CI-E03 anonymous visitors stay anonymous | M1 |  |
| E. Filters, URL, privacy › CI-E04 rows and pager on Customers | M1 |  |
| F. Permissions › CI-F01 staff: tabs and phone numbers | M1 |  |
| F. Permissions › CI-F02 journeys APIs leak no secrets | M1 |  |
| M. Mobile › CI-M01 all 9 tabs reachable on a phone @mobile | M1 |  |
| M. Mobile › CI-M02 tracer input and button usable @mobile | M1 |  |
| M. Mobile › CI-M03 segment cards readable @mobile | M1 |  |
| M. Mobile › CI-M04 Live polling stops in the background on Android @mobile | M1 |  |
| M. Mobile › CI-M05 call button opens the dialler @mobile | M1 |  |
| M. Mobile › CI-M06 charts fit @mobile | M1 |  |
| M. Mobile › CI-M07 Android Back between tabs @mobile | M1 |  |
| A. Numbers › CI-A03 fulfillment funnel ≤ 100% and monotonic | M2 |  |
| A. Numbers › CI-A04 segments: open each and check its members against the stated rule | M2 |  |
| A. Numbers › CI-A05 Customers tab "With orders" lists customers who have orders | M2 |  |
| A. Numbers › CI-A07/A08 empty tabs are honest: no NaN, no fake zeros | M2 |  |
| A. Numbers › CI-A06 customer evidence trail = Customers page | M2 |  |
| B. Checkout recovery and Action Inbox › CI-B01/B02 abandoned checkout → lead → recover | M2 |  |
| B. Checkout recovery and Action Inbox › CI-B03 Action Inbox lists overdue pending orders (or a clear empty state) | M2 |  |
| B. Checkout recovery and Action Inbox › CI-B05 contact buttons only open dialler / app links (nothing sent) | M2 |  |
| B. Checkout recovery and Action Inbox › CI-B04 staff without order permission: Create case hidden | M2 |  |
| C. Live tab and polling › CI-C01 Live polls only while visible | M2 |  |
| C. Live tab and polling › CI-C02 request count over 60 s on Today and Dashboard | M2 |  |
| C. Live tab and polling › CI-C03 "Refresh now" sends one request | M2 |  |
| C. Live tab and polling › CI-C04 Active now / Paid social with a storefront session | M2 |  |
| D. Lineage tracer › CI-D01 trace real, unknown, empty, %, <b> inputs | M2 |  |
| D. Lineage tracer › CI-D02 quick samples are real recent orders | M2 |  |
| E. Filters, URL, privacy › CI-E01 tab in the URL; Back / reload keep it | M2 |  |
| E. Filters, URL, privacy › CI-E02 customer search by name and both phone forms | M2 |  |
| E. Filters, URL, privacy › CI-E03 anonymous visitors stay anonymous | M2 |  |
| E. Filters, URL, privacy › CI-E04 rows and pager on Customers | M2 |  |
| F. Permissions › CI-F01 staff: tabs and phone numbers | M2 |  |
| F. Permissions › CI-F02 journeys APIs leak no secrets | M2 |  |
| M. Mobile › CI-M01 all 9 tabs reachable on a phone @mobile | M2 |  |
| M. Mobile › CI-M02 tracer input and button usable @mobile | M2 |  |
| M. Mobile › CI-M03 segment cards readable @mobile | M2 |  |
| M. Mobile › CI-M04 Live polling stops in the background on Android @mobile | M2 |  |
| M. Mobile › CI-M05 call button opens the dialler @mobile | M2 |  |
| M. Mobile › CI-M06 charts fit @mobile | M2 |  |
| M. Mobile › CI-M07 Android Back between tabs @mobile | M2 |  |
| A. Numbers › CI-A03 fulfillment funnel ≤ 100% and monotonic | M3 |  |
| A. Numbers › CI-A04 segments: open each and check its members against the stated rule | M3 |  |
| A. Numbers › CI-A05 Customers tab "With orders" lists customers who have orders | M3 |  |
| A. Numbers › CI-A07/A08 empty tabs are honest: no NaN, no fake zeros | M3 |  |
| A. Numbers › CI-A06 customer evidence trail = Customers page | M3 |  |
| B. Checkout recovery and Action Inbox › CI-B01/B02 abandoned checkout → lead → recover | M3 |  |
| B. Checkout recovery and Action Inbox › CI-B03 Action Inbox lists overdue pending orders (or a clear empty state) | M3 |  |
| B. Checkout recovery and Action Inbox › CI-B05 contact buttons only open dialler / app links (nothing sent) | M3 |  |
| B. Checkout recovery and Action Inbox › CI-B04 staff without order permission: Create case hidden | M3 |  |
| C. Live tab and polling › CI-C01 Live polls only while visible | M3 |  |
| C. Live tab and polling › CI-C02 request count over 60 s on Today and Dashboard | M3 |  |
| C. Live tab and polling › CI-C03 "Refresh now" sends one request | M3 |  |
| C. Live tab and polling › CI-C04 Active now / Paid social with a storefront session | M3 |  |
| D. Lineage tracer › CI-D01 trace real, unknown, empty, %, <b> inputs | M3 |  |
| D. Lineage tracer › CI-D02 quick samples are real recent orders | M3 |  |
| E. Filters, URL, privacy › CI-E01 tab in the URL; Back / reload keep it | M3 |  |
| E. Filters, URL, privacy › CI-E02 customer search by name and both phone forms | M3 |  |
| E. Filters, URL, privacy › CI-E03 anonymous visitors stay anonymous | M3 |  |
| E. Filters, URL, privacy › CI-E04 rows and pager on Customers | M3 |  |
| F. Permissions › CI-F01 staff: tabs and phone numbers | M3 |  |
| F. Permissions › CI-F02 journeys APIs leak no secrets | M3 |  |
| M. Mobile › CI-M01 all 9 tabs reachable on a phone @mobile | M3 |  |
| M. Mobile › CI-M02 tracer input and button usable @mobile | M3 |  |
| M. Mobile › CI-M03 segment cards readable @mobile | M3 |  |
| M. Mobile › CI-M04 Live polling stops in the background on Android @mobile | M3 |  |
| M. Mobile › CI-M05 call button opens the dialler @mobile | M3 |  |
| M. Mobile › CI-M06 charts fit @mobile | M3 |  |
| M. Mobile › CI-M07 Android Back between tabs @mobile | M3 |  |

## Data created

None.
