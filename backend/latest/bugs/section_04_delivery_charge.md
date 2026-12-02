# Section 04 · delivery charge: automated run

**Run:** 2026-11-30 06:46 UTC · https://app.ecombaba.xyz · spec `tests/04_delivery_charge.spec.ts`

| New bugs | Re-tests | Passed | Failed (triage) | Skipped |
|---|---|---|---|---|
| 0 | 0 | 0 | 7 | 154 |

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
| A. Read and display › DC-A01 page values = API values @primary | D1 | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. Read and display › DC-A01 page values = API values @primary | D2 | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. Read and display › DC-A01 page values = API values @primary | D3-portrait | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. Read and display › DC-A01 page values = API values @primary | D3-landscape | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. Read and display › DC-A01 page values = API values @primary | M1 | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. Read and display › DC-A01 page values = API values @primary | M2 | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. Read and display › DC-A01 page values = API values @primary | M3 | Error: worker process exited unexpectedly (code=3221225794, signal=null) |

## Skipped

| Test | Device | Reason |
|---|---|---|
| A. Read and display › DC-A02 "Couriers Active" tile shows the real status | D1 |  |
| A. Read and display › DC-A03 "63 Districts" vs the Social order district list | D1 |  |
| A. Read and display › DC-A04 "Active at Checkout" badge vs storefront | D1 |  |
| B. Validation › DC-B01 inside: empty, −10, abc, 0.5, 80.555, 1e3, huge (not saved unless the button allows it) | D1 |  |
| B. Validation › DC-B02 outside lower than inside: rule shown | D1 |  |
| B. Validation › DC-B03 presets and typing update field, tile and Live Checkout Preview | D1 |  |
| B. Validation › DC-B04 unsaved changes warned; Reset Defaults confirms and shows the defaults | D1 |  |
| B. Validation › DC-B05 double-click Save: one save | D1 |  |
| C. Save and its effect › DC-C01 70 / 120 saved, kept after reload, spread +৳50 @primary | D1 |  |
| C. Save and its effect › DC-C02 New Social Order defaults to 70 / 120 by district | D1 |  |
| C. Save and its effect › DC-C03 Social cart open while the rate changes | D1 |  |
| C. Save and its effect › DC-C04 existing orders keep their delivery charge | D1 |  |
| C. Save and its effect › DC-C05 Edit Order: change district | D1 |  |
| C. Save and its effect › DC-C06 website checkout uses the new rates | D1 |  |
| C. Save and its effect › DC-C08 Finance / Reports: delivery inside sales (B2-08) | D1 |  |
| C. Save and its effect › DC-C07 Activity Log has an entry for a rate change | D1 |  |
| C. Save and its effect › DC-C09 restored to 80 / 80 (API) | D1 |  |
| D. Permissions › DC-D01 staff: view / save | D1 |  |
| D. Permissions › DC-D02 two admins save at once: last write wins or conflict | D1 |  |
| M. Mobile › DC-M01 tiles, presets and rate document reachable @mobile | D1 |  |
| M. Mobile › DC-M02 numeric keypad; Save above the bottom nav @mobile | D1 |  |
| M. Mobile › DC-M03 long zone descriptions wrap @mobile | D1 |  |
| A. Read and display › DC-A02 "Couriers Active" tile shows the real status | D2 |  |
| A. Read and display › DC-A03 "63 Districts" vs the Social order district list | D2 |  |
| A. Read and display › DC-A04 "Active at Checkout" badge vs storefront | D2 |  |
| B. Validation › DC-B01 inside: empty, −10, abc, 0.5, 80.555, 1e3, huge (not saved unless the button allows it) | D2 |  |
| B. Validation › DC-B02 outside lower than inside: rule shown | D2 |  |
| B. Validation › DC-B03 presets and typing update field, tile and Live Checkout Preview | D2 |  |
| B. Validation › DC-B04 unsaved changes warned; Reset Defaults confirms and shows the defaults | D2 |  |
| B. Validation › DC-B05 double-click Save: one save | D2 |  |
| C. Save and its effect › DC-C01 70 / 120 saved, kept after reload, spread +৳50 @primary | D2 |  |
| C. Save and its effect › DC-C02 New Social Order defaults to 70 / 120 by district | D2 |  |
| C. Save and its effect › DC-C03 Social cart open while the rate changes | D2 |  |
| C. Save and its effect › DC-C04 existing orders keep their delivery charge | D2 |  |
| C. Save and its effect › DC-C05 Edit Order: change district | D2 |  |
| C. Save and its effect › DC-C06 website checkout uses the new rates | D2 |  |
| C. Save and its effect › DC-C08 Finance / Reports: delivery inside sales (B2-08) | D2 |  |
| C. Save and its effect › DC-C07 Activity Log has an entry for a rate change | D2 |  |
| C. Save and its effect › DC-C09 restored to 80 / 80 (API) | D2 |  |
| D. Permissions › DC-D01 staff: view / save | D2 |  |
| D. Permissions › DC-D02 two admins save at once: last write wins or conflict | D2 |  |
| M. Mobile › DC-M01 tiles, presets and rate document reachable @mobile | D2 |  |
| M. Mobile › DC-M02 numeric keypad; Save above the bottom nav @mobile | D2 |  |
| M. Mobile › DC-M03 long zone descriptions wrap @mobile | D2 |  |
| A. Read and display › DC-A02 "Couriers Active" tile shows the real status | D3-portrait |  |
| A. Read and display › DC-A03 "63 Districts" vs the Social order district list | D3-portrait |  |
| A. Read and display › DC-A04 "Active at Checkout" badge vs storefront | D3-portrait |  |
| B. Validation › DC-B01 inside: empty, −10, abc, 0.5, 80.555, 1e3, huge (not saved unless the button allows it) | D3-portrait |  |
| B. Validation › DC-B02 outside lower than inside: rule shown | D3-portrait |  |
| B. Validation › DC-B03 presets and typing update field, tile and Live Checkout Preview | D3-portrait |  |
| B. Validation › DC-B04 unsaved changes warned; Reset Defaults confirms and shows the defaults | D3-portrait |  |
| B. Validation › DC-B05 double-click Save: one save | D3-portrait |  |
| C. Save and its effect › DC-C01 70 / 120 saved, kept after reload, spread +৳50 @primary | D3-portrait |  |
| C. Save and its effect › DC-C02 New Social Order defaults to 70 / 120 by district | D3-portrait |  |
| C. Save and its effect › DC-C03 Social cart open while the rate changes | D3-portrait |  |
| C. Save and its effect › DC-C04 existing orders keep their delivery charge | D3-portrait |  |
| C. Save and its effect › DC-C05 Edit Order: change district | D3-portrait |  |
| C. Save and its effect › DC-C06 website checkout uses the new rates | D3-portrait |  |
| C. Save and its effect › DC-C08 Finance / Reports: delivery inside sales (B2-08) | D3-portrait |  |
| C. Save and its effect › DC-C07 Activity Log has an entry for a rate change | D3-portrait |  |
| C. Save and its effect › DC-C09 restored to 80 / 80 (API) | D3-portrait |  |
| D. Permissions › DC-D01 staff: view / save | D3-portrait |  |
| D. Permissions › DC-D02 two admins save at once: last write wins or conflict | D3-portrait |  |
| M. Mobile › DC-M01 tiles, presets and rate document reachable @mobile | D3-portrait |  |
| M. Mobile › DC-M02 numeric keypad; Save above the bottom nav @mobile | D3-portrait |  |
| M. Mobile › DC-M03 long zone descriptions wrap @mobile | D3-portrait |  |
| A. Read and display › DC-A02 "Couriers Active" tile shows the real status | D3-landscape |  |
| A. Read and display › DC-A03 "63 Districts" vs the Social order district list | D3-landscape |  |
| A. Read and display › DC-A04 "Active at Checkout" badge vs storefront | D3-landscape |  |
| B. Validation › DC-B01 inside: empty, −10, abc, 0.5, 80.555, 1e3, huge (not saved unless the button allows it) | D3-landscape |  |
| B. Validation › DC-B02 outside lower than inside: rule shown | D3-landscape |  |
| B. Validation › DC-B03 presets and typing update field, tile and Live Checkout Preview | D3-landscape |  |
| B. Validation › DC-B04 unsaved changes warned; Reset Defaults confirms and shows the defaults | D3-landscape |  |
| B. Validation › DC-B05 double-click Save: one save | D3-landscape |  |
| C. Save and its effect › DC-C01 70 / 120 saved, kept after reload, spread +৳50 @primary | D3-landscape |  |
| C. Save and its effect › DC-C02 New Social Order defaults to 70 / 120 by district | D3-landscape |  |
| C. Save and its effect › DC-C03 Social cart open while the rate changes | D3-landscape |  |
| C. Save and its effect › DC-C04 existing orders keep their delivery charge | D3-landscape |  |
| C. Save and its effect › DC-C05 Edit Order: change district | D3-landscape |  |
| C. Save and its effect › DC-C06 website checkout uses the new rates | D3-landscape |  |
| C. Save and its effect › DC-C08 Finance / Reports: delivery inside sales (B2-08) | D3-landscape |  |
| C. Save and its effect › DC-C07 Activity Log has an entry for a rate change | D3-landscape |  |
| C. Save and its effect › DC-C09 restored to 80 / 80 (API) | D3-landscape |  |
| D. Permissions › DC-D01 staff: view / save | D3-landscape |  |
| D. Permissions › DC-D02 two admins save at once: last write wins or conflict | D3-landscape |  |
| M. Mobile › DC-M01 tiles, presets and rate document reachable @mobile | D3-landscape |  |
| M. Mobile › DC-M02 numeric keypad; Save above the bottom nav @mobile | D3-landscape |  |
| M. Mobile › DC-M03 long zone descriptions wrap @mobile | D3-landscape |  |
| A. Read and display › DC-A02 "Couriers Active" tile shows the real status | M1 |  |
| A. Read and display › DC-A03 "63 Districts" vs the Social order district list | M1 |  |
| A. Read and display › DC-A04 "Active at Checkout" badge vs storefront | M1 |  |
| B. Validation › DC-B01 inside: empty, −10, abc, 0.5, 80.555, 1e3, huge (not saved unless the button allows it) | M1 |  |
| B. Validation › DC-B02 outside lower than inside: rule shown | M1 |  |
| B. Validation › DC-B03 presets and typing update field, tile and Live Checkout Preview | M1 |  |
| B. Validation › DC-B04 unsaved changes warned; Reset Defaults confirms and shows the defaults | M1 |  |
| B. Validation › DC-B05 double-click Save: one save | M1 |  |
| C. Save and its effect › DC-C01 70 / 120 saved, kept after reload, spread +৳50 @primary | M1 |  |
| C. Save and its effect › DC-C02 New Social Order defaults to 70 / 120 by district | M1 |  |
| C. Save and its effect › DC-C03 Social cart open while the rate changes | M1 |  |
| C. Save and its effect › DC-C04 existing orders keep their delivery charge | M1 |  |
| C. Save and its effect › DC-C05 Edit Order: change district | M1 |  |
| C. Save and its effect › DC-C06 website checkout uses the new rates | M1 |  |
| C. Save and its effect › DC-C08 Finance / Reports: delivery inside sales (B2-08) | M1 |  |
| C. Save and its effect › DC-C07 Activity Log has an entry for a rate change | M1 |  |
| C. Save and its effect › DC-C09 restored to 80 / 80 (API) | M1 |  |
| D. Permissions › DC-D01 staff: view / save | M1 |  |
| D. Permissions › DC-D02 two admins save at once: last write wins or conflict | M1 |  |
| M. Mobile › DC-M01 tiles, presets and rate document reachable @mobile | M1 |  |
| M. Mobile › DC-M02 numeric keypad; Save above the bottom nav @mobile | M1 |  |
| M. Mobile › DC-M03 long zone descriptions wrap @mobile | M1 |  |
| A. Read and display › DC-A02 "Couriers Active" tile shows the real status | M2 |  |
| A. Read and display › DC-A03 "63 Districts" vs the Social order district list | M2 |  |
| A. Read and display › DC-A04 "Active at Checkout" badge vs storefront | M2 |  |
| B. Validation › DC-B01 inside: empty, −10, abc, 0.5, 80.555, 1e3, huge (not saved unless the button allows it) | M2 |  |
| B. Validation › DC-B02 outside lower than inside: rule shown | M2 |  |
| B. Validation › DC-B03 presets and typing update field, tile and Live Checkout Preview | M2 |  |
| B. Validation › DC-B04 unsaved changes warned; Reset Defaults confirms and shows the defaults | M2 |  |
| B. Validation › DC-B05 double-click Save: one save | M2 |  |
| C. Save and its effect › DC-C01 70 / 120 saved, kept after reload, spread +৳50 @primary | M2 |  |
| C. Save and its effect › DC-C02 New Social Order defaults to 70 / 120 by district | M2 |  |
| C. Save and its effect › DC-C03 Social cart open while the rate changes | M2 |  |
| C. Save and its effect › DC-C04 existing orders keep their delivery charge | M2 |  |
| C. Save and its effect › DC-C05 Edit Order: change district | M2 |  |
| C. Save and its effect › DC-C06 website checkout uses the new rates | M2 |  |
| C. Save and its effect › DC-C08 Finance / Reports: delivery inside sales (B2-08) | M2 |  |
| C. Save and its effect › DC-C07 Activity Log has an entry for a rate change | M2 |  |
| C. Save and its effect › DC-C09 restored to 80 / 80 (API) | M2 |  |
| D. Permissions › DC-D01 staff: view / save | M2 |  |
| D. Permissions › DC-D02 two admins save at once: last write wins or conflict | M2 |  |
| M. Mobile › DC-M01 tiles, presets and rate document reachable @mobile | M2 |  |
| M. Mobile › DC-M02 numeric keypad; Save above the bottom nav @mobile | M2 |  |
| M. Mobile › DC-M03 long zone descriptions wrap @mobile | M2 |  |
| A. Read and display › DC-A02 "Couriers Active" tile shows the real status | M3 |  |
| A. Read and display › DC-A03 "63 Districts" vs the Social order district list | M3 |  |
| A. Read and display › DC-A04 "Active at Checkout" badge vs storefront | M3 |  |
| B. Validation › DC-B01 inside: empty, −10, abc, 0.5, 80.555, 1e3, huge (not saved unless the button allows it) | M3 |  |
| B. Validation › DC-B02 outside lower than inside: rule shown | M3 |  |
| B. Validation › DC-B03 presets and typing update field, tile and Live Checkout Preview | M3 |  |
| B. Validation › DC-B04 unsaved changes warned; Reset Defaults confirms and shows the defaults | M3 |  |
| B. Validation › DC-B05 double-click Save: one save | M3 |  |
| C. Save and its effect › DC-C01 70 / 120 saved, kept after reload, spread +৳50 @primary | M3 |  |
| C. Save and its effect › DC-C02 New Social Order defaults to 70 / 120 by district | M3 |  |
| C. Save and its effect › DC-C03 Social cart open while the rate changes | M3 |  |
| C. Save and its effect › DC-C04 existing orders keep their delivery charge | M3 |  |
| C. Save and its effect › DC-C05 Edit Order: change district | M3 |  |
| C. Save and its effect › DC-C06 website checkout uses the new rates | M3 |  |
| C. Save and its effect › DC-C08 Finance / Reports: delivery inside sales (B2-08) | M3 |  |
| C. Save and its effect › DC-C07 Activity Log has an entry for a rate change | M3 |  |
| C. Save and its effect › DC-C09 restored to 80 / 80 (API) | M3 |  |
| D. Permissions › DC-D01 staff: view / save | M3 |  |
| D. Permissions › DC-D02 two admins save at once: last write wins or conflict | M3 |  |
| M. Mobile › DC-M01 tiles, presets and rate document reachable @mobile | M3 |  |
| M. Mobile › DC-M02 numeric keypad; Save above the bottom nav @mobile | M3 |  |
| M. Mobile › DC-M03 long zone descriptions wrap @mobile | M3 |  |

## Data created

None.
