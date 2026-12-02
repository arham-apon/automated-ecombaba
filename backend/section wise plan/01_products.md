# 01 · Products: ultimate test plan

**Scope:**
- Products list `/admin/products`
- Product page `/admin/products/{id}`
- Add Product drawer (Single / With Variations): `Add Product` button, `?add=1`, top-bar **+ New > New Product**
- Edit Product: page **Edit** button, `?edit={id}`
- Categories `/admin/products/categories`
- Barcodes & label printing `/admin/barcodes` (List and Size × Color Matrix views)
- Bulk select, Export CSV, density and columns
- Product links into POS, POS 2, Social, Edit Order, PO, Inventory, Promotions, Reports and Plan & Usage

**What the screens have today (22 Nov):**
- **List:** search "product, SKU, variation…", chips All / Active / Low stock / Out of stock, Categories, Barcodes, Toggle density, Choose columns, Export CSV, Product actions, a checkbox per row, Rows 20 / 30 / 50 / 100, pager.
- **Add / Edit:**
  - Product Name *, Category *, Brand, SKU, Barcode, Retail price *
  - "Advanced pricing & specifications": Wholesale, Cost, Size, Colour, Material
  - Visual assets (images), Active in Catalog
  - With Variations: 5-step builder (Attributes, Generate, Defaults, Exceptions, Review)
- **Categories:** Add Category, Edit Category, Delete Category, parent / child, search.
- **Barcodes:**
  - tiles Total SKUs 18 / Barcodes Assigned 26 / Missing 0 / Categories 6
  - chips All / Missing / Assigned; List / Matrix views
  - per-row Edit and Print

## Known bugs to re-test (do not report again)
| ID | Short |
|---|---|
| BUG-009 | Edit does not pre-select the category (22 Nov: still empty when opened by `?edit=173`) |
| B1-05 | + New > New Product (`?add=1`) does not open the form |
| P5-07 | Wholesale higher than retail accepted (OV Whole High ৳100 / WS ৳500) |
| BUG-024 | ৳0 product sells with no warning (OV Zero Price) |
| T3-03 | Barcode can be set to another product's SKU |
| T3-05 | Variant products shown at ৳0 (partly fixed: list shows a range; exchange list still ৳0.00) |
| T3-06 | Duplicate category name → HTTP 500, no message |
| T3-10 | Label cannot include SKU |
| P5-03 | Product create / price change not in the Activity Log |
| M1-02 | Receiving a PO overwrites product cost (last price wins) |
| BUG-007 | Broken-image icon for products without a photo |
| frontend_issues §2 | Design issues (do not re-report) |

## Test data
- Existing: QA100 (৳500, cost ৳300), OV Flow Tee, QA Variant Tee (4 variants), Category 3 T (2 variants), cat 4 T (8 variants), Test Product-1 (control, do not sell), OV Zero Price, OV Whole High, ZZ Inactive Tee (archived).
- New (prefix `SW PROD`):

| Code | Name | Type | Price | Use |
|---|---|---|---|---|
| P1 | `SW PROD Simple` | Single, category 1 | ৳499, WS 450, cost 300 | main |
| P2 | `SW PROD Variant` | Size S/M/L × Colour Black/White | ৳599, exception L/White ৳649 | variants |
| P3 | `SW PROD Inactive` | Single, Active off | ৳250 | inactive rules |
| P4 | `SW PROD টি-শার্ট "Pro" & <b>x</b>` | Single | ৳1,250 | text / escape |
| P5 | `SW PROD NoCost` | Single, no cost | ৳200 | missing-cost rules |

---

## A. Products list

| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| PR-A01 | P1 | Open the list; count rows; compare with "19 products" in the subtitle, Plan & Usage "Active products 18", and Barcodes "Total SKUs 18" | Counts agree, or each label says what it counts (all vs active vs sellable) | Same word, different numbers with no explanation |
| PR-A02 | P1 | Chips All / Active / Low stock / Out of stock. Count each and open 3 rows per chip | Each chip lists only matching products; counts equal the Inventory chips (Low 9, Out 2 on Inventory, 22 Nov) | Archived products in Active; Low uses a different threshold than Inventory / Flow (Flow Low 7, Out 1) |
| PR-A03 | P1 | Search name, partial name, SKU (`OV-100`), variant SKU (`QAV-3`), barcode (`213293259830`), category name, Bangla, `%`, `_`, `<b>`, 200 characters, leading / trailing spaces | Correct matches; wildcards literal; hostile text shown as text | `%` lists everything; spaces break the match; barcode not searchable |
| PR-A04 | P1 | Sort every sortable column twice (name, price, stock, status) | Numeric sort for price and stock (৳1,250 after ৳599) | Text sort ("1250" before "499") |
| PR-A05 | P1 | Rows 20 / 30 / 50 / 100; First / Prev / Next / Last; search on page 2 | Page resets to 1 on search; counts correct; no duplicates or skips across pages | Search keeps page 3 → empty list |
| PR-A06 | P2 | Toggle density; Choose columns (hide 2, reload) | Choice kept after reload (stored) | Choice forgotten (compare P1-10 on Orders) |
| PR-A07 | P1 | Select 2 rows with checkboxes; open **Product actions**; list every action. Try each **on SW data only** (activate / deactivate / category / delete if offered) | Bulk action applies to the selected rows only, with a confirmation | Applies to all products; no confirmation; partial failure without a message |
| PR-A08 | P1 | **Export CSV**: All, then with a filter and a search | File has the same rows as the screen, filters respected, ৳ and decimals correct, Bangla readable (UTF-8 BOM), SKUs / barcodes keep leading zeros, names starting with `=` not executed as formulas | Export ignores filters; barcode `0012…` loses zeros; formula injection |
| PR-A09 | P1 | Variant product row: price range (৳350 – ৳420) and stock = sum of variants | Range and sum correct | ৳0 price (T3-05); stock of the parent only |
| PR-A10 | P2 | Row for archived ZZ Inactive Tee: label "Archived"; check it is excluded from Active count and from POS / Social / PO product finders | Consistent everywhere | Archived product sellable |
| PR-A11 | P1 | Click a row: opens the product page; Back returns to the same page, filter and scroll | State kept | Back resets the list |

## B. Add product: Single

| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| PR-B01 | P1 | Open via the **Add Product** button, via **+ New > New Product**, and via `?add=1` | All three open the same empty form | B1-05 (`?add=1`) |
| PR-B02 | P1 | Create P1 with all fields | Saved once; appears in the list, product page, Inventory (0), Barcodes (auto barcode?), POS, POS 2, Social finder, PO finder, Promotions product picker, Plan & Usage +1, Activity Log "Created product" | Missing in one module; Plan & Usage not +1; no log (P5-03) |
| PR-B03 | P1 | Required fields one at a time: name empty, spaces-only name, no category, retail empty | Each refused next to the field | Saved with a blank name or category |
| PR-B04 | P1 | Retail: `0`, `-1`, `abc`, `499.5`, `499.999`, `1e3`, `99999999999`, `10^17` | Negative and text refused; `0` warned (BUG-024); decimals kept to 2; huge values refused with a message (no raw SQL, compare B2-03) | SQL error text on screen; silent rounding; 1e3 stored as 1000 without showing it |
| PR-B05 | P1 | Wholesale > retail; cost > retail; cost 0; cost empty | Warning or a clear rule (P5-07 known); cost empty marked "cost missing" for reports | Silent negative margin |
| PR-B06 | P1 | Duplicate name; duplicate SKU (`OV-100`); duplicate barcode (`213293259830`); SKU equal to another product's barcode (T3-03) | Duplicate SKU / barcode refused with a clear message; duplicate name warned | Two products scan to the same code |
| PR-B07 | P1 | Name with Bangla, quotes, `&`, `<b>x</b>`, emoji, 255 and 1,000 characters (P4) | Saved as typed, shown as plain text everywhere (list, POS tile, label, invoice, reports, CSV) | HTML rendered; `???`; layout broken by long names |
| PR-B08 | P1 | Double / triple click Create Product (and on slow network) | One product | Duplicates |
| PR-B09 | P1 | Go Back / × / Escape / Android Back with typed data | Asks before losing data, or discards cleanly; the next open is empty | Ghost product created; old values leak into the next form |
| PR-B10 | P2 | Images: 1 jpg, 5 at once, a 6 MB photo, a wide 1920×400, a PNG with transparency, a `.txt` renamed `.jpg`, a PDF, an SVG, an image with an EXIF rotation | Valid images uploaded and shown square / not stretched; invalid refused with a message; SVG refused or sanitised; rotation respected | Upload hangs; SVG with script accepted; stretched thumbnails |
| PR-B11 | P2 | Reorder / delete images, set the main image | Order and main image saved; POS tile uses the main image | Wrong image on POS |
| PR-B12 | P1 | Active in Catalog off (P3) | Not in POS / Social / PO finders; still in the list as inactive; not counted in Active products | Sellable while inactive |
| PR-B13 | P2 | Brand field: long text, Bangla, then filter / report by brand (if offered) | Saved; shown in "Category / Brand" | — |

## C. Add product: With Variations

| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| PR-C01 | P1 | Size S/M/L × Colour Black/White → Generate | 6 rows, correct combinations | Wrong count |
| PR-C02 | P1 | Duplicate values `S`, `s`, ` S `, blank | Merged; blank ignored | 4 sizes; duplicate SKUs |
| PR-C03 | P1 | Defaults: Retail 599, WS 520, Cost 350, SKU prefix `SWPV` → Apply to blank; Exception L/White 649; change default retail to 620 → Apply again | Only blank rows change; L/White stays 649; SKUs unique | Override lost |
| PR-C04 | P1 | Clear one row's price → Create | Blocked, pointing to the row | Variant saved at ৳0 |
| PR-C05 | P1 | Zero variants / generate with no values | Blocked | Product with no sellable variant |
| PR-C06 | P1 | Save P2; product page and Barcodes matrix | 6 variants with own price, own barcode, own stock 0 | Shared barcode; parent price on all |
| PR-C07 | P2 | 6 sizes × 6 colours = 36 rows; then 3 attributes (size × colour × material) | Fast, scrollable, unique SKUs | Freeze; truncated SKU suffix |
| PR-C08 | P1 | Edit P2: change one variant price, add a new value (XL), remove a value that has stock / sales | New variant added; removing a variant with stock or sales is blocked or archived, not deleted | Sold variant deleted, breaking old orders |
| PR-C09 | P1 | Switch Single ↔ With Variations mid-form | No hidden data carried over; name / category kept | Variant data saved on a single product |
| PR-C10 | P2 | Variant with a price lower than cost; variant inactive | Warning; inactive variant not sellable | — |

## D. Edit product and product page

| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| PR-D01 | P1 | Open Edit from the page, from the list, and by `?edit=173` | Every field pre-filled, **category selected** | BUG-009 (link path still empty) |
| PR-D02 | P1 | Change name and price; check list, product page, POS, POS 2, Social, Barcodes, labels, Promotions picker | New values everywhere; old orders keep the old price (snapshot) | Old orders re-priced; stale tile |
| PR-D03 | P1 | Edit validation identical to Add (B03–B06) | Same rules | Edit skips validation |
| PR-D04 | P1 | Change cost from ৳300 to ৳350 | New sales use ৳350; old orders keep their COGS; Reports and Finance Summary unchanged for past days | Past COGS rewritten |
| PR-D05 | P1 | Two tabs: tab A changes price, tab B (stale) changes name → save both | Conflict warning, or the price from A is kept | Lost update |
| PR-D06 | P1 | Price change while a POS / POS 2 / Social cart holds the item (BUG-020 family) | Displayed = charged | Mismatch |
| PR-D07 | P1 | Deactivate a product that has reserved stock (confirmed Social orders) | Allowed with a warning; existing orders can still be shipped | Orders stuck |
| PR-D08 | P1 | Product page figures: Available / Reserved / Physical, "Inventory by store", movement history, PO history | Equal to Inventory and the movements API; history lines name the source (order, PO, return) | P5-04 family |
| PR-D09 | P2 | Change category of a product that has sales; check Reports > Categories for past days | Rule recorded (historical vs moved); consistent across reports | Totals split |
| PR-D10 | P1 | Delete a product (only `SW PROD …`, if a delete exists): with no history, with stock, with sales | Delete only when no history; otherwise archive offered | Product with sales deleted, orders show "Unknown" |
| PR-D11 | P1 | Activity Log after create, edit price, edit cost, deactivate | One line each with before / after values | P5-03 still there |

## E. Categories

| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| PR-E01 | P1 | Add `SW CAT A`; child `SW CAT A1` under it; search | Shown with parent; search finds both | — |
| PR-E02 | P1 | Duplicate name (same level, different case, trailing space) | Clear message | T3-06 (HTTP 500) |
| PR-E03 | P1 | Empty / spaces / 200 characters / `<b>` / Bangla | Validated; text escaped | — |
| PR-E04 | P1 | Make a category its own parent; make a parent the child of its own child (loop) | Refused | Infinite loop / page hang |
| PR-E05 | P1 | Rename a category with products; check product list, POS chips, Reports > Categories | Name updated everywhere | Stale name |
| PR-E06 | P1 | Delete `SW CAT A1` (empty); delete a category **with products** (only SW data); delete a parent with children | Empty: deleted after confirm; with products: blocked or asks to move products; parent: blocked or children re-parented | Products left with no category (breaks Edit and Reports) |
| PR-E07 | P2 | Inactive category: are its products still sellable / shown? | Rule stated and consistent | — |
| PR-E08 | P2 | "caategory 4" typo: rename to "category 4" | Saved; reports follow | — |
| PR-E09 | P2 | Barcodes tile "Categories 6" vs 9 categories in the list | Same number, or labelled ("used by products") | Unexplained mismatch |

## F. Barcodes and labels

| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| PR-F01 | P1 | Tiles: Total SKUs 18, Assigned 26, Missing 0; switch List / Matrix | Total counts sellable SKUs (variants included), so Assigned ≤ Total | Assigned (26) > Total SKUs (18) |
| PR-F02 | P1 | Edit barcode: valid EAN-13 `8901234567890`, leading zeros `0012345678905`, 9 digits (`200459849` exists), letters, spaces, 40 digits, full-width digits, emoji, empty | Leading zeros kept; invalid refused; checksum validated (or stated); empty allowed or refused clearly | Zeros dropped; whitespace saved |
| PR-F03 | P1 | Duplicate barcode (another product / another variant / another product's SKU, T3-03) | Refused | Scan sells the wrong item |
| PR-F04 | P1 | Auto-generate (if offered) for 3 products | Unique, same length, valid checksum | Duplicates |
| PR-F05 | P1 | Print one label: Save as PDF; check name, price, barcode digits (scan with a phone), SKU (T3-10), Bangla, long name; print a variant label | Matches stored data; scannable | Old price; clipped text |
| PR-F06 | P2 | Bulk print (if offered), quantity per label, label size presets | Correct count and size | — |
| PR-F07 | P1 | Search by product, SKU, barcode; Missing / Assigned chips; rows per page | Correct | — |
| PR-F08 | P1 | After changing a barcode: POS scan with the new code works, the old one says "not found"; Products search updated | Consistent | Old code still sells |

## G. Product ↔ other modules (end to end)

| ID | Pri | Steps | Expected |
|---|---|---|---|
| PR-G01 | P1 | P1 → receive 10 (Inventory) → sell 2 in POS → return 1 → check product page, Inventory, Flow, Reports > Products / Inventory, Finance COGS | Stock 9 everywhere; COGS 2 × 300 then reversed for the return (compare B2-06 / L1-03) |
| PR-G02 | P1 | P1 in a promotion (03_promotions) → POS price shown and charged | Promo applied (P5-01) |
| PR-G03 | P1 | P2 variant L/White sold via Social, shipped (desktop list, since mobile can't ship: L1-01) | Variant stock and COGS correct (L1-04) |
| PR-G04 | P2 | Plan & Usage `products.active` 18/500: create → +1; archive → −1; reactivate → +1 | Counter exact |
| PR-G05 | P2 | Limit: if the plan limit were reached (ask the owner whether to lower it on a test tenant), the message must appear before the form is filled | Clear limit message (B4-05 pattern) |

## H. Permissions and security
| ID | Pri | Steps | Expected |
|---|---|---|---|
| PR-H01 | P1 | Staff account (made by the owner) opens Products: can view? edit price? edit cost? delete? | Matches the role; cost hidden from cashiers if the design says so |
| PR-H02 | P1 | Product API responses: no internal fields leaking (compare B4-07) | Only needed fields |
| PR-H03 | P2 | Open `/admin/products/999999`, `/admin/products/abc` | Friendly not-found page, not "Go to Admin Login" (M1-14 pattern) |

## M. Mobile (M1 / M2 / M3, plus D3 tablet). Run M-common from the README on every page above, plus:

| ID | Pri | Steps | Expected | Bug if (desktop OK, mobile fails) |
|---|---|---|---|---|
| PR-M01 | P1 | Products list on 375 px | Rows as cards: name, price, stock, status; checkbox and actions reachable | Desktop table squeezed; actions off-screen |
| PR-M02 | P1 | Add Product drawer on a phone: every field reachable; "Advanced pricing" expands; Create button sticky | Usable | Button under the keyboard; drawer cut |
| PR-M03 | P1 | Variant builder (10-column grid) on a phone | Stacked rows or horizontal scroll with a sticky first column; Generate / Apply reachable | Columns unreachable; values typed into the wrong cell |
| PR-M04 | P1 | Image upload from a phone: camera and gallery (Android file chooser) | Works; progress shown; compressed | No camera option; huge upload hangs |
| PR-M05 | P1 | Edit Product on a phone via link and via button | Same as desktop (category selected) | — |
| PR-M06 | P1 | Categories on a phone: Add / Edit / Delete dialogs; the confirm dialog for delete | Fits; Back closes the dialog | Back leaves the page (M1-08) |
| PR-M07 | P1 | Barcodes on a phone: List vs Matrix view; Edit barcode with the numeric keypad; Print label opens a printable view | Usable | Matrix wider than screen; print button hidden |
| PR-M08 | P2 | Search with the phone keyboard "Go" key; voice typing | Search runs | Enter needed |
| PR-M09 | P2 | Landscape on a phone and tablet | Layout adapts, state kept | — |
| PR-M10 | P1 | Export CSV on Android Chrome | File downloads with a sensible name and opens | Opens as text in the browser |

## Exit criteria
Every P1 passes or has a bug. Product counts are equal across Products, Plan & Usage, Barcodes, POS and Reports. No product can be sold while inactive, priced ≤ 0 without a warning, or duplicated by code.
