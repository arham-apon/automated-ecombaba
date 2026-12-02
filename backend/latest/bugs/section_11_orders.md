# Section 11 · orders: automated run

**Run:** 2026-12-02 00:09 UTC · https://app.ecombaba.xyz · spec `tests/11_orders.spec.ts`

| New bugs | Re-tests | Passed | Failed (triage) | Skipped |
|---|---|---|---|---|
| 2 | 7 | 22 | 0 | 13 |

## New bugs

### S11-01 · Orders made with "Create Order" get no store, so they cannot be shipped

- **Severity:** Medium
- **Found by:** OR-C01/C05 on D1
- **Steps:**
  1. Orders → Create Order
  2. Save
- **Expected:** Assigned to the current store (Main Branch)
- **Actual:** shop_id empty; no control to assign one
- **API proof:**

```json
{
  "order": "ORD-S-1796190404956849",
  "shop_id": null
}
```

### S11-02 · Different district lists: Create Order has all districts, New Social Order only 6

- **Severity:** Low
- **Found by:** OR-C06 on D1
- **Steps:**
  1. Orders → Create Order: District list
  2. New Social Order: District list
- **Expected:** The same district list everywhere (also used by delivery charges and reports)
- **Actual:** Create Order 64 options, Social 7 options

## Re-test table (known bugs, original IDs)

| ID | Status | Devices | Note |
|---|---|---|---|
| B1-08 | Fixed | D1 | Escape closes the order window: true |
| B4-06 | Fixed | D1 | cancelled with ৳100 paid → payment_status "refund_due" |
| BUG-002 | Still Failing | D1 | 4 POS rows on page 1 show "12:00 AM" (checked 8 POS orders via API) |
| P1-02 | Fixed | D1 | Cancelled order actions: Issue Refund, Print Invoice, Issue Refund, Issue Refund; cancelled ORD-S-1796190500762556: Collect Payment offered false |
| P1-09 | Fixed | D1 | paid stored 100.55 for ৳100.55 |
| P1-10 | Fixed | D1 | Fee column hidden then reload → still hidden |
| TJB-07 | Still Failing | D1 | ORD-S-1796189353168933: payment words seen paid, due |

## Passed tests

- A. List, tabs, search › OR-A01 tab counts = orders/summary; All = sum of statuses @primary [D1]
- A. List, tabs, search › OR-A02 each status tab lists only that status [D1]
- A. List, tabs, search › OR-A03 search: number, numeric part, phone, +880, name, wildcards, <b> [D1]
- A. List, tabs, search › OR-A04 "Today" uses today in Dhaka; the 25 Dec order is not counted [D1]
- A. List, tabs, search › OR-A05 "Needs attention" rows show a reason [D1]
- A. List, tabs, search › OR-A06 rows per page, pager, "of N" = server [D1]
- A. List, tabs, search › OR-A07 Columns choice survives reload [D1]
- A. List, tabs, search › OR-A09 order APIs leak no staff records or secrets [D1]
- B. Order window › OR-B01 Paid + Due = Total; items = subtotal, for 5 orders [D1]
- B. Order window › OR-B02 POS order time is the real time, not 12:00 AM [D1]
- B. Order window › OR-B03 a cancelled order shows one payment state everywhere [D1]
- B. Order window › OR-B04 actions match the status; no payment on a cancelled order [D1]
- B. Order window › OR-B05 ?order=<id> deep link; unknown id is friendly [D1]
- B. Order window › OR-B06 Escape and Close close the order window [D1]
- C. Create Order › OR-C01/C05 create: total, status, reservation, store @primary [D1]
- C. Create Order › OR-C02 required fields and phone validation [D1]
- C. Create Order › OR-C04 double-click Create Order makes one order [D1]
- C. Create Order › OR-C03 delivery fee: negative, decimal, text [D1]
- C. Create Order › OR-C06 district list: Create Order vs Social Order vs New Customer [D1]
- D. Lifecycle › OR-D03 collect a part payment incl. decimals [D1]
- D. Lifecycle › OR-D06/D07 cancel a part-paid order; no payment afterwards [D1]
- E. Bulk and export › OR-E01 bulk bar offers no send to unconnected couriers [D1]

## Observations

