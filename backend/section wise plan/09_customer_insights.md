# 09 · Customer Insights (Customer Intelligence): ultimate test plan

**Scope:** `/admin/journeys` (plan: `customer_journey` enabled since 21 Nov). **Tabs** (`?tab=` in the URL):

| Tab | What it shows today |
|---|---|
| Today | Checkout recovery ("Live · 5 sec"), period Today / 7 / 30 days, Revenue pulse: ORDERS PLACED, PLACED VALUE, DELIVERED FROM COHORT |
| Action Inbox | Overdue confirmations; cases need order-management permission |
| Fulfillment | Placed / Confirmed / Dispatched / Delivered counts; delivery realisation "Not mature, requires a 7-day cohort" |
| Products | Product view → cart progression (storefront events) |
| Live | Active now, Paid social, auto-refresh every 5 s, Refresh now |
| Acquisition | Last / First observed session touch; website ERP orders; checkout-linked; source attributed; coverage |
| Journey | Session funnel: viewed → cart → checkout → order; "Inspect drop-off" |
| Segments | High value 4, New 12, Repeat 8, Frequent 1, At risk 0… ("click a segment to see who") |
| Customers | Search known customers / leads / visitors; chips All / Visitors / With orders; rows 20 / 50 / 100 |

Also on the page:
- **Order Journey Lineage Tracer** ("ORD-" input, **Trace order**, QUICK SAMPLES #101 #102 #103)
- the Dashboard "Checkout recovery" box and "Open customer intelligence" from the order window / customer drawer

Server calls: `journeys/checkout-leads`, `intelligence/today`, `intelligence/recovery`, `overview`, `live`, `search-intelligence`, …

## Known bugs to re-test
| ID | Short |
|---|---|
| P1-08 | Recent orders missing (fixed 22 Nov) |
| B2-15 | Dashboard polls checkout-leads with 403 forever (fixed now that the plan is enabled; re-check the 5 s polling cost) |
| L1-02 | Placed value ৳1,259.96 (5 orders) vs Dashboard ৳1,159.96 (4): the future-dated order counted by creation time |
| L1-13 | Fake QUICK SAMPLES #101 – #103 |
| frontend §37 | Error overload, 9 tabs, "Trace order" looks disabled, live badge on an error panel |

## Observations from 22 Nov to confirm during the run
- **Customers tab:** "With orders · 0 journeys · No journeys found", although 30 customers with orders exist on the Customers page.
- **Fulfillment:** Placed 5 / Confirmed 5 / Dispatched 3 / Delivered 3. The 2 Social orders are not dispatched (and cannot be from a phone, L1-01).

---

## A. Numbers (each must reconcile)
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| CI-A01 | P1 | Today: Orders placed, Placed value, Delivered from cohort vs Orders (by order date and by creation), Dashboard, Reports (same period) | One date rule; the page states its rule ("placement cohort") | L1-02 |
| CI-A02 | P1 | 7 / 30 days: the same comparison; cancelled orders excluded from placed value | — | — |
| CI-A03 | P1 | Fulfillment funnel counts = Orders by status in the cohort; percentages ≤ 100% | — | — |
| CI-A04 | P1 | Segments: open each one and recount the members from the Customers page / orders (High value band, New = 1 order in the last 30 days, Repeat ≥ 2, Frequent ≥ 4 and recent, At risk) | Members match the stated rule; one customer can be in several segments only if the rules allow | Wrong members |
| CI-A05 | P1 | Customers tab: "With orders" lists customers who have orders | Not "0 journeys" | Empty (observation) |
| CI-A06 | P1 | Customer evidence trail (open a customer): orders, payments, returns, dues = Customers page | Exact | — |
| CI-A07 | P2 | Acquisition / Journey / Products tabs with no storefront: honest empty states ("No qualifying data", "—%"), never fake zeros or NaN | As the page promises | — |
| CI-A08 | P2 | Rounding and currency formatting the same as the rest of the app | — | — |

## B. Checkout recovery and Action Inbox
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| CI-B01 | P1 | With a storefront (if enabled): start a checkout with a phone, abandon it → appears in Checkout recovery within N seconds with phone and cart value | Lead listed once | — |
| CI-B02 | P1 | Recover it: create the order from the lead → the lead disappears; attribution recorded | — | — |
| CI-B03 | P1 | Action Inbox: a Pending (unconfirmed) order older than the SLA → listed; create a case; close it | Case flow works; needs the right permission | — |
| CI-B04 | P1 | Staff without order-management permission: "Create case" hidden or refused clearly | — | — |
| CI-B05 | P2 | Contact actions (call / WhatsApp / SMS buttons, if any): **do not send**; only check that they open the dialler or app with the right number | — | Message sent automatically |

## C. Live tab and polling
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| CI-C01 | P1 | Live tab: auto-refresh every 5 s **only while visible**; switch tab or minimise → requests stop | Stops when hidden | Polling in the background forever |
| CI-C02 | P1 | Network count over 60 s on Today, Live and the Dashboard (checkout-leads every 5 s) | Reasonable; no request storm on sign-in (the earlier burst of 25) | — |
| CI-C03 | P2 | "Refresh now" | Single request | — |
| CI-C04 | P2 | Active now / Paid social when a storefront session exists (if possible) | Plausible numbers | — |

## D. Lineage tracer
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| CI-D01 | P1 | Trace a real POS order, a Social order, a returned order, an unknown number, an empty input, `%`, `<b>` | Real orders traced (or "no touchpoints: POS / manual order"); unknown → clear not-found | Button looks disabled; crash |
| CI-D02 | P1 | QUICK SAMPLES #101 / #102 / #103 | Replaced by real recent orders, or removed (L1-13) | — |

## E. Filters, URL, privacy
| ID | Pri | Steps | Expected |
|---|---|---|---|
| CI-E01 | P1 | Period chips per tab; tab and filters in the URL (`?tab=`); Back / Forward; reload | State kept |
| CI-E02 | P1 | Customer search: name, phone (`+880` and `01…` forms), email, visitor id | Correct matches; phones masked for roles without permission |
| CI-E03 | P1 | Visitor identity stays anonymous until linked (as the page says); no personal data of anonymous visitors shown | — |
| CI-E04 | P2 | Rows 20 / 50 / 100 and pager on Customers | — |

## F. Permissions
- A staff account: which tabs? Are phone numbers visible? Can it create cases?
- API responses contain only this tenant's customers.

## M. Mobile (run M-common, plus)
| ID | Pri | Steps | Expected | Bug if (desktop OK, mobile fails) |
|---|---|---|---|---|
| CI-M01 | P1 | 375 px: the 9-tab strip | All tabs reachable (scroll hint or a select) | Tabs hidden off-screen (M1-09 pattern) |
| CI-M02 | P1 | Lineage tracer input + Trace order button on a phone | Usable; button looks active | — |
| CI-M03 | P1 | Segment cards and customer evidence trail as readable cards | — | Wide tables |
| CI-M04 | P1 | Live tab on a phone in the background (screen off / app switch) | Polling stops (battery) | Keeps polling |
| CI-M05 | P1 | Checkout-recovery call button opens the phone dialler with the number | Yes | — |
| CI-M06 | P2 | Funnel / charts readable; tooltips on tap | — | — |
| CI-M07 | P2 | Android Back between tabs | Returns to the previous tab or leaves predictably | — |

## Exit criteria
Every number is reproducible from the orders and customers data with the page's stated rule. Segments contain the right people. Live polling stops when hidden. No fake samples. Mobile reaches every tab.
