# Section 17 · reports reconciliation: automated run

**Run:** 2026-12-02 00:09 UTC · https://app.ecombaba.xyz · spec `tests/17_reports_reconciliation.spec.ts`

| New bugs | Re-tests | Passed | Failed (triage) | Skipped |
|---|---|---|---|---|
| 0 | 2 | 4 | 3 | 0 |

## New bugs

None.

## Re-test table (known bugs, original IDs)

| ID | Status | Devices | Note |
|---|---|---|---|
| BUG-036 | Still Failing | D1 | {"refundKpi":6517,"ledgerSum":3258.33,"returnRate":25} |
| TJB-15 | Still Failing | D1 | {"range":"2026-11-03..2026-12-02","salesSummaryOrders":28,"orderReport":32,"ordersByOrderDate":28,"ordersByCreated":28} |

## Passed tests

- RP2-H03 Returns report refund = Σ Returns Ledger refunds; rate ≤ 100% [D1]
- RP2-H04 channels add up to net sales [D1]
- RP2-H07 Dashboard "sales channels active today" with no sales [D1]
- RP2-H08 today's Sales Summary includes this run's SW sales [D1]

## Failed assertions to triage

Failures not yet written up as a bug or re-test above. Check each one by hand before raising it.

| Test | Device | Error |
|---|---|---|
| RP2-H05 Customers report dues = Customers page "Has due" total | D1 | Error: expect(received).toBe(expected) // Object.is equality  Expected: 16958 |
| RP2-H06 hub "Orders today" = Orders "Today" tab | D1 | Error: expect(received).toBe(expected) // Object.is equality  Expected: 21 |

## Failed because of the bugs above

- RP2-H01/H02 Orders KPI = Orders report = orders data (last 30 days) @primary [D1]

## Observations

| Test | Device | Recorded |
|---|---|---|
| RP2-H01/H02 | D1 | {"range":"2026-11-03..2026-12-02","salesSummaryOrders":28,"orderReport":32,"ordersByOrderDate":28,"ordersByCreated":28} |
| RP2-H03 | D1 | {"refundKpi":6517,"ledgerSum":3258.33,"returnRate":25} |
| RP2-H04 | D1 | net 10605; channels 5680 + 4925 = 10605 |
| RP2-H05 | D1 | Customers report due ৳0; Σ customer due ৳16957.85 |
| RP2-H06 | D1 | hub "Orders today" 18; Orders Today tab 21 |
| RP2-H08 | D1 | today's net sales 6060; this run's SW sales ৳5520 (12 orders) |

## 5xx responses seen

- `GET 500 https://app.ecombaba.xyz/api/v1/admin/external-accounts`

## Data created

None.
