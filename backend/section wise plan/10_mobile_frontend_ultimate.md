# 10 · Mobile frontend: ultimate test plan ("if this passes, mobile is clean")

**Goal:** every page, sheet, dialog, form and flow of the admin works on a phone as well as it does on desktop. Nothing is hidden, squeezed, covered, cut off, unreachable, slow or confusing. **If every P1 and P2 test here passes, the mobile version is clean.**

**Basis:**
- A full mobile survey on 22 Nov 2026 (Android emulation, Pixel 8, Chrome, 375 × 812, touch) of 40 pages, measured by script (sideways overflow, tables wider than the screen, controls under 32 px, controls covered by other elements, squeezed inputs, clipped text, text under 12 px, duplicate h1, page titles).
- The earlier mobile bugs: `mobile_1.md` M1-01 … M1-15, `locked_1.md` L1-01, L1-05.
- `frontend_issues.md` mobile notes.

**Results file:** `latest/bugs/mobile_frontend_1.md` (IDs `MF-01 …`), with a screenshot per bug at 375 px and the same step at 1440 px for comparison.

---

## 0. Devices and how to test

| Code | Device / emulation | Must pass |
|---|---|---|
| A1 | Android phone 375 × 812, Chrome, touch (Pixel 8 preset) | **all tests** |
| A2 | Small Android 320 × 640 | all P1 |
| A3 | Large Android 430 × 932 | all P1 |
| A4 | Android landscape 812 × 375 | section L |
| T1 | Tablet portrait 768 × 1024, landscape 1024 × 768 | sections B, C, E |
| R1 | A **real** Android phone (Chrome) on mobile data | section R (once, with the owner) |
| I1 | iPhone Safari (if available) | section R |

**Tools:**
- Chrome DevTools device mode: touch on, throttling **off** unless the test says so.
- A tape-measure script for overflow, tap size and covered controls (the same checks as the 22 Nov survey).
- Screenshots at 100%.

**Pass rule for every page ("M-common", run on every page in section C):**

| # | Check | Pass when |
|---|---|---|
| 1 | Sideways scroll | `document.scrollWidth = innerWidth`; nothing outside the screen except inside a scroll box that **shows** it scrolls (fade or shadow edge, or a "swipe" hint) |
| 2 | Tables | Turned into cards, **or** a horizontal scroller with a **sticky first column** (row name always visible) and the row's main action reachable without swiping away from the name |
| 3 | Tap targets | Every button / link / input / chip ≥ **44 × 44 px** (Android guideline 48 dp; 32 px is the hard minimum), with ≥ 8 px between neighbours |
| 4 | Nothing covers anything | For every control, `elementFromPoint(centre)` is the control itself. No result lists under other sections, no sticky bars over inputs, and the bottom nav never covers the last control |
| 5 | Inputs | Full-width (≥ 60% of the screen); numeric fields open the number keypad (`inputmode="decimal"` / `numeric`, `type=tel` for phones); email `type=email`; autocomplete hints set |
| 6 | Text | Body ≥ 14 px, labels ≥ 12 px; nothing clipped mid-word without an ellipsis **and** a way to see the full text; Bangla renders without clipping |
| 7 | Sheets / dialogs | Fit the screen; scroll inside; a sticky footer with the primary action; close × ≥ 44 px; **Android Back closes the sheet, not the page**; focus moves into the sheet and returns after closing |
| 8 | Keyboard | When the keyboard opens, the focused field and its submit button stay visible; nothing jumps (layout shift) |
| 9 | Headings / titles | Exactly **one** h1 per page; the browser tab title names the page (never "eComBaba Admin — Storefront") |
| 10 | State | Filters, tab and page in the URL survive reload, rotation and Back |
| 11 | Performance | First content < 2.5 s on 4G-like throttling; no layout shift > 0.1; no polling while the page is hidden |
| 12 | Empty / error / loading | Clear states; never "0" or "−1 exceeds stock" flashed before the data loads |

---

## A. App shell (every page)

