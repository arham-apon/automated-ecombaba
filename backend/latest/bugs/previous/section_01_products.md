# Section 01 · products: automated run

**Run:** 2026-11-30 05:48 UTC · https://app.ecombaba.xyz · spec `tests/01_products.spec.ts`

| New bugs | Re-tests | Passed | Failed (triage) | Skipped |
|---|---|---|---|---|
| 12 | 8 | 42 | 16 | 22 |

## New bugs

### S01-01 · Invalid image "sw-script.svg" accepted in product images

- **Severity:** High
- **Found by:** B. on D1
- **Steps:**
  1. Add Product
  2. Choose Images → sw-script.svg
- **Expected:** Refused with a message
- **Actual:** Image count 1 → 2

### S01-02 · Lost update: a stale tab silently overwrites the price saved in another tab

- **Severity:** High
- **Found by:** D. on D1
- **Steps:**
  1. Open Edit Product for the same SW product in tabs A and B
  2. A: retail 560 → Save
  3. B (stale): change name → Save
- **Expected:** Conflict warning in B, or price 560 kept
- **Actual:** Price now ৳549.00; no conflict message
- **API proof:**

```json
{
  "a": 200,
  "b": 200,
  "after": {
    "name": "SW PROD Simple T2 v2 B",
    "retail_price": "549.00"
  }
}
```

### S01-03 · Retail price 99999999999 causes HTTP 500

- **Severity:** Medium
- **Found by:** B. on D1
- **Steps:**
  1. Add Product
  2. Retail 99999999999
  3. Create
- **Expected:** Clear validation message
- **Actual:** HTTP 500; on screen: 
- **API proof:**

```json
{
  "success": false,
  "message": "An unexpected server error occurred."
}
```

### S01-04 · Retail price 100000000000000000 causes HTTP 500

- **Severity:** Medium
- **Found by:** B. on D1
- **Steps:**
  1. Add Product
  2. Retail 100000000000000000
  3. Create
- **Expected:** Clear validation message
- **Actual:** HTTP 500; on screen: 
- **API proof:**

```json
{
  "success": false,
  "message": "An unexpected server error occurred."
}
```

### S01-05 · Variation builder keeps duplicate size values (S, s, " S ")

- **Severity:** Medium
- **Found by:** C. on D1
- **Steps:**
  1. Add Product → With Variations
  2. Size values "S, s,  S , ,", Color "Black"
  3. Generate combinations
- **Expected:** 1 row (values merged, blank ignored)
- **Actual:** 2 rows

### S01-06 · Products search treats "%" as a wildcard and lists every product

- **Severity:** Low
- **Found by:** A. on D1
- **Steps:**
  1. Open /admin/products
  2. Search "%"
- **Expected:** Only products whose name / SKU contains the character
- **Actual:** 30 rows on screen; API search total 36 of 36
- **API proof:**

```json
{
  "request": "GET /api/v1/admin/products?search=%25",
  "total": 36,
  "allProducts": 36
}
```

### S01-07 · Products search treats "_" as a wildcard and lists every product

- **Severity:** Low
- **Found by:** A. on D1
- **Steps:**
  1. Open /admin/products
  2. Search "_"
- **Expected:** Only products whose name / SKU contains the character
- **Actual:** 30 rows on screen; API search total 36 of 36
- **API proof:**

```json
{
  "request": "GET /api/v1/admin/products?search=_",
  "total": 36,
  "allProducts": 36
}
```

### S01-08 · Products "Choose columns" choice is forgotten after reload

- **Severity:** Low
- **Found by:** A. on D1
- **Steps:**
  1. Products → Choose columns → untick "Category / Brand"
  2. Reload
- **Expected:** Column stays hidden
- **Actual:** Column is shown again

### S01-09 · Bulk "Archive" runs immediately without a confirmation

- **Severity:** Low
- **Found by:** A. on D1
- **Steps:**
  1. Products → tick one SW row
  2. Bulk actions → Archive
- **Expected:** Confirmation before archiving
- **Actual:** Archived straight away
- **API proof:**

```json
{
  "status": 200,
  "method": "PUT",
  "path": "/api/v1/admin/products/bulk",
  "json": {
    "success": true,
    "message": "Selected products updated.",
    "data": {
      "updated": 1
    }
  }
}
```

