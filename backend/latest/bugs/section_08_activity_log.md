# Section 08 · activity log: automated run

**Run:** 2026-11-30 06:46 UTC · https://app.ecombaba.xyz · spec `tests/08_activity_log.spec.ts`

| New bugs | Re-tests | Passed | Failed (triage) | Skipped |
|---|---|---|---|---|
| 0 | 0 | 0 | 7 | 252 |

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
| A. Completeness › AL-A04/A05/A08 every SW product, category and promotion of this run has an entry | D1 | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. Completeness › AL-A04/A05/A08 every SW product, category and promotion of this run has an entry | D2 | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. Completeness › AL-A04/A05/A08 every SW product, category and promotion of this run has an entry | D3-portrait | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. Completeness › AL-A04/A05/A08 every SW product, category and promotion of this run has an entry | D3-landscape | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. Completeness › AL-A04/A05/A08 every SW product, category and promotion of this run has an entry | M1 | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. Completeness › AL-A04/A05/A08 every SW product, category and promotion of this run has an entry | M2 | Error: worker process exited unexpectedly (code=3221225794, signal=null) |
| A. Completeness › AL-A04/A05/A08 every SW product, category and promotion of this run has an entry | M3 | Error: worker process exited unexpectedly (code=3221225794, signal=null) |

## Skipped