| ID | Pri | Test | Pass when | Evidence from 22 Nov |
|---|---|---|---|---|
| MF-A01 | P1 | Top bar: back arrow, page title, avatar; height 48 px | Title not clipped; back goes to the logical parent page | — |
| MF-A02 | P1 | Bottom nav (Home, Orders, Create, Customers, More): 56 px high, fixed at the bottom | Labels not clipped ("Custom…" is clipped today); active item marked; never covers page content (page has bottom padding ≥ nav height + safe area) | Pager "Prev / Next" on Products and the row checkbox on Orders were under the nav when scrolled to the bottom; Studio "Use template", Inventory report filter and Customer Insights period chips were covered by nav items |
| MF-A03 | P1 | **Create** sheet: New Order, New Customer, New Product, Stock Transfer, Add Stock, Process Return | Each opens the right screen **on mobile** (New Product: B1-05); Back closes the sheet | Back left the page (went to the previous page) |
| MF-A04 | P1 | **More** page: every link (sections, settings); descriptions readable | No clipped descriptions ("Review return, excha…") or they wrap | Descriptions clipped |
| MF-A05 | P1 | Global search (Ctrl+K equivalent): how is it opened on a phone? | A search icon in the top bar; results usable; B4-03 (finds nothing) fixed | — |
| MF-A06 | P1 | Notifications bell, Account menu, branch switcher on a phone | Each reachable from the top bar or More; menus fit and close with Back | — |
| MF-A07 | P1 | "Active Branches is at 100% (1/1) · View plan & usage" banner | Not shown on every page (L1-12); if shown, dismissible and never pushes the main action below the fold | On every page surveyed |
| MF-A08 | P1 | Exactly one h1 per page | One | **Two or more h1 on 20 of 40 pages** (e.g. Products 4: "Products ×3, Products · 19"; Returns 4; Inventory 4; Customers 3) |
| MF-A09 | P1 | Browser tab title | Page name | "eComBaba Admin — Storefront" on POS 2, Reports hub, Studio, Employees, Plan & Usage, External accounts; "Products" on a product page; "Admin" on Lookup / More |
| MF-A10 | P1 | Sign-in page on a phone (owner signs in): fields full-width, the password eye toggle, "Keep me signed in" ≥ 44 px, keyboard does not cover Sign in | Usable | Placeholders "admin@hajjmart.local" / "ChangeMe123!" (frontend §0.2) |
| MF-A11 | P2 | Safe areas (notch, gesture bar): content not under the status bar or the gesture bar | Padding respects `env(safe-area-inset-*)` | — |
| MF-A12 | P2 | Pull-to-refresh / browser reload keeps the page and its filters | Yes | — |
| MF-A13 | P2 | Install as an app (PWA / home-screen icon, if offered): icon, name, splash, standalone mode | Correct brand (no "HajjMart") | — |
| MF-A14 | P1 | **Android Back everywhere:** for each sheet / dialog / drawer / menu in this file, Back closes it first; Back on a page goes to the previous page; never exits the app unexpectedly | All | M1-08: PO memo, Finance detail sheet, Create sheet all left the page |

## B. Universal components