### S01-10 · Products CSV export has no UTF-8 BOM (Bangla shows as garbage in Excel)

- **Severity:** Low
- **Found by:** A. on D1
- **Steps:**
  1. Products → Export CSV
  2. Open the file in Excel
- **Expected:** File starts with a UTF-8 BOM
- **Actual:** No BOM

### S01-11 · Product Docket header says "Simple Product" for a product with variants

- **Severity:** Low
- **Found by:** A. on D1
- **Steps:**
  1. Products → QA Variant Tee → ⋯ → View details
- **Expected:** Header shows the same type as the body ("Configurable / 4 variations")
- **Actual:** Header: "Simple Product · Active in catalog"; body: "Configurable (4 variations)"
- **Screenshots:**
  - [PR-A11_docket_type_D1.png](../../latest/screenshots/01_products/PR-A11_docket_type_D1.png)
  - [PR-A11_docket_type_M1.png](../../latest/screenshots/01_products/PR-A11_docket_type_M1.png)

### S01-12 · Brand is saved but not shown in the Products "Category / Brand" column

- **Severity:** Low
- **Found by:** B. on D1
- **Steps:**
  1. Add Product with Brand "SW Brand টি"
  2. Find it in the Products list
- **Expected:** Category / Brand shows "category 1 / SW Brand টি"
- **Actual:** Row: " SW PROD Simple T2 No SKU category 1 ৳499 WS: ৳450 Out Active "; API brand "SW Brand টি"
- **API proof:**

```json
{
  "id": 198,
  "brand": "SW Brand টি"
}
```

## Re-test table (known bugs, original IDs)

| ID | Status | Devices | Note |
|---|---|---|---|
| B1-05 | Fixed | D1 | menu opens form: true; ?add=1 opens form: true |
| BUG-024 | Still Failing | D1 | ৳0 product: HTTP 201 stored=0.00; message: Products — Arham Apon ERP \| Product created. |
| P5-03 | Fixed | D1 | "Created product SW PROD Simple T2" shown in Activity Log; 10 activity lines mention P1 after create + 2 edits |
| P5-07 | Fixed | D1 | WS ৳500 / retail ৳100 / cost ৳400 → refused; warning: none |
| T3-03 | Fixed | D1 | barcode = another SKU: refused (422); barcode = QA-SIMPLE-1 → refused |
| T3-05 | Fixed | D1 | list row: " QA Variant Tee No SKU · 4 variations QA Parent Cat ৳350 – ৳420 WS: ৳300 8 Active "; exchange list not checked here |
| T3-06 | Fixed | D1 | duplicate name → HTTP 422 |
| T3-10 | Fixed | D1 | SKU option on label: true |

## Passed tests

