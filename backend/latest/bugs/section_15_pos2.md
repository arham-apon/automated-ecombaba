# Section 15 · pos2: automated run

**Run:** 2026-12-02 00:09 UTC · https://app.ecombaba.xyz · spec `tests/15_pos2.spec.ts`

| New bugs | Re-tests | Passed | Failed (triage) | Skipped |
|---|---|---|---|---|
| 1 | 4 | 13 | 1 | 5 |

## New bugs

### S15-01 · POS 2 lets a 1-unit product be added twice

- **Severity:** High
- **Found by:** P2-B01/B02 on D1
- **Steps:**
  1. POS 2
  2. Add "ZZ One Left Tee" (1 in stock) twice
- **Expected:** Second add blocked with a message
- **Actual:** Cart total ৳600 (= 2 units)

## Re-test table (known bugs, original IDs)

| ID | Status | Devices | Note |
|---|---|---|---|
| B1-06 | Fixed | D1 | in-stock filter: 23 of 23 cards, 0 with stock 0 |
| B1-07 | Still Failing | D1 | best sellers 23 cards vs all 23 |
| L1-14 | Fixed | D1 | typed "SW PS2 Cust S2" → order customer "SW PS2 Cust S2" |
| T3-05 | Fixed | D1 | POS 2 variant cards at ৳0: none |

## Passed tests

- A. Catalogue › P2-A01 counter = cards; card price / stock = products API @primary [D1]
- A. Catalogue › P2-A02 search: name, lowercase, Bangla, SKU, nonsense [D1]
- A. Catalogue › P2-A03 sort by price is numeric [D1]
- A. Catalogue › P2-A04/A05 "in stock" filters; "best sellers" differs from "all" [D1]
- A. Catalogue › P2-A06 category chip filters; every chip reachable [D1]
- A. Catalogue › P2-A07 variant cards never show ৳0 [D1]
- B. Cart › P2-B03 retail → wholesale reprices; never ৳0 [D1]
- B. Cart › P2-B04 discount: taka, %, 100 %, 101 %, negative [D1]
- B. Cart › P2-B05 carts never mix [D1]
- B. Cart › P2-B06 reload with a cart: restored or cleanly empty [D1]
- C. Sales › P2-C01 cash sale: success, order, stock −1, card updated @primary [D1]
- C. Sales › P2-C02 typed customer is kept on the order [D1]
- C. Sales › P2-C03 double-click pay: one order [D1]

## Failed because of the bugs above

- B. Cart › P2-B01/B02 same item twice = one line; adding above stock is blocked [D1]

## Observations

| Test | Device | Recorded |
|---|---|---|
| P2-A02 | D1 | {"QA100":1,"qa100":1,"টি":1,"OV-100":1,"zzzz-none":0} |
| P2-B03 | D1 | QA100 cart: retail ৳500, wholesale ৳500 |
| P2-B04 | D1 | {"৳50":450,"৳-10":500,"৳600":0} |
| P2-B05 | D1 | cart A ৳500, cart B ৳450; tabs ১ · খালি \| 2 · ৳500 \| 3 · ৳450 |
| P2-B06 | D1 | before reload ৳500; tabs after reload: ১ · ৳500 |

## Skipped

| Test | Device | Reason |
|---|---|---|
| B. Cart › P2-B07 invalid customer mobile refused before paying | D1 |  |
| C. Sales › P2-C04 last unit in two tabs | D1 |  |
| M. Mobile › P2-M01 POS 2 on a phone: cards, cart and pay reachable @mobile | D1 | device policy: not run on D1 |
| M. Mobile › P2-M02 category chips reachable @mobile | D1 | device policy: not run on D1 |
| M. Mobile › P2-M03 laptop: pay button visible without scrolling @primary | D1 | Laptop size only |

## Data created

| Record | Cleaned up | Note |
|---|---|---|
| SW PS2 S2 | see clean-up log | id 252, 20 units; written off and archived in clean-up |
| ORD-P-1796191295215957 | see clean-up log | pos2 order; cancelled or fully returned in clean-up |
| ORD-P-1796191309598886 | see clean-up log | pos2 order; cancelled or fully returned in clean-up |
| ORD-P-1796191320431600 | see clean-up log | pos2 order; cancelled or fully returned in clean-up |

### Clean-up log

```
RUN S2
order ORD-P-1796191295215957 (delivered): fully returned (Cash refund recorded)
order ORD-P-1796191309598886 (delivered): fully returned (Cash refund recorded)
order ORD-P-1796191320431600 (delivered): fully returned (Cash refund recorded)
stock "SW PS2 S2": −20 → written off
product #252 "SW PS2 S2": archived
```
