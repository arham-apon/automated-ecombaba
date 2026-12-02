# Section 05 · action center: automated run

**Run:** 2026-11-30 06:46 UTC · https://app.ecombaba.xyz · spec `tests/05_action_center.spec.ts`

| New bugs | Re-tests | Passed | Failed (triage) | Skipped |
|---|---|---|---|---|
| 0 | 0 | 0 | 7 | 161 |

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
| A. What generates an alert › AC-A01 alert numbers equal Inventory (available, threshold) | D1 | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. What generates an alert › AC-A01 alert numbers equal Inventory (available, threshold) | D2 | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. What generates an alert › AC-A01 alert numbers equal Inventory (available, threshold) | D3-portrait | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. What generates an alert › AC-A01 alert numbers equal Inventory (available, threshold) | D3-landscape | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. What generates an alert › AC-A01 alert numbers equal Inventory (available, threshold) | M1 | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. What generates an alert › AC-A01 alert numbers equal Inventory (available, threshold) | M2 | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. What generates an alert › AC-A01 alert numbers equal Inventory (available, threshold) | M3 | Error: worker process exited unexpectedly (code=3221225794, signal=null) |

## Skipped

| Test | Device | Reason |
|---|---|---|
| A. What generates an alert › AC-A02/A03/A04 SW product: low → one alert; out → critical, not duplicated; restock → resolves | D1 |  |
| A. What generates an alert › AC-A05 order queue alert → Fulfill Orders opens a filtered list | D1 |  |
| A. What generates an alert › AC-A06 over-reserved product raises an alert | D1 |  |
| A. What generates an alert › AC-A07 variant alerts name the variant SKU | D1 |  |
| A. What generates an alert › AC-A08 archived / inactive products and stores raise no alerts | D1 |  |
| A. What generates an alert › AC-A09 abandonment / demand signals promised in the subtitle | D1 |  |
| B. Counts and links › AC-B01 tiles = list @primary | D1 |  |
| B. Counts and links › AC-B02 Dashboard "need attention" and low stock vs Action Center and Inventory | D1 |  |
| B. Counts and links › AC-B03 notifications bell shows real alerts only | D1 |  |
| B. Counts and links › AC-B04 ALL = OPEN + RESOLVED + DISMISSED | D1 |  |
| B. Counts and links › AC-B05 severity filter with status tab; rows per page | D1 |  |
| C. Actions › AC-C01 "Why am I seeing this?" explains with real numbers | D1 |  |
| C. Actions › AC-C02 / AC-C03 Receive Stock and View Product open the right product | D1 |  |
| C. Actions › AC-C04/C05/C07 Resolve, Dismiss and double-click on the SW product alert | D1 |  |
| C. Actions › AC-C06 resolve while still low: re-raised on next check? | D1 |  |
| C. Actions › AC-C08 reopen a resolved / dismissed alert | D1 |  |
| C. Actions › AC-C09 Fulfill Orders → ship → alert drops | D1 |  |
| D. Permissions › AC-D01 staff sees alerts; can resolve / dismiss? | D1 |  |
| M. Mobile › AC-M01 first alert within 2 screens; M-common @mobile | D1 |  |
| M. Mobile › AC-M02 status tabs all tappable @mobile | D1 |  |
| M. Mobile › AC-M03 card buttons ≥ 32 px, no overlap @mobile | D1 |  |
| M. Mobile › AC-M04 Resolve/Dismiss confirmation and Back @mobile | D1 |  |
| M. Mobile › AC-M05 long names and SKUs wrap @mobile | D1 |  |
| A. What generates an alert › AC-A02/A03/A04 SW product: low → one alert; out → critical, not duplicated; restock → resolves | D2 |  |
| A. What generates an alert › AC-A05 order queue alert → Fulfill Orders opens a filtered list | D2 |  |
| A. What generates an alert › AC-A06 over-reserved product raises an alert | D2 |  |
| A. What generates an alert › AC-A07 variant alerts name the variant SKU | D2 |  |
| A. What generates an alert › AC-A08 archived / inactive products and stores raise no alerts | D2 |  |
| A. What generates an alert › AC-A09 abandonment / demand signals promised in the subtitle | D2 |  |
| B. Counts and links › AC-B01 tiles = list @primary | D2 |  |
| B. Counts and links › AC-B02 Dashboard "need attention" and low stock vs Action Center and Inventory | D2 |  |
| B. Counts and links › AC-B03 notifications bell shows real alerts only | D2 |  |
| B. Counts and links › AC-B04 ALL = OPEN + RESOLVED + DISMISSED | D2 |  |
| B. Counts and links › AC-B05 severity filter with status tab; rows per page | D2 |  |
| C. Actions › AC-C01 "Why am I seeing this?" explains with real numbers | D2 |  |
| C. Actions › AC-C02 / AC-C03 Receive Stock and View Product open the right product | D2 |  |
| C. Actions › AC-C04/C05/C07 Resolve, Dismiss and double-click on the SW product alert | D2 |  |
| C. Actions › AC-C06 resolve while still low: re-raised on next check? | D2 |  |
| C. Actions › AC-C08 reopen a resolved / dismissed alert | D2 |  |
| C. Actions › AC-C09 Fulfill Orders → ship → alert drops | D2 |  |
| D. Permissions › AC-D01 staff sees alerts; can resolve / dismiss? | D2 |  |
| M. Mobile › AC-M01 first alert within 2 screens; M-common @mobile | D2 |  |
| M. Mobile › AC-M02 status tabs all tappable @mobile | D2 |  |
| M. Mobile › AC-M03 card buttons ≥ 32 px, no overlap @mobile | D2 |  |
| M. Mobile › AC-M04 Resolve/Dismiss confirmation and Back @mobile | D2 |  |
| M. Mobile › AC-M05 long names and SKUs wrap @mobile | D2 |  |
| A. What generates an alert › AC-A02/A03/A04 SW product: low → one alert; out → critical, not duplicated; restock → resolves | D3-portrait |  |
| A. What generates an alert › AC-A05 order queue alert → Fulfill Orders opens a filtered list | D3-portrait |  |
| A. What generates an alert › AC-A06 over-reserved product raises an alert | D3-portrait |  |
| A. What generates an alert › AC-A07 variant alerts name the variant SKU | D3-portrait |  |
| A. What generates an alert › AC-A08 archived / inactive products and stores raise no alerts | D3-portrait |  |
| A. What generates an alert › AC-A09 abandonment / demand signals promised in the subtitle | D3-portrait |  |
| B. Counts and links › AC-B01 tiles = list @primary | D3-portrait |  |
| B. Counts and links › AC-B02 Dashboard "need attention" and low stock vs Action Center and Inventory | D3-portrait |  |
| B. Counts and links › AC-B03 notifications bell shows real alerts only | D3-portrait |  |
| B. Counts and links › AC-B04 ALL = OPEN + RESOLVED + DISMISSED | D3-portrait |  |
| B. Counts and links › AC-B05 severity filter with status tab; rows per page | D3-portrait |  |
| C. Actions › AC-C01 "Why am I seeing this?" explains with real numbers | D3-portrait |  |
| C. Actions › AC-C02 / AC-C03 Receive Stock and View Product open the right product | D3-portrait |  |
| C. Actions › AC-C04/C05/C07 Resolve, Dismiss and double-click on the SW product alert | D3-portrait |  |
| C. Actions › AC-C06 resolve while still low: re-raised on next check? | D3-portrait |  |
| C. Actions › AC-C08 reopen a resolved / dismissed alert | D3-portrait |  |
| C. Actions › AC-C09 Fulfill Orders → ship → alert drops | D3-portrait |  |
| D. Permissions › AC-D01 staff sees alerts; can resolve / dismiss? | D3-portrait |  |
| M. Mobile › AC-M01 first alert within 2 screens; M-common @mobile | D3-portrait |  |
| M. Mobile › AC-M02 status tabs all tappable @mobile | D3-portrait |  |
| M. Mobile › AC-M03 card buttons ≥ 32 px, no overlap @mobile | D3-portrait |  |
| M. Mobile › AC-M04 Resolve/Dismiss confirmation and Back @mobile | D3-portrait |  |
| M. Mobile › AC-M05 long names and SKUs wrap @mobile | D3-portrait |  |
| A. What generates an alert › AC-A02/A03/A04 SW product: low → one alert; out → critical, not duplicated; restock → resolves | D3-landscape |  |
| A. What generates an alert › AC-A05 order queue alert → Fulfill Orders opens a filtered list | D3-landscape |  |
| A. What generates an alert › AC-A06 over-reserved product raises an alert | D3-landscape |  |
| A. What generates an alert › AC-A07 variant alerts name the variant SKU | D3-landscape |  |
| A. What generates an alert › AC-A08 archived / inactive products and stores raise no alerts | D3-landscape |  |
| A. What generates an alert › AC-A09 abandonment / demand signals promised in the subtitle | D3-landscape |  |
| B. Counts and links › AC-B01 tiles = list @primary | D3-landscape |  |
| B. Counts and links › AC-B02 Dashboard "need attention" and low stock vs Action Center and Inventory | D3-landscape |  |
| B. Counts and links › AC-B03 notifications bell shows real alerts only | D3-landscape |  |
| B. Counts and links › AC-B04 ALL = OPEN + RESOLVED + DISMISSED | D3-landscape |  |
| B. Counts and links › AC-B05 severity filter with status tab; rows per page | D3-landscape |  |
| C. Actions › AC-C01 "Why am I seeing this?" explains with real numbers | D3-landscape |  |
| C. Actions › AC-C02 / AC-C03 Receive Stock and View Product open the right product | D3-landscape |  |
| C. Actions › AC-C04/C05/C07 Resolve, Dismiss and double-click on the SW product alert | D3-landscape |  |
| C. Actions › AC-C06 resolve while still low: re-raised on next check? | D3-landscape |  |
| C. Actions › AC-C08 reopen a resolved / dismissed alert | D3-landscape |  |
| C. Actions › AC-C09 Fulfill Orders → ship → alert drops | D3-landscape |  |
| D. Permissions › AC-D01 staff sees alerts; can resolve / dismiss? | D3-landscape |  |
| M. Mobile › AC-M01 first alert within 2 screens; M-common @mobile | D3-landscape |  |
| M. Mobile › AC-M02 status tabs all tappable @mobile | D3-landscape |  |
| M. Mobile › AC-M03 card buttons ≥ 32 px, no overlap @mobile | D3-landscape |  |
| M. Mobile › AC-M04 Resolve/Dismiss confirmation and Back @mobile | D3-landscape |  |
| M. Mobile › AC-M05 long names and SKUs wrap @mobile | D3-landscape |  |
| A. What generates an alert › AC-A02/A03/A04 SW product: low → one alert; out → critical, not duplicated; restock → resolves | M1 |  |
| A. What generates an alert › AC-A05 order queue alert → Fulfill Orders opens a filtered list | M1 |  |
| A. What generates an alert › AC-A06 over-reserved product raises an alert | M1 |  |
| A. What generates an alert › AC-A07 variant alerts name the variant SKU | M1 |  |
| A. What generates an alert › AC-A08 archived / inactive products and stores raise no alerts | M1 |  |
| A. What generates an alert › AC-A09 abandonment / demand signals promised in the subtitle | M1 |  |
| B. Counts and links › AC-B01 tiles = list @primary | M1 |  |
| B. Counts and links › AC-B02 Dashboard "need attention" and low stock vs Action Center and Inventory | M1 |  |
| B. Counts and links › AC-B03 notifications bell shows real alerts only | M1 |  |
| B. Counts and links › AC-B04 ALL = OPEN + RESOLVED + DISMISSED | M1 |  |
| B. Counts and links › AC-B05 severity filter with status tab; rows per page | M1 |  |
| C. Actions › AC-C01 "Why am I seeing this?" explains with real numbers | M1 |  |
| C. Actions › AC-C02 / AC-C03 Receive Stock and View Product open the right product | M1 |  |
| C. Actions › AC-C04/C05/C07 Resolve, Dismiss and double-click on the SW product alert | M1 |  |
| C. Actions › AC-C06 resolve while still low: re-raised on next check? | M1 |  |
| C. Actions › AC-C08 reopen a resolved / dismissed alert | M1 |  |
| C. Actions › AC-C09 Fulfill Orders → ship → alert drops | M1 |  |
| D. Permissions › AC-D01 staff sees alerts; can resolve / dismiss? | M1 |  |
| M. Mobile › AC-M01 first alert within 2 screens; M-common @mobile | M1 |  |
| M. Mobile › AC-M02 status tabs all tappable @mobile | M1 |  |
| M. Mobile › AC-M03 card buttons ≥ 32 px, no overlap @mobile | M1 |  |
| M. Mobile › AC-M04 Resolve/Dismiss confirmation and Back @mobile | M1 |  |
| M. Mobile › AC-M05 long names and SKUs wrap @mobile | M1 |  |
| A. What generates an alert › AC-A02/A03/A04 SW product: low → one alert; out → critical, not duplicated; restock → resolves | M2 |  |
| A. What generates an alert › AC-A05 order queue alert → Fulfill Orders opens a filtered list | M2 |  |
| A. What generates an alert › AC-A06 over-reserved product raises an alert | M2 |  |
| A. What generates an alert › AC-A07 variant alerts name the variant SKU | M2 |  |
| A. What generates an alert › AC-A08 archived / inactive products and stores raise no alerts | M2 |  |
| A. What generates an alert › AC-A09 abandonment / demand signals promised in the subtitle | M2 |  |
| B. Counts and links › AC-B01 tiles = list @primary | M2 |  |
| B. Counts and links › AC-B02 Dashboard "need attention" and low stock vs Action Center and Inventory | M2 |  |
| B. Counts and links › AC-B03 notifications bell shows real alerts only | M2 |  |
| B. Counts and links › AC-B04 ALL = OPEN + RESOLVED + DISMISSED | M2 |  |
| B. Counts and links › AC-B05 severity filter with status tab; rows per page | M2 |  |
| C. Actions › AC-C01 "Why am I seeing this?" explains with real numbers | M2 |  |
| C. Actions › AC-C02 / AC-C03 Receive Stock and View Product open the right product | M2 |  |
| C. Actions › AC-C04/C05/C07 Resolve, Dismiss and double-click on the SW product alert | M2 |  |
| C. Actions › AC-C06 resolve while still low: re-raised on next check? | M2 |  |
| C. Actions › AC-C08 reopen a resolved / dismissed alert | M2 |  |
| C. Actions › AC-C09 Fulfill Orders → ship → alert drops | M2 |  |
| D. Permissions › AC-D01 staff sees alerts; can resolve / dismiss? | M2 |  |
| M. Mobile › AC-M01 first alert within 2 screens; M-common @mobile | M2 |  |
| M. Mobile › AC-M02 status tabs all tappable @mobile | M2 |  |
| M. Mobile › AC-M03 card buttons ≥ 32 px, no overlap @mobile | M2 |  |
| M. Mobile › AC-M04 Resolve/Dismiss confirmation and Back @mobile | M2 |  |
| M. Mobile › AC-M05 long names and SKUs wrap @mobile | M2 |  |
| A. What generates an alert › AC-A02/A03/A04 SW product: low → one alert; out → critical, not duplicated; restock → resolves | M3 |  |
| A. What generates an alert › AC-A05 order queue alert → Fulfill Orders opens a filtered list | M3 |  |
| A. What generates an alert › AC-A06 over-reserved product raises an alert | M3 |  |
| A. What generates an alert › AC-A07 variant alerts name the variant SKU | M3 |  |
| A. What generates an alert › AC-A08 archived / inactive products and stores raise no alerts | M3 |  |
| A. What generates an alert › AC-A09 abandonment / demand signals promised in the subtitle | M3 |  |
| B. Counts and links › AC-B01 tiles = list @primary | M3 |  |
| B. Counts and links › AC-B02 Dashboard "need attention" and low stock vs Action Center and Inventory | M3 |  |
| B. Counts and links › AC-B03 notifications bell shows real alerts only | M3 |  |
| B. Counts and links › AC-B04 ALL = OPEN + RESOLVED + DISMISSED | M3 |  |
| B. Counts and links › AC-B05 severity filter with status tab; rows per page | M3 |  |
| C. Actions › AC-C01 "Why am I seeing this?" explains with real numbers | M3 |  |
| C. Actions › AC-C02 / AC-C03 Receive Stock and View Product open the right product | M3 |  |
| C. Actions › AC-C04/C05/C07 Resolve, Dismiss and double-click on the SW product alert | M3 |  |
| C. Actions › AC-C06 resolve while still low: re-raised on next check? | M3 |  |
| C. Actions › AC-C08 reopen a resolved / dismissed alert | M3 |  |
| C. Actions › AC-C09 Fulfill Orders → ship → alert drops | M3 |  |
| D. Permissions › AC-D01 staff sees alerts; can resolve / dismiss? | M3 |  |
| M. Mobile › AC-M01 first alert within 2 screens; M-common @mobile | M3 |  |
| M. Mobile › AC-M02 status tabs all tappable @mobile | M3 |  |
| M. Mobile › AC-M03 card buttons ≥ 32 px, no overlap @mobile | M3 |  |
| M. Mobile › AC-M04 Resolve/Dismiss confirmation and Back @mobile | M3 |  |
| M. Mobile › AC-M05 long names and SKUs wrap @mobile | M3 |  |

## Data created

None.