- A. Products list › PR-A03 search: name, SKU, barcode, wildcards, hostile text, spaces [D1]
- A. Products list › PR-A05 rows per page, pager and search reset to page 1 [D1]
- A. Products list › PR-A07 bulk actions apply only to selected SW rows [D1]
- A. Products list › PR-A09 variant row: price range and stock = sum of variants [D1]
- A. Products list › PR-A10 archived product labelled and excluded from Active [D1]
- A. Products list › PR-A11 row → product details → Back keeps filter and search [D1]
- B. Add product: Single › PR-B01 Add Product button, + New menu and ?add=1 open the same form [D1]
- B. Add product: Single › PR-B03 required fields refused next to the field [D1]
- B. Add product: Single › PR-B05 wholesale > retail and cost > retail are warned [D1]
- B. Add product: Single › PR-B06 duplicate SKU / barcode / SKU-as-barcode refused [D1]
- B. Add product: Single › PR-B07 hostile name (Bangla, quotes, &, <b>, emoji) saved and shown as text [D1]
- B. Add product: Single › PR-B08 double / triple click Create makes one product [D1]
- B. Add product: Single › PR-B09 Close / Escape with typed data: no ghost product, next form empty [D1]
- C. Add product: With Variations › PR-C01 S/M/L × Black/White generates 6 rows [D1]
- C. Add product: With Variations › PR-C03 defaults fill only blank fields; exception kept; SKUs unique [D1]
- C. Add product: With Variations › PR-C04 a variant with no price is blocked [D1]
- C. Add product: With Variations › PR-C05 zero variants is blocked [D1]
- C. Add product: With Variations › PR-C06 save P2: 6 variants with own price and own barcode [D1]
- C. Add product: With Variations › PR-C08 edit P2: change one variant price [D1]
- C. Add product: With Variations › PR-C09 Single ↔ With Variations keeps name and category, no hidden variants [D1]
- C. Add product: With Variations › PR-C10 variant priced below cost shows a warning [D1]
- D. Edit product and product page › PR-D02 change name and price: list and Barcodes show new values [D1]
- D. Edit product and product page › PR-D03 edit validation matches add (blank name refused) [D1]
- D. Edit product and product page › PR-D04 cost change 300 → 350 is stored [D1]
- D. Edit product and product page › PR-D08 product docket figures equal the API [D1]
- D. Edit product and product page › PR-D11 Activity Log has one line for create, price, cost and deactivate [D1]
- E. Categories › PR-E01 add SW CAT A and child A1; search finds both [D1]
- E. Categories › PR-E02 duplicate category name gives a clear message [D1]
- E. Categories › PR-E03 empty / spaces / 200 chars / <b> / Bangla [D1]
- E. Categories › PR-E04 a category cannot be its own parent or loop [D1]
- E. Categories › PR-E05 rename a category with products: product list follows [D1]
- E. Categories › PR-E06 delete: with products and parent with children are protected [D1]
- E. Categories › PR-E09 Barcodes "Categories" tile vs category list [D1]
- F. Barcodes and labels › PR-F01 Assigned ≤ Total SKUs; List / Matrix switch [D1]
- F. Barcodes and labels › PR-F03 duplicate barcode / another product's SKU refused [D1]
- F. Barcodes and labels › PR-F04 Auto Generate gives a unique, valid code [D1]
- F. Barcodes and labels › PR-F05 label preview matches stored data; SKU can be included [D1]
- F. Barcodes and labels › PR-F06 copies and sticker size presets exist [D1]
- F. Barcodes and labels › PR-F07 search and Missing / Assigned chips [D1]
- G. Product ↔ other modules › PR-G04 Plan & Usage products.active: archive −1, reactivate +1 [D1]
- H. Permissions and security › PR-H02 product API responses leak no secrets [D1]
- H. Permissions and security › PR-H03 unknown product ids show a friendly not-found page @primary [D1]

## Failed assertions to triage

Failures not yet written up as a bug or re-test above. Check each one by hand before raising it.

| Test | Device | Error |
|---|---|---|
| A. Products list › PR-A01 counts agree across list, Plan & Usage and Barcodes @primary | D1 | Error: subtitle = server total  expect(received).toBe(expected) // Object.is equality |
| A. Products list › PR-A02 chips show only matching products | D1 | Error: Low stock chip rows all show "Low"  expect(received).toEqual(expected) // deep equality |
| B. Add product: Single › PR-B12 inactive product (P3) not counted as active | D1 | TimeoutError: locator.isChecked: Timeout 15000ms exceeded. Call log:   - waiting for getByRole('complementary').filter({ has: getByRole('button', { name: 'Close product editor' }) }).getByRole('checkbox', { name: 'Active in Catalog' }) |
| C. Add product: With Variations › PR-C07 36 rows (6×6) and 3 attributes stay fast with unique SKUs | D1 | Error: expect(locator).toHaveCount(expected) failed  Locator:  getByRole('complementary').filter({ has: getByRole('button', { name: 'Close product editor' }) }).locator('table tbody tr') |
| D. Edit product and product page › PR-D01 Edit pre-fills every field and selects the category (list, docket, ?edit=) | D1 | Error: locator.click: Error: strict mode violation: locator('[role="dialog"], [role="complementary"], aside').filter({ hasText: 'Product Docket' }).last().getByRole('button', { name: 'Edit product' }) resolved to 2 elements:     1) <button type="button" class="cl-btn cl-btn-primary cl-btn-sm">…</but |
| D. Edit product and product page › PR-D10 delete: archive is offered instead of delete | D1 | Error: no hard delete in the product menu  expect(received).toBe(expected) // Object.is equality |
| F. Barcodes and labels › PR-F02 barcode edit: leading zeros kept, invalid refused | D1 | TimeoutError: locator.click: Timeout 15000ms exceeded. Call log:   - waiting for getByRole('dialog').getByRole('button', { name: /Cancel\|Close dialog/ }).first() |
| F. Barcodes and labels › PR-F08 new barcode is searchable on Products | D1 | Error: page.evaluate: SecurityError: Failed to read the 'localStorage' property from 'Window': Access is denied for this document.     at UtilityScript.evaluate (<anonymous>:372:16)     at UtilityScript.<anonymous> (<anonymous>:1:44) |