| ID | Pri | Component | Pass when | Evidence / known |
|---|---|---|---|---|
| MF-B01 | P1 | **Tables → cards** | Every data table is either cards or a scroller with a sticky first column, the row action visible, and a visible scroll hint | Wider than the screen: PO list **1,404 px**, Orders report **1,245**, Inventory Flow **1,140**, Customers report **850**, Inventory report **802**, Finance Courier COD **801**, PO line table **780**, Sales daily ledger **664**, Geography **651**, Receiving memo **900** (M1-06 / M1-07) |
| MF-B02 | P1 | **Chip / tab strips** | All options tappable without a hidden swipe, or a visible "more" / fade edge | Finance periods (M1-09); Customer Insights 9 tabs; Activity Log 9 module chips + 5 periods; Action Center status tabs (frontend) |
| MF-B03 | P1 | **Dropdown / result lists** (product finders, vendor finder, customer search, coupon) | The list sits on top (z-index), fully visible, tappable, closes on Back | M1-01: PO product result under the memo (blocks creating a PO) |
| MF-B04 | P1 | **Sheets and dialogs** | Sticky footer; scroll inside; × ≥ 44 px; no content behind the bottom nav | Create PO footer below the fold (M1-12) |
| MF-B05 | P1 | **Forms** | One column; labels above fields; required marks; errors next to the field and scrolled into view | Record money error shown at the top, out of view (B2-19) |
| MF-B06 | P1 | **Number inputs** | Number keypad (`inputmode`); no spinner arrows; paste "1,000" handled; prefilled 0 replaced on focus (no "01") | Return Qty "01" (M1-15) |
| MF-B07 | P1 | **Date inputs** | Native date picker; range pickers usable; the date shown in Dhaka format | — |
| MF-B08 | P1 | **Toasts / snackbars** | Appear above the bottom nav, readable, not covering the primary button; auto-hide ≥ 4 s; announced to screen readers | — |
| MF-B09 | P1 | **Confirm dialogs** (destructive: cancel order, void, delete, dismiss) | A clear title, a destructive button styled differently, Back = cancel | Confirm PO has no confirmation at all (M1-05) |
| MF-B10 | P1 | **Pagination** | Next / Prev ≥ 44 px, not under the bottom nav; "page x of y"; rows-per-page select works | Products / Orders pager under the nav |
| MF-B11 | P1 | **Charts** | Fit the width; tooltips on tap; legends readable; numbers formatted ৳1,23,456 | Report SVG 330 px OK |
| MF-B12 | P2 | **Skeletons / loading** | No wrong values flashed (Adjust Stock flashed "Current Physical 0 / −1 units (exceeds stock)" before the data loaded) | Adjust Stock |
| MF-B13 | P2 | **Empty states** | Every empty list has a message and the next action | Offline Operations empty table with headers only |
| MF-B14 | P1 | **Copy-to-clipboard buttons** (order number, IPN URL) | Work with touch; toast confirms | — |
| MF-B15 | P1 | **File inputs** (images, receipts, vouchers) | Camera and gallery offered; progress; large photos compressed | — |

## C. Page-by-page (run M-common 1–12 on each, plus the specific checks)

### C1. Home / Dashboard `/admin`
- Tiles readable at 320 px; "N items need attention" link; Today by channel.
- Recent orders list tappable; Checkout recovery box ("Live · 5 sec") stops polling when the tab is hidden.
- Page height 4,334 px: the most important tiles come first.

### C2. Finance `/admin/finance`
| ID | Pri | Test | Known |
|---|---|---|---|
| MF-C2-1 | P1 | Period tabs all tappable; the eye / refresh icons do not cover tabs or selects | M1-09 |
| MF-C2-2 | P1 | Scope totals bar fits (Net Flow not cut "+৳5,2…") | M1-10 |
| MF-C2-3 | P1 | Account cards: names not clipped ("Main Branch Cash Dra…", "Dispatched with Cour…"); every account has a card | M1-10 / M1-11 |
| MF-C2-4 | P1 | Ledger cards: amounts not wrapped ("+ / ৳1"), account chip not clipped | M1-10 |
| MF-C2-5 | P1 | Record / Transfer / Add account sheets: sticky footer, keypad, error visible; Back closes | B2-19, M1-08 |
| MF-C2-6 | P1 | Summary 8-card flow and Net Profit card readable; Courier COD table (801 px) as cards | — |
| MF-C2-7 | P2 | Page height 5,842 px: a jump bar or collapsible sections | — |

