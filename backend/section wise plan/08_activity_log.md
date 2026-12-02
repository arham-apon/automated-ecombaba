# 08 · Activity Log: ultimate test plan

**Scope:** `/admin/activity` ("See who changed sensitive business data, what changed and when")

**What is on the page today:**

| Part | Contents |
|---|---|
| Header buttons | Live Stream, Refresh, JSON, Export Audit Log |
| Tiles | AUDIT LOGGED 168, TODAY'S MUTATIONS 13, FINANCIAL & STOCK 35, SECURITY & SYSTEM 0 |
| Search | ⌘K |
| Action filter | All / Creations & Approvals (Green) / Updates & Pricing (Blue) / Stock Adjustments (Amber) / Deletions & Refunds (Red) |
| Actor filter | All / 🤖 System Automated Only / 👤 Utsho |
| Period | All Time / Today / Yesterday / 7 / 30 Days |
| Module chips | All 168, Employees, Payments, Inventory, Orders, Products, Returns, Risk Review, Stores. **No Finance or Purchase Orders chip**, although finance and PO entries exist |
| Rows and paging | Rows 20 / 50 / 100 / 250; "Showing 1–40 of 168" |
| Per row | subject link ("Order #1019", "Financemovement #35", "Return #150"), **Inspect** |

## Known bugs to re-test
| ID | Short |
|---|---|
| TJB-06 | Missing actions / late entries (partly fixed: ship, deliver, cancel now logged) |
| T3-09 | POs, categories, barcodes not logged (POs fixed; categories / barcodes / vendors?) |
| P5-03 | Product create, price change, promotions not logged |
| BUG-042 | Return entries lack amount / items / reason |
| B4-04 | Finance account creation not logged |
| frontend §34 | "Rows 20" vs "Showing 1–40"; tiny text; clickable cells without semantics |

---

## A. Completeness: every action must create exactly one entry
Do each action (SW data), then find its entry. Record: present? time correct (Asia/Dhaka)? actor? module? before → after values? link works?

| ID | Pri | Action | Expected entry |
|---|---|---|---|
| AL-A01 | P1 | Order created: POS, Social, website | "Created POS / SOCIAL order …" |
| AL-A02 | P1 | Order edited (each field), payment collected, cancelled, shipped, delivered, refused delivery | One each, with before / after for edits |
| AL-A03 | P1 | Return, exchange (amount, items, reason, BUG-042) | Details present |
| AL-A04 | P1 | Product create, edit name / price / cost / category / status, delete / archive | P5-03 |
| AL-A05 | P1 | Category add / edit / delete; barcode edit; label print (optional) | T3-09 |
| AL-A06 | P1 | Stock receive, adjust, purge, disposition, transfer steps | — |
| AL-A07 | P1 | PO create / confirm / receive / edit draft / delete draft; vendor create / edit / rename | — |
| AL-A08 | P1 | Promotion create / edit / pause / activate | — |
| AL-A09 | P1 | Delivery charge change; brand / store / employee changes; integration settings | — |
| AL-A10 | P1 | Finance: money in / out, transfer, void, add account (B4-04) | — |
| AL-A11 | P1 | Customer create / edit | — |
| AL-A12 | P1 | Action Center resolve / dismiss | — |
| AL-A13 | P1 | Security: sign-in, failed sign-in, sign-out (by the owner), password change, new device; the SECURITY & SYSTEM tile counts them | Tile not 0 when such events happen |
| AL-A14 | P2 | System jobs (cron, auto-resolve, sync) under "🤖 System" | — |
| AL-A15 | P1 | Failed / refused actions (validation errors) create **no** entry; a double click creates **one** | — |

## B. Accuracy
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| AL-B01 | P1 | Time of each entry vs the time of the action (seconds), Asia/Dhaka, around midnight | Correct day | UTC day |
| AL-B02 | P1 | Amounts in descriptions ("৳3000.00") formatted like the rest of the app (৳3,000) | Consistent | — |
| AL-B03 | P1 | Subject labels readable: "Financemovement #35" → "Finance movement VCH-…"; links open the right record | Readable; working links | Raw class names |
| AL-B04 | P1 | **Inspect / View Change**: before / after JSON correct; sensitive fields (tokens, passwords, API keys) **masked** | Masked | Secrets shown |
| AL-B05 | P1 | IP address and user agent recorded (fields exist); shown only to admins | — | — |
| AL-B06 | P2 | Entries cannot be edited or deleted from the UI or API (immutable, as the tile says) | — | — |

## C. Filters, search, paging
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| AL-C01 | P1 | Module chips: counts sum to All; **Finance and Purchase Orders chips missing** | All modules present | Finance entries reachable only via All |
| AL-C02 | P1 | Action-colour filter: each entry in the right group (a refund under Red, a price change under Blue) | — | — |
| AL-C03 | P1 | Actor filter: Utsho / System; with a staff account, the staff name appears | — | — |
| AL-C04 | P1 | Period: Today / Yesterday / 7 / 30 / All, and their edges at midnight | — | — |
| AL-C05 | P1 | Search: order number, product name, employee, voucher, Bangla, `%`; ⌘K / Ctrl+K focuses the search | — | — |
| AL-C06 | P1 | Rows 20 / 50 / 100 / 250 vs "Showing 1–40" (frontend); pager to the last page; total = AUDIT LOGGED tile | Consistent | — |
| AL-C07 | P1 | Combined filters (module + action + actor + period + search) | AND logic; empty state | — |
| AL-C08 | P2 | Live Stream: a new action appears without reload; pause / resume | — | — |
| AL-C09 | P2 | Refresh button; no polling loop | — | — |

## D. JSON and Export
| ID | Pri | Steps | Expected |
|---|---|---|---|
| AL-D01 | P1 | **JSON**: what does it show or download? Same rows as the filtered view? | Filtered; secrets masked |
| AL-D02 | P1 | **Export Audit Log** with filters (save to `latest/exports/`) | Rows = screen; UTF-8; Dhaka times; formula injection safe |
| AL-D03 | P2 | Export of 168+ rows: all rows, not just the page | — |

## E. Permissions
- A staff account: can it open the Activity Log? It should see only what its role allows.
- No way to hide one's own entries.

## M. Mobile (run M-common, plus)
| ID | Pri | Steps | Expected | Bug if (desktop OK, mobile fails) |
|---|---|---|---|---|
| AL-M01 | P1 | 375 px: tiles, filters (3 selects + 9 module chips + 5 period chips) reachable; chips scroll with a hint or wrap | — | Chips hidden (M1-09 pattern) |
| AL-M02 | P1 | Rows as cards: time, actor, description, module, Inspect | Readable; 10.5 px text enlarged | — |
| AL-M03 | P1 | Inspect sheet on a phone: JSON wraps; Back closes it (M1-08) | — | — |
| AL-M04 | P2 | Export / JSON on Android | File saved | — |

## Exit criteria
Every business action from every other section's test run has exactly one correct entry. The filters reach every module. No secrets are exposed. Export = screen.