## Failed because of the bugs above

- A. Products list › PR-A06 density and column choice survive reload [D1]
- A. Products list › PR-A08 Export CSV: rows, filters, BOM, Bangla, leading zeros, formula escaping @primary [D1]
- B. Add product: Single › PR-B02 create P1 SW PROD Simple and find it everywhere @primary [D1]
- B. Add product: Single › PR-B04 retail price validation [D1]
- B. Add product: Single › PR-B10 image uploads: valid, fake, SVG with script, PDF [D1]
- B. Add product: Single › PR-B13 brand: long text and Bangla saved and shown [D1]
- C. Add product: With Variations › PR-C02 duplicate and blank values are merged [D1]
- D. Edit product and product page › PR-D05 two tabs edit the same product: no lost update [D1]

## Observations

| Test | Device | Recorded |
|---|---|---|
| A. | D1 | {"subtitle":36,"footer":36,"apiActiveOnly":23,"planUsageActive":23,"barcodesTotalSkus":41,"listedRows":36} |
| A. | D1 | {"subtitle":36,"footer":36,"apiActiveOnly":23,"planUsageActive":23,"barcodesTotalSkus":41,"listedRows":36} |
| A. | D1 | Active 23, Low 8, Out 4 |
| A. | D1 | Active 23, Low 8, Out 4 |
| A. | D1 | sortable columns: none |
| A. | D1 | sortable columns: none |
| A. | D1 | bulk actions: Activate, Archive, Update prices, Clear |
| A. | D1 | bulk actions: Activate, Archive, Update prices, Clear |
| A. | D1 | export 30 rows, header: ID \| Name \| SKU \| Category \| Retail Price \| Wholesale Price \| Available Stock \| Status |
| A. | D1 | export 30 rows, header: ID \| Name \| SKU \| Category \| Retail Price \| Wholesale Price \| Available Stock \| Status |
| A. | D1 | POS / Social / PO finder exclusion is checked in their own sections |
| A. | D1 | POS / Social / PO finder exclusion is checked in their own sections |
| B. | D1 | {"0":"HTTP 201 stored=0.00","-1":"blocked in form","499.999":"blocked in form","1e3":"HTTP 201 stored=1000.00","99999999999":"HTTP 500","100000000000000000":"HTTP 500"} |
| B. | D1 | {"0":"HTTP 201 stored=0.00","-1":"blocked in form","499.999":"blocked in form","1e3":"HTTP 201 stored=1000.00","99999999999":"HTTP 500","100000000000000000":"HTTP 500"} |
| B. | D1 | 255-char name → 201 |
| B. | D1 | 255-char name → 201 |
| C. | D1 | Adding XL / removing a sold variant needs a variant with sales: by hand |
| C. | D1 | Adding XL / removing a sold variant needs a variant with sales: by hand |
| C. | D1 | no warning for retail < cost |
| C. | D1 | no warning for retail < cost |
| D. | D1 | Past-COGS check needs sales of this product: see 07_reports |
| D. | D1 | Past-COGS check needs sales of this product: see 07_reports |
| D. | D1 | row actions: View details, Edit product, Add stock (PO), Archive, View storefront, Delete |
| D. | D1 | row actions: View details, Edit product, Add stock (PO), Archive, View storefront, Delete |
| E. | D1 | list 12 categories, tile "Categories / Product Families" 6 |
| E. | D1 | list 12 categories, tile "Categories / Product Families" 6 |
| F. | D1 | auto code 0012345678905 (EAN-13 checksum ok) |
| F. | D1 | auto code 0012345678905 (EAN-13 checksum ok) |
| F. | D1 | Physical scan of the printed label: by hand |
| F. | D1 | Physical scan of the printed label: by hand |
| H. | D1 | internal fields present: source_url, scraped_at, discovery_sources, tenant_id (compare B4-07) |
| H. | D1 | internal fields present: source_url, scraped_at, discovery_sources, tenant_id (compare B4-07) |

