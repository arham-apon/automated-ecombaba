# 18 · Action Center: follow-ups

**Written:** 2 Dec 2026. A follow-up to `05_action_center.md`, built from the automated runs of 30 Nov and the old bug files (`TJB_tests_bugs_found*`, `found bugs - plan 4`, `latest/bugs/*.md`).
It reads the same screens as `05_action_center.md` and adds the cross-checks with the new order sections (11–16). Read-only.

**New known bugs** (found by the automated runs; re-test them, do not report them again):

| ID | Short |
|---|---|
| S05-ALL | "ALL" tab shows only open alerts (ALL ≠ OPEN + RESOLVED + DISMISSED) |
| S05-STORE | Stock alerts raised for a deactivated store (SW Branch 2) |
| B1-02 | Bell shows made-up alerts ("Premium Panjabi", "Mirpur Branch") (still failing 30 Nov) |

| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| AC-E01 | P1 | Order-queue alert vs Orders "Needs attention" tab and `orders/summary.needs_attention` | The same orders, or each screen states its rule | 21 vs 1 with no explanation |
| AC-E02 | P1 | After a POS sale of an SW product drops it to ≤ threshold (sections 14 / 15 with real-sale tests on), its Low alert appears | Alert within the job interval | No alert |
| AC-E03 | P1 | Alert "Receive Stock" link carries `product_id` and `shop_id`, and the page it opens pre-selects them | Pre-filled | Empty form |
| AC-E04 | P2 | Severity wording: "critical" and "high" are visibly different (text, not only colour) | Distinct | Look alike (frontend §26) |
| AC-E05 | P2 | Dashboard "N items need attention" link opens Action Center with the same N | Same | P5-05 / B4-11 |

## Exit criteria
Every number checked here equals the same number on the Orders, Returns, Customers and Dashboard screens, or the screen says why it differs.
