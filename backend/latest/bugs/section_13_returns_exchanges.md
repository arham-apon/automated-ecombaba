# Section 13 · returns exchanges: automated run

**Run:** 2026-12-02 00:09 UTC · https://app.ecombaba.xyz · spec `tests/13_returns_exchanges.spec.ts`

| New bugs | Re-tests | Passed | Failed (triage) | Skipped |
|---|---|---|---|---|
| 2 | 7 | 12 | 4 | 11 |

## New bugs

### S13-01 · Classic POS refuses every sale: "The order date field must be a date before or equal to today"

- **Severity:** High
- **Found by:** RE-C03, RE-C04 on D1
- **Steps:**
  1. Open POS (in the morning, Dhaka time)
  2. Add a product, pay the exact amount in Cash
  3. Complete Sale
- **Expected:** Sale saved with today's date
- **Actual:** HTTP 422. The Date box shows 2026-12-02 (today in Dhaka) but its own limit is max="2026-12-01", one day behind; POS 2 sells normally at the same time
- **API proof:**

```json
{
  "success": false,
  "message": "The order date field must be a date before or equal to today.",
  "errors": {
    "order_date": [
      "The order date field must be a date before or equal to today."
    ]
  }
}
```

### S13-02 · Returns Ledger search treats "%" as a wildcard

- **Severity:** Low
- **Found by:** RE-A03 on D1
- **Steps:**
  1. Returns Ledger
  2. Search "%"
- **Expected:** Only requests containing "%"
- **Actual:** 20 rows

## Re-test table (known bugs, original IDs)

| ID | Status | Devices | Note |
|---|---|---|---|
| B2-16 | Fixed | D1 | Exchanges chip 8 vs server 8 (all pages) |
| B2-20 | Fixed | D1 | payout options: Cash, bKash, Nagad, Bank |
| B4-02 | Fixed | D1 | payout bKash → saved "bkash" |
| BUG-037 | Fixed | D1 | Exchanges chip rows: 8 (Exchange) |
| BUG-038 | Still Failing | D1 | Complete Return enabled with a reason of spaces: true (not pressed) |
| BUG-039 | Fixed | D1 | ORD-P-1796190813435540 after returning 1 of 3: status "delivered" |
| M1-15 | Still Failing | D1 | refund amount visible before Complete Return: false; first line + disabled at max: true |

## Passed tests

- A. Ledger › RE-A01/A02 subtitle = All = server; chips add up and filter @primary [D1]
- A. Ledger › RE-A03 search by request, order, phone, name, % [D1]
- A. Ledger › RE-A04 Refund / Diff per row = the API amount [D1]
- A. Ledger › RE-A05 View details shows items, reason, payout method, amount, who / when [D1]
- B. Return form › RE-B01 order picker lists only returnable orders [D1]
- B. Return form › RE-B02/B03 limits per line; refund shown before saving [D1]
- B. Return form › RE-B04 reason required; spaces refused; nothing selected refused [D1]
- B. Return form › RE-B05 payout methods include Nagad [D1]
- B. Return form › RE-B06 closing the form saves nothing [D1]
- C. Returns › RE-C01/C02 partial return, then over-return refused @primary [D1]
- C. Returns › RE-C06 bKash payout is kept [D1]
- D. Exchanges › RE-D04 replacement with 0 stock is refused [D1]

## Failed assertions to triage

Failures not yet written up as a bug or re-test above. Check each one by hand before raising it.

| Test | Device | Error |
|---|---|---|
| C. Returns › RE-C07 double-click Complete Return: one request | D1 | Error: expect(received).toBe(expected) // Object.is equality  Expected: 1 |
| D. Exchanges › RE-D01 same-price exchange moves stock both ways | D1 | Error: {"success":false,"message":"The items.0.exchange_product_id field is required.","errors":{"items.0.exchange_product_id":["The items.0.exchange_product_id field is required."]}}  expect(received).toBeLessThan(expected) |

## Failed because of the bugs above

- C. Returns › RE-C03 order discount shared on a partial return [D1]
- C. Returns › RE-C04 partial return of an order with transport: delivery not refunded silently [D1]

## Observations

| Test | Device | Recorded |
|---|---|---|
| RE-A01/A02 | D1 | {"sub":32,"chips":{"All":32,"Returns":24,"Exchanges":8},"server":32,"serverExchanges":8} |
| RE-A03 | D1 | {"RR-2026120211373524":1,"ORD-P-1795811132705794":1,"01700000096":1,"SW SMK":2,"%":20} |
| RE-A05 | D1 | details: {"reason":true,"payout":false,"amount":true,"who":false} |
| RE-A05 | D1 | return details window shows no payout method (the API stores refund_method) |
| RE-B01 | D1 | picker shows 10: all returnable |
| RE-D04 | D1 | 0-stock replacement offered in the picker: true |

## Skipped

| Test | Device | Reason |
|---|---|---|
| A. Ledger › RE-A06 date filter and Export | D1 |  |
| C. Returns › RE-C05 return on a part-paid order (BUG-031 / TJB-14) | D1 |  |
| C. Returns › RE-C08 two tabs return the last unit | D1 |  |
| C. Returns › RE-C09 customer, Dashboard, Reports and Activity Log after a return | D1 |  |
| D. Exchanges › RE-D02 cheaper exchange refunds the difference (BUG-034) | D1 |  |
| D. Exchanges › RE-D03 dearer exchange collects the difference | D1 |  |
| D. Exchanges › RE-D05 variant replacement offers a size / colour choice | D1 |  |
| D. Exchanges › RE-D06 order lines and stock labels after an exchange (BUG-035, B4-18) | D1 |  |
| M. Mobile › RE-M01 ledger on a phone @mobile | D1 | device policy: not run on D1 |
| M. Mobile › RE-M02/M04 return form on a phone: buttons ≥ 32 px; Back closes it @mobile | D1 | device policy: not run on D1 |
| M. Mobile › RE-M03 exchange replacement search on a phone @mobile | D1 |  |

## Data created

| Record | Cleaned up | Note |
|---|---|---|
| SW RET S2 | see clean-up log | id 248, 20 units; written off and archived in clean-up |
| ORD-P-1796190813435540 | see clean-up log | pos2 order; cancelled or fully returned in clean-up |
| return on ORD-P-1796190813435540 | see clean-up log | returns cannot be undone |
| ORD-P-1796190859030526 | see clean-up log | pos2 order; cancelled or fully returned in clean-up |
| ORD-P-1796190874855960 | see clean-up log | pos2 order; cancelled or fully returned in clean-up |
| SW RET B S2 | see clean-up log | id 249, 5 units; written off and archived in clean-up |
| ORD-P-1796190906174643 | see clean-up log | pos2 order; cancelled or fully returned in clean-up |
| SW RET Zero S2 | see clean-up log | id 250, 0 units; written off and archived in clean-up |
| ORD-P-1796190933006105 | see clean-up log | pos2 order; cancelled or fully returned in clean-up |

### Clean-up log

```
RUN S2
order ORD-P-1796190813435540 (delivered): fully returned (Cash refund recorded)
order ORD-P-1796190859030526: already returned
order ORD-P-1796190874855960 (delivered): fully returned (Cash refund recorded)
order ORD-P-1796190906174643 (delivered): fully returned (Cash refund recorded)
order ORD-P-1796190933006105 (delivered): fully returned (Cash refund recorded)
stock "SW RET S2": −20 → written off
stock "SW RET B S2": −5 → written off
product #248 "SW RET S2": archived
product #249 "SW RET B S2": archived
product #250 "SW RET Zero S2": archived
```