### C3. POS `/admin/pos` and POS 2 `/admin/pos2`
| ID | Pri | Test | Known |
|---|---|---|---|
| MF-C3-1 | P1 | Customer card full-width: Name, Mobile, Address, Note inputs usable; Register Customer on screen | **L1-05** (26 px inputs, x = −4) |
| MF-C3-2 | P1 | Product grid tiles ≥ 44 px targets; stock label updates after a sale | BUG-003 |
| MF-C3-3 | P1 | Payment boxes (Cash / Card / bKash / Nagad) with the keypad; Total Paid / Due / **Change** visible together with Complete Sale | BUG-025 |
| MF-C3-4 | P1 | The fixed cart bar (744–800 px) does not leave a gap or overlap the bottom nav; "View Cart" opens a sheet with the line items, qty +/−, remove | — |
| MF-C3-5 | P1 | Date field native picker; Held sales list; Exit confirmation | — |
| MF-C3-6 | P1 | Sale complete sheet: Start Next Sale, Print / PDF reachable; Back does not lose the receipt | — |
| MF-C3-7 | P1 | POS 2: Bangla labels not clipped; variant names "… ভ্যারিয়েন্ট" clipped today; category chips reachable; split payment sheet | — |
| MF-C3-8 | P2 | Barcode scan field with a Bluetooth scanner and with the phone camera (if offered) | — |
| MF-C3-9 | P2 | Small text: 25 elements < 12 px on POS, 18 on POS 2 | — |

### C4. Orders `/admin/orders` and the order window
| ID | Pri | Test | Known |
|---|---|---|---|
| MF-C4-1 | P1 | Order cards show the **actions** that desktop rows have (Mark shipped, Collect, Print) and selection for bulk actions | **L1-01** (cannot ship on a phone) |
| MF-C4-2 | P1 | Order window: Mark shipped / delivered / Collect / Edit / Cancel / Return buttons sticky and enabled when they are on desktop | B2-13 |
| MF-C4-3 | P1 | Tab strip (All, Needs attention, Today, Pending, Confirmed, Shipped, Delivered, Returned, Cancelled) all reachable; the search field ≥ 44 px | — |
| MF-C4-4 | P1 | Edit Order sheet, Collect Payment sheet (keypad), Cancel confirm, Return / Exchange sheet (Qty "01", refund amount shown: M1-15) | M1-15 |
| MF-C4-5 | P1 | Filter Orders sheet; date range pickers | — |
| MF-C4-6 | P2 | Copy order number; phone link opens the dialler | — |

### C5. Social Orders `/admin/social-commerce`
| ID | Pri | Test | Known |
|---|---|---|---|
| MF-C5-1 | P1 | No layout jump when the phone matches a customer; typed values never replaced | L1-14 |
| MF-C5-2 | P1 | Product search results tappable (not under other sections); Clear cart works | B2-22 |
| MF-C5-3 | P1 | Payment-method cards, advance-method select, TrxID, outlet, source, note; Confirm & Save sticky and visible with the keyboard open | — |
| MF-C5-4 | P1 | Transport / special discount inputs: 60 px wide today → full width with the keypad | — |
| MF-C5-5 | P1 | "Unsaved draft found · Resume / Discard" banner usable | — |
| MF-C5-6 | P2 | Branch availability panel readable | — |

### C6. Returns `/admin/returns`
- Ledger cards: order numbers clipped "ORD-P-17929254492727…" → wrap or show the full number on tap.
- Chips; New return / New exchange sheets; filters.

### C7. Customers `/admin/customers` and the customer drawer
- Chips scroll (POS / Website / Social / Has due cut off: `cl-mobile-chip`).
- Drawer sheet; "Create Order for Customer"; phone tap-to-call; search with the keypad for digits.

### C8. Products (list, product page, Add / Edit, variants, Categories, Barcodes)
| ID | Pri | Test | Known |
|---|---|---|---|
| MF-C8-1 | P1 | List as cards; row checkbox and pager not under the nav | Covered pager / checkbox |
| MF-C8-2 | P1 | Product page (4,070 px): Edit / Add stock / Adjust reachable; the "Inventory by store" edit button not clipped (frontend) | — |
| MF-C8-3 | P1 | Add / Edit drawer: Advanced sections expand; Save sticky; category selected | BUG-009 |
| MF-C8-4 | P1 | Variant builder 10-column grid usable | — |
| MF-C8-5 | P1 | Categories: Edit / Delete buttons not equal weight; Delete confirm; 13 small texts | — |
| MF-C8-6 | P1 | Barcodes: matrix labels clipped ("S / White / Silk"), 28 small texts; Edit barcode with the keypad; Print opens a printable view | — |