| Test | Device | Recorded |
|---|---|---|
| OR-A01 | D1 | {"tabs":{"All orders":89,"Needs attention":21,"Today":5,"Pending":0,"Confirmed":17,"Shipped":0,"Delivered":38,"Returned":22,"Cancelled":12},"summary":{"needs_attention":21,"today":5,"pending":0,"confirmed":17,"shipped":0,"delivered":38,"returned":22,"cancelled":12,"fraud_review":0,"provisional":0,"delivered_with_due":4,"couriers":{"steadfast":0,"pathao":0,"redx":1,"carrybee":0,"unassigned":16},"ge |
| OR-A03 | D1 | {"ORD-P-1795284727313730":1,"1795284727313730":1,"01700000115":1,"+8801700000115":1,"zzzz-no-such":0,"%":0,"_":0} |
| OR-A04 | D1 | Today tab 5; API orders dated 2026-12-02: 5 (first 100) |
| OR-A05 | D1 | rows with no visible reason:  ORD-S-1795284867976331 Social Confirmed but not shipped for more than 4 hours N |
| OR-B01 | D1 | ORD-S-1793035585034294 (delivered): paid 300 + due 250 ≠ total 1000; the order has a return, but the window does not show the refunded amount next to the total |
| OR-B04 | D1 | {"Confirmed":["Print Invoice","Edit Order","Collect Payment","Cancel Order","Mark shipped"],"Delivered":["Print Invoice","Return or Exchange"],"Cancelled":["Issue Refund","Print Invoice","Issue Refund","Issue Refund"]} |
| OR-C02 | D1 | {"no phone":"HTTP not sent","phone 0171234":"HTTP 422","phone letters":"HTTP 422","no address":"HTTP not sent","no product":"button disabled"} |
| OR-C03 | D1 | {"-10":"0 → Delivery: ৳0.00","80.5":"80.5 → Delivery: ৳80.50","abc":"80.5 → Delivery: ৳80.50"} |
| OR-D03 | D1 | collect ৳100.55 → HTTP 200 |
| OR-E01 | D1 | bulk bar mentions couriers: none (none are connected) |

## Skipped

| Test | Device | Reason |
|---|---|---|
| A. List, tabs, search › OR-A08 "Same phone (this page)" groups orders by phone | D1 |  |
| D. Lifecycle › OR-D01 edit quantity / add line / change address | D1 |  |
| D. Lifecycle › OR-D02 edit phone to invalid / another customer (P1-03) | D1 |  |
| D. Lifecycle › OR-D04/D05 Mark shipped and delivered on an SW order | D1 |  |
| D. Lifecycle › OR-D08 illegal status moves | D1 |  |
| D. Lifecycle › OR-D09 two tabs: cancel vs collect payment | D1 |  |
| E. Bulk and export › OR-E02 export with a status filter | D1 | No Export button on Orders |
| E. Bulk and export › OR-E03 Print Selected Invoices opens a printable view | D1 |  |
| M. Mobile › OR-M01 list on a phone @mobile | D1 | device policy: not run on D1 |
| M. Mobile › OR-M02 all 9 status tabs reachable @mobile | D1 | device policy: not run on D1 |
| M. Mobile › OR-M03 order window actions reachable; Mark shipped on a phone @mobile | D1 | device policy: not run on D1 |
| M. Mobile › OR-M05 Back closes the order window @mobile | D1 | device policy: not run on D1 |
| M. Mobile › OR-M04 Create Order dialog on a phone @mobile | D1 |  |

## 5xx responses seen

- `GET 500 https://app.ecombaba.xyz/api/v1/admin/external-accounts`

## Data created

| Record | Cleaned up | Note |
|---|---|---|
| SW ORD S2 | see clean-up log | id 247, 20 units; written off and archived in clean-up |
| ORD-S-1796190404956849 | see clean-up log | manual order; cancelled or fully returned in clean-up |
| ORD-S-1796190468207437 | see clean-up log | manual order; cancelled or fully returned in clean-up |
| ORD-S-1796190489401590 | see clean-up log | manual order; cancelled or fully returned in clean-up |
| ORD-S-1796190500762556 | see clean-up log | manual order; cancelled or fully returned in clean-up |

### Clean-up log

```
RUN S2
order ORD-S-1796190404956849 (confirmed): cancelled
order ORD-S-1796190468207437 (confirmed): cancelled
order ORD-S-1796190489401590 (confirmed): cancelled
order ORD-S-1796190500762556: already cancelled
stock "SW ORD S2": −20 → written off
product #247 "SW ORD S2": archived
```
