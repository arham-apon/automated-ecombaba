# 03 · Promotions: ultimate test plan

**Scope:** `/admin/promotions` (list, chips All / Public Sale / Coupon, search "Promotion title or coupon code", Create Promotion, open a promotion to edit / pause / activate), and every place a promotion acts:
- POS (`/admin/pos`), POS 2 (`/admin/pos2`), New Social Order (coupon box), Edit Order
- website checkout (if a storefront exists)
- Orders, Reports > Promotions, Finance Summary (Discounts), Activity Log

**Create form today:**
- Type: **Public Sale** ("applies automatically when active") or **Coupon** ("customers enter the code at checkout only")
- Campaign title *, Coupon code *
- Discount type * (Percentage / Fixed amount), Discount amount *
- Rule text: "applies only when its discount is lower than the product price. If several match, the highest valid discount wins."
- Apply to * (All products / Selected products / Selected subcategories)
- Start date, End date (optional), More options → Description

**Existing promotions (all paused):**

| Name | Type | Value | Applies to |
|---|---|---|---|
| QA Future Coupon `QAFUT` | Coupon | ৳30 | all |
| QA Only Coupon `QAONLY` | Coupon | ৳80 | 1 product |
| OV Coupon Big `OVBIG` | Coupon | ৳5,000 | 1 product |
| OV Coupon `OVCODE` | Coupon | ৳100 | all, 1 used |
| OV Sale 10 | Public Sale | 10% | 1 product |

## Known bugs to re-test
| ID | Short |
|---|---|
| P5-01 | Active Public Sale never applied in POS, POS 2, Social |
| P5-02 | POS 2 loses an applied coupon when the customer is typed |
| P5-06 | One vague error "Promotion couldn't be saved"; ৳5,000 coupon on a ৳450 product accepted |
| T3-01 | Coupon invalidated after apply → POS 2 completes at the discounted price, rest becomes silent debt |
| T3-02 | Edited coupon value not refreshed in POS 2 |
| T3-11 | Coupon that starts tomorrow shown as "active" |
| P5-03 | Promotion create / pause / activate not in the Activity Log |
| frontend §24 | Paused and active look alike; no dates in the list |

## Test data
- Products: `SW PROMO A` ৳500 (cost 300), `SW PROMO B` ৳1,000, a variant product (QA Variant Tee) and a cheap one (category 1 T version 3, ৳19.98).
- Customers: 2 test phones.
- Promotions are created with the prefix `SW PROMO`. Pause every one at the end.

---

## A. Create: validation

| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| PM-A01 | P1 | Empty title; spaces-only title; title 255 / 1,000 characters; `<b>` / Bangla | Required and length rules; escaped text | — |
| PM-A02 | P1 | Coupon code: empty, spaces, lowercase `swcode` (then use `SWCODE` at checkout), duplicate of `OVCODE`, duplicate with a different case, emoji, 1 character, 50 characters, with a space inside | Duplicate refused (case-insensitive); case-insensitive matching or a stated rule | Two coupons with the same code |
| PM-A03 | P1 | Percentage: 0, 0.5, 10, 33.333, 99, 100, 101, −10, `abc`, 1e3 | 1–100 allowed (or 1–99); others refused with a clear message (not the vague P5-06) | 100%+ accepted → free or negative totals |
| PM-A04 | P1 | Fixed: 0, 0.01, 99.99, = product price, > product price (৳5,000 on ৳500), negative, huge (1e17) | > price warned (the rule says it won't apply); huge refused with no raw error (B2-03 pattern) | Coupon that can never apply saved silently |
| PM-A05 | P1 | Dates: start today; start tomorrow; end yesterday; end before start; same day; empty both; start in 2099 | End < start refused; future start shown as **Scheduled**, not "active" (T3-11) | — |
| PM-A06 | P1 | Apply to Selected products with none selected; Selected subcategories with none | Refused | Promotion on nothing |
| PM-A07 | P1 | Double-click Create Promotion | One promotion | — |
| PM-A08 | P2 | Description 2,000 characters, `<script>` | Escaped | — |

## B. List, edit, pause, activate

| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| PM-B01 | P1 | List shows type, code, value, scope, status, uses, **dates** | Dates visible (frontend §24); status clearly differs (Active / Paused / Scheduled / Expired) | — |
| PM-B02 | P1 | Chips All / Public Sale / Coupon; search by title and by code | Correct | — |
| PM-B03 | P1 | Edit value 10% → 15% while a POS / POS 2 / Social cart has the coupon applied | Cart refreshes or the sale is blocked with a clear message; displayed = charged (T3-02) | — |
| PM-B04 | P1 | Pause a coupon after it was applied in an open cart, then complete the sale | Clear message; nothing becomes silent debt (T3-01) | — |
| PM-B05 | P1 | Activate / Pause / Activate quickly; two tabs editing the same promotion | Final state correct; no lost update | — |
| PM-B06 | P1 | Expired promotion (end yesterday) | Shown Expired; not applied anywhere | — |
| PM-B07 | P2 | Delete a promotion (if offered): unused vs used | Used ones archived, not deleted (orders keep the history) | — |
| PM-B08 | P1 | Activity Log: create, edit, pause, activate, delete | One line each with before / after (P5-03) | — |

## C. Public Sale applied automatically

| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| PM-C01 | P1 | Activate `SW PROMO Sale 10%` on `SW PROMO A` (৳500) | POS card, POS 2 tile, Social product list, Edit Order "Add product" show ৳450 or the original price with the discount | Not applied (P5-01) |
| PM-C02 | P1 | Sell it in POS, POS 2, Social | Order line shows ৳500 − ৳50; order discount field; Reports > Promotions counts it; Finance Discounts counts it **once** (B2-01) | — |
| PM-C03 | P1 | Two sales on one product: 10% and ৳100 fixed (= 20%) | The highest valid one wins (৳100); only one applied | Both stacked |
| PM-C04 | P1 | Sale on "Selected subcategories": product in a child category; product in the parent only | Child category's product discounted; rule for parent stated | — |
| PM-C05 | P1 | Sale on a variant product | Each variant discounted on its own price | Parent price used |
| PM-C06 | P1 | Sale + manual discount in POS; sale + coupon | Stacking rule stated and applied the same in every channel | — |
| PM-C07 | P1 | Public Sale on wholesale mode in POS 2 (পাইকারি) | Rule stated (retail only?) | — |
| PM-C08 | P2 | Discount making the price < cost | Warning to the admin when creating (margin) | — |

## D. Coupon

| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| PM-D01 | P1 | Apply `SWCODE` (৳100, all products) in Social, POS 2 and POS (if POS has a coupon box) | Discount applied once; total correct | — |
| PM-D02 | P1 | Lowercase / spaces / wrong code / paused / expired / future / product not in scope | A clear message for each | Generic error |
| PM-D03 | P1 | Coupon ৳100 on a ৳19.98 item | Refused ("discount must be lower than the price") or capped at the item price | Negative total |
| PM-D04 | P1 | Use limit (if More options has limits) or `used` count: use it twice | `used` +1 per order; limits enforced | — |
| PM-D05 | P1 | Apply, then change the customer (P5-02), cart quantity, or remove the product | Coupon kept or re-validated visibly | Silently dropped server-side vs screen |
| PM-D06 | P1 | Cancel / return an order that used a coupon | Use count rule; the refund equals the discounted price (not the list price, RE-11) | Refund larger than paid |
| PM-D07 | P2 | Brute force: 20 wrong codes in a row | Rate limit or a captcha | — |

## E. Reports and Finance
| ID | Pri | Steps | Expected |
|---|---|---|---|
| PM-E01 | P1 | Reports > Promotions after PM-C02 / PM-D01 | Uses, discount given, revenue with promotion, per promotion; manual discounts **not** counted as promotions |
| PM-E02 | P1 | Finance Summary Discounts vs Reports discounts vs order discount fields | Same total; subtracted once |
| PM-E03 | P2 | Promotion ROI / order lift (if shown) | Calculation stated, no NaN / Infinity |

## M. Mobile (run M-common, plus)

| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| PM-M01 | P1 | Promotions list on 375 px: dates and status visible | Readable cards | Status bar stretched (frontend) |
| PM-M02 | P1 | Create form on a phone: type cards, selects, **date pickers** (Android native), product picker for "Selected products" (results not hidden), Create button sticky | Usable | Picker results under other sections (M1-01 pattern) |
| PM-M03 | P1 | Apply a coupon in Social Orders on a phone (keyboard over the field, "Apply" button reachable) | Works | Button under the keyboard |
| PM-M04 | P1 | Public Sale price on POS / POS 2 tiles on a phone | Discounted price visible, not clipped | — |
| PM-M05 | P2 | Android Back in the create form | Asks before losing input | Leaves the page (M1-08) |

## Exit criteria
A promotion applies the same way in every channel. Displayed = charged = recorded. Discounts are counted once in Reports and Finance. Every change is logged.