### C9. Inventory (Stock, Flow, Adjust, Defective & Usage, Transfers, Purchase Orders)
| ID | Pri | Test | Known |
|---|---|---|---|
| MF-C9-1 | P1 | **Adjust Stock is broken on mobile:** the desktop two-column layout is squeezed. The form column is ~40 px wide and covered by the "Stock Balance Preview" card; preview values are clipped ("33 u", "32 un"). Pass: one column, form first, preview below, all inputs usable | **New (survey 22 Nov):** 5 controls covered (Change product, Store select, adjustment input) |
| MF-C9-2 | P1 | Adjust Stock loading: no "0 units / −1 (exceeds stock)" flash before the data arrives | New |
| MF-C9-3 | P1 | Inventory Flow: table 1,140 px, **34 controls under 32 px**, "All types" select covered by the nav, product names clipped; Operations Inbox and KPIs first | frontend §16 |
| MF-C9-4 | P1 | Stock list cards: Available / Physical / Reserved / actions | — |
| MF-C9-5 | P1 | Defective & Usage and Transfers: 4–5 small controls each (selects, finder); the note textarea ≥ full width | frontend §22 |
| MF-C9-6 | P1 | Purchase Orders: list as cards (M1-06), Create PO finder (**M1-01**), line table (M1-07), memo Receive Now input (M1-07), Confirm PO confirmation (M1-05) | M1-01 / 05 / 06 / 07 / 12 |
| MF-C9-7 | P1 | Vendor Directory / Create Vendor dialogs; Escape / Back | B1-08 |

### C10. Promotions, Delivery Charge
- Promotions: create form date pickers, product picker list visible, status chips.
- Delivery Charge (2,765 px): 8 preset chips reachable; Save Schedule visible after editing an input (sticky).

### C11. Action Center (6,422 px)
- KPI tiles compact; status tabs reachable; 5 buttons per card wrap with Dismiss separated; 11 small texts.

### C12. Offline Operations
- The device table as cards; the error state styled.

### C13. Reports (hub, every report, Studio)
| ID | Pri | Test | Known |
|---|---|---|---|
| MF-C13-1 | P1 | Hub: 14 controls under 32 px (category chips, pins) → ≥ 44 px | New |
| MF-C13-2 | P1 | Every report table (664–1,245 px) as cards or with a sticky first column; "Click any row" works by tap | L1-06 |
| MF-C13-3 | P1 | Filters sheet (period, custom dates, branch, channel, compare) and Export | — |
| MF-C13-4 | P1 | Studio: "Use template" button not covered and not half the card width; schedule form; "Create schedule" text visible (frontend: invisible) | frontend §33 |
| MF-C13-5 | P2 | KPI numbers at 320 px; "Avg Customer Spend" label clipped | — |
| MF-C13-6 | P2 | Geography: district names with HTML ("Mars <b>bold</b>") shown as text, not clipped | — |

### C14. Activity Log (8,550 px)
- **40 controls under 32 px** (subject links "Order #1019", Inspect, chips).
- Rows as cards; filters in a sheet; the Inspect JSON sheet wraps; Back closes it.

### C15. Customer Insights `/admin/journeys` (5,524 px)
- 9 tabs reachable; period chips **Today / 7 days / 30 days covered by the bottom nav** (survey); lineage tracer; segment cards; Live tab polling stops in the background.

### C16. Settings and more
- Stores, Employees (Add Employee form), Brand Information (phone input without a numeric keypad), Plan & Usage, External accounts (3,872 px; credential forms and the "Show" password toggle; never typed by the tester), Lookup (20 small texts), More page, AI Marketing (dark inner sidebar on mobile), Meta.

## D. Flows end to end on the phone (each must finish **without** switching to desktop)