| Test | Device | Reason |
|---|---|---|
| A. Completeness › AL-A06 stock adjustments of SW INV Tee are logged | D1 |  |
| A. Completeness › AL-A09 delivery charge change logged | D1 |  |
| A. Completeness › AL-A12 Action Center resolve / dismiss logged | D1 |  |
| A. Completeness › AL-A13 sign-in / failed sign-in / sign-out / password change (owner only) | D1 |  |
| A. Completeness › AL-A13b Security & System tile vs security events seen | D1 |  |
| A. Completeness › AL-A15 refused actions create no entry; double click creates one | D1 |  |
| A. Completeness › AL-A01 order created (POS / Social / website) | D1 |  |
| A. Completeness › AL-A02 order edits, payments, cancel, ship, deliver | D1 |  |
| A. Completeness › AL-A03 return / exchange details (BUG-042) | D1 |  |
| A. Completeness › AL-A07 PO and vendor actions | D1 |  |
| A. Completeness › AL-A10 finance money in / out / account (B4-04) | D1 |  |
| A. Completeness › AL-A11 customer create / edit | D1 |  |
| A. Completeness › AL-A14 system jobs under System | D1 |  |
| B. Accuracy › AL-B01 entry time = action time in Asia/Dhaka @primary | D1 |  |
| B. Accuracy › AL-B02 amounts formatted like the rest of the app (৳3,000) | D1 |  |
| B. Accuracy › AL-B03 subject labels readable; links open the record | D1 |  |
| B. Accuracy › AL-B04 Inspect: before/after shown; secrets masked | D1 |  |
| B. Accuracy › AL-B05 IP and user agent recorded | D1 |  |
| B. Accuracy › AL-B06 no edit / delete controls on entries | D1 |  |
| C. Filters, search, paging › AL-C01 module chips sum to All; Finance and Purchase Orders chips exist | D1 |  |
| C. Filters, search, paging › AL-C02 action colour filter puts entries in the right group | D1 |  |
| C. Filters, search, paging › AL-C04 period chips: Today ⊆ 7 Days ⊆ 30 Days ⊆ All Time | D1 |  |
| C. Filters, search, paging › AL-C05 search: product name, Bangla, %; Ctrl+K focuses search | D1 |  |
| C. Filters, search, paging › AL-C06 rows per page vs "Showing"; total = AUDIT LOGGED tile | D1 |  |
| C. Filters, search, paging › AL-C08 Live Stream adds a new entry without reload | D1 |  |
| C. Filters, search, paging › AL-C09 no polling loop while idle (Live Stream off) | D1 |  |
| C. Filters, search, paging › AL-C03 actor filter shows staff names | D1 |  |
| C. Filters, search, paging › AL-C07 combined filters AND | D1 |  |
| D. JSON and Export › AL-D01 JSON button: filtered rows, secrets masked | D1 |  |
| D. JSON and Export › AL-D02 Export Audit Log with a filter: rows = screen, UTF-8, Dhaka time @primary | D1 |  |
| D. JSON and Export › AL-D03 export of all rows (not just the page) | D1 |  |
| E. Permissions › AL-E01 staff access to the Activity Log | D1 |  |
| M. Mobile › AL-M01 tiles, selects and chips reachable @mobile | D1 |  |
| M. Mobile › AL-M02 rows as cards; text ≥ 12 px @mobile | D1 |  |
| M. Mobile › AL-M03 Inspect sheet wraps; Back closes it @mobile | D1 |  |
| M. Mobile › AL-M04 Export / JSON on Android @mobile | D1 |  |
| A. Completeness › AL-A06 stock adjustments of SW INV Tee are logged | D2 |  |
| A. Completeness › AL-A09 delivery charge change logged | D2 |  |
| A. Completeness › AL-A12 Action Center resolve / dismiss logged | D2 |  |
| A. Completeness › AL-A13 sign-in / failed sign-in / sign-out / password change (owner only) | D2 |  |
| A. Completeness › AL-A13b Security & System tile vs security events seen | D2 |  |
| A. Completeness › AL-A15 refused actions create no entry; double click creates one | D2 |  |
| A. Completeness › AL-A01 order created (POS / Social / website) | D2 |  |
| A. Completeness › AL-A02 order edits, payments, cancel, ship, deliver | D2 |  |
| A. Completeness › AL-A03 return / exchange details (BUG-042) | D2 |  |
| A. Completeness › AL-A07 PO and vendor actions | D2 |  |
| A. Completeness › AL-A10 finance money in / out / account (B4-04) | D2 |  |
| A. Completeness › AL-A11 customer create / edit | D2 |  |
| A. Completeness › AL-A14 system jobs under System | D2 |  |
| B. Accuracy › AL-B01 entry time = action time in Asia/Dhaka @primary | D2 |  |
| B. Accuracy › AL-B02 amounts formatted like the rest of the app (৳3,000) | D2 |  |
| B. Accuracy › AL-B03 subject labels readable; links open the record | D2 |  |
| B. Accuracy › AL-B04 Inspect: before/after shown; secrets masked | D2 |  |
| B. Accuracy › AL-B05 IP and user agent recorded | D2 |  |
| B. Accuracy › AL-B06 no edit / delete controls on entries | D2 |  |
| C. Filters, search, paging › AL-C01 module chips sum to All; Finance and Purchase Orders chips exist | D2 |  |
| C. Filters, search, paging › AL-C02 action colour filter puts entries in the right group | D2 |  |
| C. Filters, search, paging › AL-C04 period chips: Today ⊆ 7 Days ⊆ 30 Days ⊆ All Time | D2 |  |
| C. Filters, search, paging › AL-C05 search: product name, Bangla, %; Ctrl+K focuses search | D2 |  |
| C. Filters, search, paging › AL-C06 rows per page vs "Showing"; total = AUDIT LOGGED tile | D2 |  |
| C. Filters, search, paging › AL-C08 Live Stream adds a new entry without reload | D2 |  |
| C. Filters, search, paging › AL-C09 no polling loop while idle (Live Stream off) | D2 |  |
| C. Filters, search, paging › AL-C03 actor filter shows staff names | D2 |  |
| C. Filters, search, paging › AL-C07 combined filters AND | D2 |  |
| D. JSON and Export › AL-D01 JSON button: filtered rows, secrets masked | D2 |  |
| D. JSON and Export › AL-D02 Export Audit Log with a filter: rows = screen, UTF-8, Dhaka time @primary | D2 |  |
| D. JSON and Export › AL-D03 export of all rows (not just the page) | D2 |  |
| E. Permissions › AL-E01 staff access to the Activity Log | D2 |  |
| M. Mobile › AL-M01 tiles, selects and chips reachable @mobile | D2 |  |
| M. Mobile › AL-M02 rows as cards; text ≥ 12 px @mobile | D2 |  |
| M. Mobile › AL-M03 Inspect sheet wraps; Back closes it @mobile | D2 |  |
| M. Mobile › AL-M04 Export / JSON on Android @mobile | D2 |  |
| A. Completeness › AL-A06 stock adjustments of SW INV Tee are logged | D3-portrait |  |
| A. Completeness › AL-A09 delivery charge change logged | D3-portrait |  |
| A. Completeness › AL-A12 Action Center resolve / dismiss logged | D3-portrait |  |
| A. Completeness › AL-A13 sign-in / failed sign-in / sign-out / password change (owner only) | D3-portrait |  |
| A. Completeness › AL-A13b Security & System tile vs security events seen | D3-portrait |  |
| A. Completeness › AL-A15 refused actions create no entry; double click creates one | D3-portrait |  |
| A. Completeness › AL-A01 order created (POS / Social / website) | D3-portrait |  |
| A. Completeness › AL-A02 order edits, payments, cancel, ship, deliver | D3-portrait |  |
| A. Completeness › AL-A03 return / exchange details (BUG-042) | D3-portrait |  |
| A. Completeness › AL-A07 PO and vendor actions | D3-portrait |  |
| A. Completeness › AL-A10 finance money in / out / account (B4-04) | D3-portrait |  |
| A. Completeness › AL-A11 customer create / edit | D3-portrait |  |
| A. Completeness › AL-A14 system jobs under System | D3-portrait |  |
| B. Accuracy › AL-B01 entry time = action time in Asia/Dhaka @primary | D3-portrait |  |
| B. Accuracy › AL-B02 amounts formatted like the rest of the app (৳3,000) | D3-portrait |  |
| B. Accuracy › AL-B03 subject labels readable; links open the record | D3-portrait |  |
| B. Accuracy › AL-B04 Inspect: before/after shown; secrets masked | D3-portrait |  |
| B. Accuracy › AL-B05 IP and user agent recorded | D3-portrait |  |
| B. Accuracy › AL-B06 no edit / delete controls on entries | D3-portrait |  |
| C. Filters, search, paging › AL-C01 module chips sum to All; Finance and Purchase Orders chips exist | D3-portrait |  |
| C. Filters, search, paging › AL-C02 action colour filter puts entries in the right group | D3-portrait |  |
| C. Filters, search, paging › AL-C04 period chips: Today ⊆ 7 Days ⊆ 30 Days ⊆ All Time | D3-portrait |  |
| C. Filters, search, paging › AL-C05 search: product name, Bangla, %; Ctrl+K focuses search | D3-portrait |  |
| C. Filters, search, paging › AL-C06 rows per page vs "Showing"; total = AUDIT LOGGED tile | D3-portrait |  |
| C. Filters, search, paging › AL-C08 Live Stream adds a new entry without reload | D3-portrait |  |
| C. Filters, search, paging › AL-C09 no polling loop while idle (Live Stream off) | D3-portrait |  |
| C. Filters, search, paging › AL-C03 actor filter shows staff names | D3-portrait |  |
| C. Filters, search, paging › AL-C07 combined filters AND | D3-portrait |  |
| D. JSON and Export › AL-D01 JSON button: filtered rows, secrets masked | D3-portrait |  |
| D. JSON and Export › AL-D02 Export Audit Log with a filter: rows = screen, UTF-8, Dhaka time @primary | D3-portrait |  |
| D. JSON and Export › AL-D03 export of all rows (not just the page) | D3-portrait |  |
| E. Permissions › AL-E01 staff access to the Activity Log | D3-portrait |  |
| M. Mobile › AL-M01 tiles, selects and chips reachable @mobile | D3-portrait |  |
| M. Mobile › AL-M02 rows as cards; text ≥ 12 px @mobile | D3-portrait |  |
| M. Mobile › AL-M03 Inspect sheet wraps; Back closes it @mobile | D3-portrait |  |
| M. Mobile › AL-M04 Export / JSON on Android @mobile | D3-portrait |  |
| A. Completeness › AL-A06 stock adjustments of SW INV Tee are logged | D3-landscape |  |
| A. Completeness › AL-A09 delivery charge change logged | D3-landscape |  |
| A. Completeness › AL-A12 Action Center resolve / dismiss logged | D3-landscape |  |
| A. Completeness › AL-A13 sign-in / failed sign-in / sign-out / password change (owner only) | D3-landscape |  |
| A. Completeness › AL-A13b Security & System tile vs security events seen | D3-landscape |  |
| A. Completeness › AL-A15 refused actions create no entry; double click creates one | D3-landscape |  |
| A. Completeness › AL-A01 order created (POS / Social / website) | D3-landscape |  |
| A. Completeness › AL-A02 order edits, payments, cancel, ship, deliver | D3-landscape |  |
| A. Completeness › AL-A03 return / exchange details (BUG-042) | D3-landscape |  |
| A. Completeness › AL-A07 PO and vendor actions | D3-landscape |  |
| A. Completeness › AL-A10 finance money in / out / account (B4-04) | D3-landscape |  |
| A. Completeness › AL-A11 customer create / edit | D3-landscape |  |
| A. Completeness › AL-A14 system jobs under System | D3-landscape |  |
| B. Accuracy › AL-B01 entry time = action time in Asia/Dhaka @primary | D3-landscape |  |
| B. Accuracy › AL-B02 amounts formatted like the rest of the app (৳3,000) | D3-landscape |  |
| B. Accuracy › AL-B03 subject labels readable; links open the record | D3-landscape |  |
| B. Accuracy › AL-B04 Inspect: before/after shown; secrets masked | D3-landscape |  |
| B. Accuracy › AL-B05 IP and user agent recorded | D3-landscape |  |
| B. Accuracy › AL-B06 no edit / delete controls on entries | D3-landscape |  |
| C. Filters, search, paging › AL-C01 module chips sum to All; Finance and Purchase Orders chips exist | D3-landscape |  |
| C. Filters, search, paging › AL-C02 action colour filter puts entries in the right group | D3-landscape |  |
| C. Filters, search, paging › AL-C04 period chips: Today ⊆ 7 Days ⊆ 30 Days ⊆ All Time | D3-landscape |  |
| C. Filters, search, paging › AL-C05 search: product name, Bangla, %; Ctrl+K focuses search | D3-landscape |  |
| C. Filters, search, paging › AL-C06 rows per page vs "Showing"; total = AUDIT LOGGED tile | D3-landscape |  |
| C. Filters, search, paging › AL-C08 Live Stream adds a new entry without reload | D3-landscape |  |
| C. Filters, search, paging › AL-C09 no polling loop while idle (Live Stream off) | D3-landscape |  |
| C. Filters, search, paging › AL-C03 actor filter shows staff names | D3-landscape |  |
| C. Filters, search, paging › AL-C07 combined filters AND | D3-landscape |  |
| D. JSON and Export › AL-D01 JSON button: filtered rows, secrets masked | D3-landscape |  |
| D. JSON and Export › AL-D02 Export Audit Log with a filter: rows = screen, UTF-8, Dhaka time @primary | D3-landscape |  |
| D. JSON and Export › AL-D03 export of all rows (not just the page) | D3-landscape |  |
| E. Permissions › AL-E01 staff access to the Activity Log | D3-landscape |  |
| M. Mobile › AL-M01 tiles, selects and chips reachable @mobile | D3-landscape |  |
| M. Mobile › AL-M02 rows as cards; text ≥ 12 px @mobile | D3-landscape |  |
| M. Mobile › AL-M03 Inspect sheet wraps; Back closes it @mobile | D3-landscape |  |
| M. Mobile › AL-M04 Export / JSON on Android @mobile | D3-landscape |  |
| A. Completeness › AL-A06 stock adjustments of SW INV Tee are logged | M1 |  |
| A. Completeness › AL-A09 delivery charge change logged | M1 |  |
| A. Completeness › AL-A12 Action Center resolve / dismiss logged | M1 |  |
| A. Completeness › AL-A13 sign-in / failed sign-in / sign-out / password change (owner only) | M1 |  |
| A. Completeness › AL-A13b Security & System tile vs security events seen | M1 |  |
| A. Completeness › AL-A15 refused actions create no entry; double click creates one | M1 |  |
| A. Completeness › AL-A01 order created (POS / Social / website) | M1 |  |
| A. Completeness › AL-A02 order edits, payments, cancel, ship, deliver | M1 |  |
| A. Completeness › AL-A03 return / exchange details (BUG-042) | M1 |  |
| A. Completeness › AL-A07 PO and vendor actions | M1 |  |
| A. Completeness › AL-A10 finance money in / out / account (B4-04) | M1 |  |
| A. Completeness › AL-A11 customer create / edit | M1 |  |
| A. Completeness › AL-A14 system jobs under System | M1 |  |
| B. Accuracy › AL-B01 entry time = action time in Asia/Dhaka @primary | M1 |  |
| B. Accuracy › AL-B02 amounts formatted like the rest of the app (৳3,000) | M1 |  |
| B. Accuracy › AL-B03 subject labels readable; links open the record | M1 |  |
| B. Accuracy › AL-B04 Inspect: before/after shown; secrets masked | M1 |  |
| B. Accuracy › AL-B05 IP and user agent recorded | M1 |  |
| B. Accuracy › AL-B06 no edit / delete controls on entries | M1 |  |
| C. Filters, search, paging › AL-C01 module chips sum to All; Finance and Purchase Orders chips exist | M1 |  |
| C. Filters, search, paging › AL-C02 action colour filter puts entries in the right group | M1 |  |
| C. Filters, search, paging › AL-C04 period chips: Today ⊆ 7 Days ⊆ 30 Days ⊆ All Time | M1 |  |
| C. Filters, search, paging › AL-C05 search: product name, Bangla, %; Ctrl+K focuses search | M1 |  |
| C. Filters, search, paging › AL-C06 rows per page vs "Showing"; total = AUDIT LOGGED tile | M1 |  |
| C. Filters, search, paging › AL-C08 Live Stream adds a new entry without reload | M1 |  |
| C. Filters, search, paging › AL-C09 no polling loop while idle (Live Stream off) | M1 |  |
| C. Filters, search, paging › AL-C03 actor filter shows staff names | M1 |  |
| C. Filters, search, paging › AL-C07 combined filters AND | M1 |  |
| D. JSON and Export › AL-D01 JSON button: filtered rows, secrets masked | M1 |  |
| D. JSON and Export › AL-D02 Export Audit Log with a filter: rows = screen, UTF-8, Dhaka time @primary | M1 |  |
| D. JSON and Export › AL-D03 export of all rows (not just the page) | M1 |  |
| E. Permissions › AL-E01 staff access to the Activity Log | M1 |  |
| M. Mobile › AL-M01 tiles, selects and chips reachable @mobile | M1 |  |
| M. Mobile › AL-M02 rows as cards; text ≥ 12 px @mobile | M1 |  |
| M. Mobile › AL-M03 Inspect sheet wraps; Back closes it @mobile | M1 |  |
| M. Mobile › AL-M04 Export / JSON on Android @mobile | M1 |  |
| A. Completeness › AL-A06 stock adjustments of SW INV Tee are logged | M2 |  |
| A. Completeness › AL-A09 delivery charge change logged | M2 |  |
| A. Completeness › AL-A12 Action Center resolve / dismiss logged | M2 |  |
| A. Completeness › AL-A13 sign-in / failed sign-in / sign-out / password change (owner only) | M2 |  |
| A. Completeness › AL-A13b Security & System tile vs security events seen | M2 |  |
| A. Completeness › AL-A15 refused actions create no entry; double click creates one | M2 |  |
| A. Completeness › AL-A01 order created (POS / Social / website) | M2 |  |
| A. Completeness › AL-A02 order edits, payments, cancel, ship, deliver | M2 |  |
| A. Completeness › AL-A03 return / exchange details (BUG-042) | M2 |  |
| A. Completeness › AL-A07 PO and vendor actions | M2 |  |
| A. Completeness › AL-A10 finance money in / out / account (B4-04) | M2 |  |
| A. Completeness › AL-A11 customer create / edit | M2 |  |
| A. Completeness › AL-A14 system jobs under System | M2 |  |
| B. Accuracy › AL-B01 entry time = action time in Asia/Dhaka @primary | M2 |  |
| B. Accuracy › AL-B02 amounts formatted like the rest of the app (৳3,000) | M2 |  |
| B. Accuracy › AL-B03 subject labels readable; links open the record | M2 |  |
| B. Accuracy › AL-B04 Inspect: before/after shown; secrets masked | M2 |  |
| B. Accuracy › AL-B05 IP and user agent recorded | M2 |  |
| B. Accuracy › AL-B06 no edit / delete controls on entries | M2 |  |
| C. Filters, search, paging › AL-C01 module chips sum to All; Finance and Purchase Orders chips exist | M2 |  |
| C. Filters, search, paging › AL-C02 action colour filter puts entries in the right group | M2 |  |
| C. Filters, search, paging › AL-C04 period chips: Today ⊆ 7 Days ⊆ 30 Days ⊆ All Time | M2 |  |
| C. Filters, search, paging › AL-C05 search: product name, Bangla, %; Ctrl+K focuses search | M2 |  |
| C. Filters, search, paging › AL-C06 rows per page vs "Showing"; total = AUDIT LOGGED tile | M2 |  |
| C. Filters, search, paging › AL-C08 Live Stream adds a new entry without reload | M2 |  |
| C. Filters, search, paging › AL-C09 no polling loop while idle (Live Stream off) | M2 |  |
| C. Filters, search, paging › AL-C03 actor filter shows staff names | M2 |  |
| C. Filters, search, paging › AL-C07 combined filters AND | M2 |  |
| D. JSON and Export › AL-D01 JSON button: filtered rows, secrets masked | M2 |  |
| D. JSON and Export › AL-D02 Export Audit Log with a filter: rows = screen, UTF-8, Dhaka time @primary | M2 |  |
| D. JSON and Export › AL-D03 export of all rows (not just the page) | M2 |  |
| E. Permissions › AL-E01 staff access to the Activity Log | M2 |  |
| M. Mobile › AL-M01 tiles, selects and chips reachable @mobile | M2 |  |
| M. Mobile › AL-M02 rows as cards; text ≥ 12 px @mobile | M2 |  |
| M. Mobile › AL-M03 Inspect sheet wraps; Back closes it @mobile | M2 |  |
| M. Mobile › AL-M04 Export / JSON on Android @mobile | M2 |  |
| A. Completeness › AL-A06 stock adjustments of SW INV Tee are logged | M3 |  |
| A. Completeness › AL-A09 delivery charge change logged | M3 |  |
| A. Completeness › AL-A12 Action Center resolve / dismiss logged | M3 |  |
| A. Completeness › AL-A13 sign-in / failed sign-in / sign-out / password change (owner only) | M3 |  |
| A. Completeness › AL-A13b Security & System tile vs security events seen | M3 |  |
| A. Completeness › AL-A15 refused actions create no entry; double click creates one | M3 |  |
| A. Completeness › AL-A01 order created (POS / Social / website) | M3 |  |
| A. Completeness › AL-A02 order edits, payments, cancel, ship, deliver | M3 |  |
| A. Completeness › AL-A03 return / exchange details (BUG-042) | M3 |  |
| A. Completeness › AL-A07 PO and vendor actions | M3 |  |
| A. Completeness › AL-A10 finance money in / out / account (B4-04) | M3 |  |
| A. Completeness › AL-A11 customer create / edit | M3 |  |
| A. Completeness › AL-A14 system jobs under System | M3 |  |
| B. Accuracy › AL-B01 entry time = action time in Asia/Dhaka @primary | M3 |  |
| B. Accuracy › AL-B02 amounts formatted like the rest of the app (৳3,000) | M3 |  |
| B. Accuracy › AL-B03 subject labels readable; links open the record | M3 |  |
| B. Accuracy › AL-B04 Inspect: before/after shown; secrets masked | M3 |  |
| B. Accuracy › AL-B05 IP and user agent recorded | M3 |  |
| B. Accuracy › AL-B06 no edit / delete controls on entries | M3 |  |
| C. Filters, search, paging › AL-C01 module chips sum to All; Finance and Purchase Orders chips exist | M3 |  |
| C. Filters, search, paging › AL-C02 action colour filter puts entries in the right group | M3 |  |
| C. Filters, search, paging › AL-C04 period chips: Today ⊆ 7 Days ⊆ 30 Days ⊆ All Time | M3 |  |
| C. Filters, search, paging › AL-C05 search: product name, Bangla, %; Ctrl+K focuses search | M3 |  |
| C. Filters, search, paging › AL-C06 rows per page vs "Showing"; total = AUDIT LOGGED tile | M3 |  |
| C. Filters, search, paging › AL-C08 Live Stream adds a new entry without reload | M3 |  |
| C. Filters, search, paging › AL-C09 no polling loop while idle (Live Stream off) | M3 |  |
| C. Filters, search, paging › AL-C03 actor filter shows staff names | M3 |  |
| C. Filters, search, paging › AL-C07 combined filters AND | M3 |  |
| D. JSON and Export › AL-D01 JSON button: filtered rows, secrets masked | M3 |  |
| D. JSON and Export › AL-D02 Export Audit Log with a filter: rows = screen, UTF-8, Dhaka time @primary | M3 |  |
| D. JSON and Export › AL-D03 export of all rows (not just the page) | M3 |  |
| E. Permissions › AL-E01 staff access to the Activity Log | M3 |  |
| M. Mobile › AL-M01 tiles, selects and chips reachable @mobile | M3 |  |
| M. Mobile › AL-M02 rows as cards; text ≥ 12 px @mobile | M3 |  |
| M. Mobile › AL-M03 Inspect sheet wraps; Back closes it @mobile | M3 |  |
| M. Mobile › AL-M04 Export / JSON on Android @mobile | M3 |  |

## Data created

None.
