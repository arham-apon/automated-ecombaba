# 05 · Action Center: ultimate test plan

**Scope:** `/admin/action-center`

**What is on the page:**
- KPI tiles: Active Items 11, Critical & High 11, Inventory Stock Alerts 10, Order Queue Attention 1
- status tabs OPEN / RESOLVED / DISMISSED / ALL; severity select (All / Critical / High / Medium / Low)
- rows per page 20 / 50 / 100, pager
- each alert card: severity, "OBSERVED", title, detected date, product, SKU, store, available, threshold
- card buttons: **Why am I seeing this?**, **Receive Stock**, **View Product**, **Resolve**, **Dismiss**; order alerts have **Fulfill Orders**

**Linked screens:**
- Dashboard "N items need attention" and "View action center"
- the Notifications bell (B1-02 fake alerts)
- Inventory / Flow alerts
- Orders "Needs attention"

## Known bugs to re-test
| ID | Short |
|---|---|
| P5-05 | Dashboard "19 items need attention" → empty Action Center (changed: now has items) |
| B4-11 | Dashboard 17 vs Action Center 11; low stock 11 vs 10 vs 7 + 3 |
| B1-02 | Notifications bell shows made-up alerts |
| frontend §26 | 31 filled pink buttons; "high" and "critical" look alike; mobile tabs cut off |

---

## A. What generates an alert (data rules)

| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| AC-A01 | P1 | For each alert, check its numbers against Inventory (available, threshold) | Exact | Stale numbers |
| AC-A02 | P1 | Make a product low: sell `SW INV Tee` to 4 (threshold 5) | A "Low Stock" alert appears within the refresh time (record it) | No alert / duplicate alerts |
| AC-A03 | P1 | Make it out of stock (0) | Severity rises to Critical; the Low alert is replaced, not duplicated | Two alerts for one product |
| AC-A04 | P1 | Receive stock above the threshold | Alert auto-resolves (or stays Open with the new number; record) | Alert stays saying "0 available" |
| AC-A05 | P1 | Order queue: a Confirmed order older than 4 h ("Confirmed but not shipped") | Order alert with a count; **Fulfill Orders** opens Orders filtered to those orders | Opens an unfiltered list |
| AC-A06 | P1 | Reserved > physical (over-reserved) | Alert (if the type exists) | — |
| AC-A07 | P2 | Variant product low on one variant | Alert names the variant SKU | Names only the parent |
| AC-A08 | P2 | Archived / inactive product low | Rule stated (no alert expected) | Alerts for archived items |
| AC-A09 | P2 | Abandoned-checkout and demand signals (subtitle promises "high-intent abandonments, stock demand signals") | Shown when data exists, or the subtitle is removed | Promise with no feature |

## B. Counts and links

| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| AC-B01 | P1 | Tiles vs the list: Active 11 = cards in OPEN; Critical & High = cards with those severities; Inventory 10 + Order 1 = 11 | Exact | Tile ≠ list |
| AC-B02 | P1 | Dashboard "N items need attention" vs Action Center Active; Dashboard Low stock vs Inventory alerts; sidebar badge (if any) | Same numbers or explained | B4-11 |
| AC-B03 | P1 | Notifications bell items vs Action Center items | The bell shows real alerts only (B1-02) | Fake items |
| AC-B04 | P1 | OPEN / RESOLVED / DISMISSED / ALL tabs: counts add up (ALL = O + R + D) | Exact | — |
| AC-B05 | P1 | Severity filter combined with the status tab; rows per page; pager | Correct | — |

## C. Actions

| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| AC-C01 | P1 | **Why am I seeing this?** | Explains the rule with real numbers (available 2 ≤ threshold 5) | Generic text |
| AC-C02 | P1 | **Receive Stock** | Opens Receive with product and store pre-selected | Wrong product |
| AC-C03 | P1 | **View Product** | Opens the right product page | — |
| AC-C04 | P1 | **Resolve** (SW product only): confirmation? appears in RESOLVED with who / when; Activity Log | Logged; counts drop by 1 everywhere | Not logged |
| AC-C05 | P1 | **Dismiss**: confirmation; DISMISSED tab; does it come back if the condition worsens (Low → Out)? | Re-opens on a new condition | Hidden forever |
| AC-C06 | P1 | Resolve while the condition is still true (still low) | Rule stated (re-raise on the next check?) | Disappears while still low |
| AC-C07 | P1 | Double-click Resolve / Dismiss; two tabs resolving the same alert | One action, no error | — |
| AC-C08 | P2 | Undo / Reopen a resolved or dismissed alert (if offered) | Works and is logged | — |
| AC-C09 | P2 | Fulfill Orders → ship from there (desktop) → alert count drops | Yes | — |

## D. Permissions
- A staff account sees alerts? Can it resolve or dismiss? Each action is logged with the staff name.

## M. Mobile (run M-common, plus)
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| AC-M01 | P1 | 375 px: KPI tiles (frontend: 4 screens of scrolling before the first alert) | Compact tiles; first alert visible on screen 1–2 | — |
| AC-M02 | P1 | Status tabs OPEN / RESOLVED / DISMISSED / ALL all tappable | Yes | Cut off on the right (frontend) |
| AC-M03 | P1 | Five buttons per card on a phone: wrap, each ≥ 32 px, Dismiss clearly separate from Receive / Resolve | No accidental Dismiss | Buttons overlap |
| AC-M04 | P1 | Resolve / Dismiss confirmation sheet; Android Back closes it | Yes | Leaves the page (M1-08) |
| AC-M05 | P2 | Long product names and SKUs wrap | Yes | — |

## Exit criteria
Every real problem raises exactly one alert. Counts agree with the Dashboard, the bell and Inventory. Every action is logged and reversible, or clearly confirmed.