| ID | Pri | Flow | Pass when | Known blocker |
|---|---|---|---|---|
| MF-D01 | P1 | POS sale with a customer, split payment, change, receipt | Completed on the phone | L1-05, BUG-001 |
| MF-D02 | P1 | Social order → **ship** → deliver → collect | Completed on the phone | **L1-01** |
| MF-D03 | P1 | Create a PO → confirm → receive part → receive the rest | Completed | **M1-01**, M1-07 |
| MF-D04 | P1 | Add a product with an image from the camera, receive stock, print a label | Completed | — |
| MF-D05 | P1 | Adjust stock (write off 1 damaged) | Completed | **MF-C9-1** |
| MF-D06 | P1 | Return and exchange from an order | Completed | M1-15 |
| MF-D07 | P1 | Record money, transfer, void in Finance | Completed | M1-09 |
| MF-D08 | P1 | Create, pause and activate a promotion; apply a coupon in Social | Completed | — |
| MF-D09 | P1 | Open a report, change the period, drill into orders, export | Completed | — |
| MF-D10 | P1 | Resolve an Action Center alert; find the entry in the Activity Log | Completed | — |
| MF-D11 | P2 | Customer lookup → order history → call the customer | Completed | — |

## L. Landscape and rotation
- Every page in 812 × 375: no element taller than the screen without scrolling; sheets fit; the keyboard in landscape does not hide the input.
- Rotate during a form → values kept; rotate with a sheet open → the sheet stays open.

## K. Keyboard, input and accessibility on mobile
| ID | Pri | Test | Pass when |
|---|---|---|---|
| MF-K01 | P1 | Every money / qty / phone field: correct keypad | — |
| MF-K02 | P1 | "Next" on the keyboard moves to the next field; "Go" submits searches | — |
| MF-K03 | P1 | Autofill / autocomplete does not fill admin fields with the browser's saved personal data (name, address) unexpectedly | — |
| MF-K04 | P1 | Zoom to 200% (browser text size large): no clipped text, layout still usable | — |
| MF-K05 | P1 | TalkBack (Android screen reader): bottom nav, sheets, buttons have names (icon-only buttons named) | — |
| MF-K06 | P2 | Colour contrast ≥ 4.5:1 for small text (survey and frontend found many low-contrast labels) | — |
| MF-K07 | P2 | Long-press / text selection on order numbers and phones (copy) | — |
| MF-K08 | P2 | Bangla keyboard input in names, search and notes | — |

## P. Performance and network on mobile (owner's OK for throttling tests)
| ID | Pri | Test | Pass when |
|---|---|---|---|
| MF-P01 | P1 | 4G-like throttling: first content on Home, Orders, POS, Finance, Reports < 2.5 s; interaction < 200 ms | — |
| MF-P02 | P1 | Background polling stops when the tab is hidden or the screen is off (checkout leads every 5 s; Live tab; POS `pos/ping`, B4-22) | — |
| MF-P03 | P1 | Long pages (Activity Log 8.5k px, Action Center 6.4k, Barcodes 6k, Finance 5.8k, Customer Insights 5.5k): smooth scroll; lazy-loaded lists; a "back to top" | — |
| MF-P04 | P2 | Data use: total page weight of Home and POS < 1.5 MB; images compressed | — |
| MF-P05 | P2 | Slow / lost network during a save: one record, clear retry, no duplicate (needs the owner's OK; earlier rule forbids this by default) | — |

## R. Real device round (once, with the owner)
On a real Android phone (and an iPhone if possible): sections A, D and the top 10 pages in C. Check:
- the address bar showing / hiding (100vh bugs, sticky footers jumping)
- the on-screen keyboard resizing the page
- the system Back gesture
- the share sheet for exports
- printing from Android (POS receipt PDF)

## Exit criteria (the definition of "clean")
1. All P1 and P2 tests pass on A1; all P1 pass on A2, A3 and T1.
2. Survey metrics on every page:
   - overflow 0
   - controls < 32 px: 0 (target ≥ 44 px)
   - covered controls: 0
   - squeezed inputs: 0
   - one h1
   - a correct tab title
   - text < 12 px: 0 (except legal / micro meta, justified)
3. Every flow in section D finishes on a phone.
4. Android Back behaves correctly everywhere.
5. Known mobile bugs re-tested and fixed: M1-01 … M1-15, L1-01, L1-05, L1-12, L1-14, B2-22 (mobile), B4-03 (search on mobile), and the new MF findings from the survey (Adjust Stock layout, covered pager / chips, duplicate h1, generic titles, small-target counts).