## Skipped

| Test | Device | Reason |
|---|---|---|
| A. Products list › PR-A04 sortable columns sort numerically | D1 | No sortable column headers on the products table (nothing to sort). |
| B. Add product: Single › PR-B11 reorder / delete images, set main image | D1 |  |
| D. Edit product and product page › PR-D06 price change while a POS / Social cart holds the item | D1 |  |
| D. Edit product and product page › PR-D07 deactivate a product with reserved stock | D1 |  |
| D. Edit product and product page › PR-D09 change category of a product with sales; Reports > Categories | D1 |  |
| E. Categories › PR-E07 inactive category: are its products sellable? | D1 |  |
| E. Categories › PR-E08 rename "caategory 4" to "category 4" | D1 |  |
| G. Product ↔ other modules › PR-G01 receive 10 → sell 2 → return 1 → stock and COGS everywhere | D1 |  |
| G. Product ↔ other modules › PR-G02 P1 in a promotion: POS price shown and charged | D1 |  |
| G. Product ↔ other modules › PR-G03 P2 L/White sold via Social and shipped | D1 |  |
| G. Product ↔ other modules › PR-G05 plan limit message before the form is filled | D1 |  |
| H. Permissions and security › PR-H01 staff role on Products | D1 | auth/staff.json missing or expired: run `npm run auth:staff` |
| M. Mobile › PR-M01 products list on a phone: M-common + row actions reachable @mobile | D1 | device policy: not run on D1 |
| M. Mobile › PR-M02 Add Product drawer fits; Create reachable; numeric keypad @mobile | D1 | device policy: not run on D1 |
| M. Mobile › PR-M03 variant grid on a phone @mobile | D1 | device policy: not run on D1 |
| M. Mobile › PR-M04 image upload from camera / gallery @mobile | D1 |  |
| M. Mobile › PR-M05 Edit Product on a phone selects the category @mobile | D1 | device policy: not run on D1 |
| M. Mobile › PR-M06 Categories dialogs fit; Back closes them @mobile | D1 | device policy: not run on D1 |
| M. Mobile › PR-M07 Barcodes on a phone: Matrix width, numeric keypad, Print reachable @mobile | D1 | device policy: not run on D1 |
| M. Mobile › PR-M08 search runs from the keyboard "Go" key @mobile | D1 | device policy: not run on D1 |
| M. Mobile › PR-M09 rotation keeps search state @mobile | D1 | device policy: not run on D1 |
| M. Mobile › PR-M10 Export CSV downloads a .csv on Android Chrome @mobile | D1 | device policy: not run on D1 |

## 5xx responses seen

- `POST 500 https://app.ecombaba.xyz/api/v1/admin/products`

## Data created

| Record | Cleaned up | Note |
|---|---|---|
| SW PROD Bulk T2 | Yes | archived by the bulk action |
| SW PROD Simple T2 | see clean-up log | id 198 |
| SW PROD টি-শার্ট "Pro" & <b>x</b> 👕 T2 | see clean-up log | id 201 |
| SW PROD Variant T2 | see clean-up log | id 205 |

### Clean-up log

```
RUN T2
product #197 "SW PROD Bulk T2": archived
product #198 "SW PROD Simple T2 v2 B": archived
product #199 "SW PROD Price 0 T2": archived
product #200 "SW PROD Price 1e3 T2": archived
product #201 "SW PROD টি-শার্ট "Pro" & <b>x</b> 👕 T2": archived
product #202 "SW PROD LLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLL": archived
product #203 "SW PROD DoubleClick T2": archived
product #204 "SW PROD Brand T2": archived
product #205 "SW PROD Variant T2": archived
product #206 "SW PROD InCat T2": archived
product #207 "SW PROD Usage T2": archived
category "SW CAT <b>x</b> বাংলা T2": deleted
category "SW CAT A1 T2 R": kept (HTTP 422: still holds archived SW products)
category "SW CAT A T2": kept (HTTP 422: still holds archived SW products)
```
