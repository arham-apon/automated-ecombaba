# Section 18 · action center followups: automated run

**Run:** 2026-12-02 00:09 UTC · https://app.ecombaba.xyz · spec `tests/18_action_center_followups.spec.ts`

| New bugs | Re-tests | Passed | Failed (triage) | Skipped |
|---|---|---|---|---|
| 0 | 5 | 8 | 0 | 0 |

## New bugs

None.

## Re-test table (known bugs, original IDs)

| ID | Status | Devices | Note |
|---|---|---|---|
| B1-02 | Still Failing | D1 | bell: "Notifications Out of stock alert Premium Panjabi reached 0 units Pending orders require review Unconfirmed customer orders need review Inter-branch transfer in " |
| B4-11 | Fixed | D1 | Dashboard 17 vs Action Center active 17 |
| P5-05 | Fixed | D1 | Dashboard 17 vs Action Center active 17 |
| S05-ALL | Still Failing | D1 | {"OPEN":17,"RESOLVED":5,"DISMISSED":1,"ALL":17} |
| S05-STORE | Fixed | D1 | 0 open alert(s) for deactivated store(s) — |

## Passed tests

- S05-ALL "ALL" tab = OPEN + RESOLVED + DISMISSED [D1]
- S05-STORE no alerts for a deactivated store [D1]
- B1-02 notifications bell shows real alerts only [D1]
- AC-E01 order-queue alert vs Orders "Needs attention" @primary [D1]
- AC-E02 SW product sold low by this run raised a Low alert [D1]
- AC-E03 "Receive Stock" link pre-selects product and store [D1]
- AC-E04 critical and high differ in text, not only colour [D1]
- AC-E05 Dashboard "N items need attention" = Action Center active [D1]

## Observations

| Test | Device | Recorded |
|---|---|---|
| AC-E01 | D1 | Action Center order queue 1; Orders "Needs attention" 21; summary 21 |
| AC-E02 | D1 | SW POS S2: alert false; SW PS2 S2: alert false |
| AC-E03 | D1 | Receive Stock → https://app.ecombaba.xyz/admin/inventory/purchase-orders?product_id=249&shop_id=4; product "" shown: true |
| AC-E04 | D1 | severity words on cards: highobservedlow, criticalobservedout, criticalobservedall, highobserved24 |

## 5xx responses seen

- `GET 500 https://app.ecombaba.xyz/api/v1/admin/external-accounts`

## Data created

None.
