# 04 · Delivery Charge: ultimate test plan

**Scope:** `/admin/delivery-charge` ("Delivery Charge & Rate Registry")

**What is on the page:**
- Inside Dhaka and Outside Dhaka number inputs
- presets ৳60 / 70 / 80 / 100 / 110 / 120 / 130 / 150
- **Save Schedule**, **Reset Defaults**
- tiles: INSIDE DHAKA ৳80, OUTSIDE DHAKA ৳80, REGIONAL SPREAD +৳0, **COURIERS ACTIVE 3 Partners (Pathao · Steadfast · RedX)**
- the rate document "DOC-RATE-2026" with zones ZONE-DHK-01 / ZONE-NAT-02
- an Integrations link
- server: `GET /api/v1/admin/delivery-charges` → `{inside_dhaka: 80, outside_dhaka: 80}`

**Where the rates should act:**
- Social order "Transport cost" (default by district?)
- website checkout
- POS transport
- Edit Order delivery
- courier dispatch
- Finance (B2-08: delivery inside Gross Sales)
- Reports (delivery counted or not)

**The owner must OK every save** (this is a live setting). Always restore **80 / 80** at the end.

## Known issues to keep in mind
| ID | Short |
|---|---|
| BUG-016 | "Shipping charge must be greater than zero" appears only on the last step (Social) |
| BUG-022 | Decimal transport rounded to whole taka |
| B2-08 | Delivery counted inside Gross Sales |
| B2-10 / B2-11 | Courier status / COD counts wrong in Finance |
| frontend §25 | Repeated subtitles, nested card |

---

## A. Read and display
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| DC-A01 | P1 | Page values vs API values | Equal | — |
| DC-A02 | P1 | Tile "COURIERS ACTIVE 3 Partners" vs Settings > Integrations (Pathao enabled on the plan but not connected; Steadfast / RedX "not enabled") | Shows real status ("0 connected") | **Claims 3 active partners** (same family as B2-10) |
| DC-A03 | P2 | "All 63 Districts" text vs the district list used in Social (Dhaka, Chattogram, Sylhet, Rajshahi, Khulna, Other) | Consistent district model | — |
| DC-A04 | P2 | "Active at Checkout" badge: is there a storefront? | Accurate wording | — |

## B. Validation (do not save the valid ones until DC-C)
| ID | Pri | Steps | Expected |
|---|---|---|---|
| DC-B01 | P1 | Inside: empty, 0, −10, `abc`, 0.5, 80.555, 1e3, 99999, 10^17 | Negative / text refused; 0 allowed only if "free delivery" is intended; decimals to 2 places (or whole taka, stated); huge refused without a raw SQL error |
| DC-B02 | P1 | Outside lower than Inside | Allowed or warned (stated) |
| DC-B03 | P1 | Click each preset; then type; then preset again | The value shown in the field and on the tile updates; Save sends the shown value |
| DC-B04 | P1 | Leave the page with unsaved changes; Reset Defaults (what are the defaults?) | Warns before losing changes; Reset asks for confirmation and shows the defaults |
| DC-B05 | P1 | Double-click Save Schedule | One save, one log entry |

## C. Save and its effect (owner's OK; restore 80 / 80 afterwards)
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| DC-C01 | P1 | Set Inside 70, Outside 120; save; reload; API | Saved; tiles "REGIONAL SPREAD +৳50" | Old value after reload |
| DC-C02 | P1 | New Social Order, District Dhaka → transport default? District Khulna → ? | Defaults to 70 / 120 (or the page says rates apply only to website / courier) | Rates ignored in Social with no explanation |
| DC-C03 | P1 | Social order already in a cart when the rate changes (two tabs) | Rule stated; displayed = saved | — |
| DC-C04 | P1 | Existing orders after the change | Unchanged (snapshot) | Old orders re-priced |
| DC-C05 | P1 | Edit Order: change district Dhaka → Khulna | Delivery recalculated or kept, with a clear rule | — |
| DC-C06 | P1 | Website checkout (if a storefront exists): Inside / Outside options shown with new prices | Same values | — |
| DC-C07 | P1 | Activity Log entry for the change (before / after) | Logged | Not logged |
| DC-C08 | P1 | Finance / Reports: delivery charges listed separately or inside sales (B2-08); Reports "Courier fees" | Rule consistent | — |
| DC-C09 | P1 | Restore 80 / 80, verify via the API | Restored | — |

## D. Permissions
| ID | Pri | Steps | Expected |
|---|---|---|---|
| DC-D01 | P1 | Staff account: can view? can save? | Only managers / admins save |
| DC-D02 | P2 | Two admins saving at once | Last write wins with a message, or a conflict warning |

## M. Mobile (run M-common, plus)
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| DC-M01 | P1 | 375 px: tiles, rate document, inputs, preset chips (8 chips) all reachable | Chips wrap or scroll with a hint | Presets cut off (like M1-09) |
| DC-M02 | P1 | Numeric keypad for the inputs; Save Schedule reachable above the bottom nav | Yes | — |
| DC-M03 | P2 | Long zone descriptions wrap without overflow | Yes | — |

## Exit criteria
Saved rates are used wherever the page claims (or the page states where they apply). Old orders are never changed. Every change is logged and restorable.
