# Section 06 · offline operations: automated run

**Run:** 2026-11-30 06:57 UTC · https://app.ecombaba.xyz · spec `tests/06_offline_operations.spec.ts`

| New bugs | Re-tests | Passed | Failed (triage) | Skipped |
|---|---|---|---|---|
| 1 | 2 | 2 | 2 | 16 |

## New bugs

### S06-01 · Offline Operations API now returns HTTP 500 (was 404)

- **Severity:** High
- **Found by:** OF-A01 on D1
- **Steps:**
  1. Open /admin/offline-operations
- **Expected:** Device table and refund actions load
- **Actual:** HTTP 500: "An unexpected server error occurred."; both panels show errors
- **API proof:**

```json
{
  "success": false,
  "message": "An unexpected server error occurred."
}
```
- **Screenshots:**
  - [OF-A01_D1.png](../../latest/screenshots/06_offline_operations/OF-A01_D1.png)
  - [OF-A01_M1.png](../../latest/screenshots/06_offline_operations/OF-A01_M1.png)

## Re-test table (known bugs, original IDs)

| ID | Status | Devices | Note |
|---|---|---|---|
| B4-10 | Still Failing | D1 | GET /api/v1/admin/offline-operations → HTTP 500 (was 404 on 22 Nov); page: "An unexpected server error occurred." |
| B4-22 | Still Failing | D1 | 5 pings / 65 s, 4 aborted |

## Passed tests

- A. Page and API health › OF-A02 wording when the API really fails: "Couldn't load, Retry", not "check the connection" [D1]
- A. Page and API health › OF-A03 Refresh reloads without duplicate requests [D1]

## Failed because of the bugs above

- A. Page and API health › OF-A01 page data loads (200) or shows an empty state @primary [D1]
- B. Device registration and heartbeat › OF-B04 pos/ping: one per interval, none aborted [D1]

## Observations

| Test | Device | Recorded |
|---|---|---|
| OF-A02 | D1 | forced 503 → "Observability & Recovery Offline Operations Monitor store connectivity states, offline session boundaries, victim order refunds, and lost-device recovery protocols. Refresh Something went wrong. Refresh Store Connectivit"; retry/refresh buttons 2 |
| OF-A03 | D1 | Refresh → 1 request(s) |
| OF-B01 | D1 | POS storage keys: ecombaba-offline-active-tenant-id, hajjmart-commerce-device-v2:2, tenant:2:hajjmart-pos-terminal-v1 |
| OF-B04 | D1 | 5 pings in 65 s, gaps 15,15,15,15 s, aborted 4 |

## Skipped

| Test | Device | Reason |
|---|---|---|
| B. Device registration and heartbeat › OF-B01 POS registers this browser as a device | D1 | Device table not loading (OF-A01) |
| B. Device registration and heartbeat › OF-B02 second device with limit 1 → clear message | D1 |  |
| B. Device registration and heartbeat › OF-B03 heartbeat stops → state Offline / Stale | D1 |  |
| B. Device registration and heartbeat › OF-B05 revoke a device | D1 |  |
| C. Offline sale and sync › OF-C01 / OF-C05 offline POS: sale UI available, cart survives a reload while offline | D1 | Offline tests need the owner's OK: set RUN_OFFLINE_TESTS=true |
| C. Offline sale and sync › OF-C02 back online: synced once, order time = sale time | D1 | Offline tests need the owner's OK: set RUN_OFFLINE_TESTS=true |
| C. Offline sale and sync › OF-C03 offline last unit vs online Social order → reconciliation | D1 | Offline tests need the owner's OK: set RUN_OFFLINE_TESTS=true |
| C. Offline sale and sync › OF-C04 resolve a reconciliation item once | D1 | Offline tests need the owner's OK: set RUN_OFFLINE_TESTS=true |
| C. Offline sale and sync › OF-C06 offline sale then sign-out | D1 | Offline tests need the owner's OK: set RUN_OFFLINE_TESTS=true |
| C. Offline sale and sync › OF-C07 split payment / discount / coupon offline | D1 | Offline tests need the owner's OK: set RUN_OFFLINE_TESTS=true |
| C. Offline sale and sync › OF-C08 long offline period | D1 | Offline tests need the owner's OK: set RUN_OFFLINE_TESTS=true |
| C. Offline sale and sync › OF-C09 Finance after sync | D1 | Offline tests need the owner's OK: set RUN_OFFLINE_TESTS=true |
| D. Permissions and security › OF-D01 staff access to devices / reconciliation | D1 | auth/staff.json missing or expired: run `npm run auth:staff` |
| M. Mobile › OF-M01 page on a phone; device table cards or sticky column @mobile | D1 | device policy: not run on D1 |
| M. Mobile › OF-M02 Android airplane mode sale @mobile | D1 |  |
| M. Mobile › OF-M03 browser backgrounded during sync @mobile | D1 |  |

## 5xx responses seen

- `GET 500 https://app.ecombaba.xyz/api/v1/admin/offline-operations`
- `GET 503 https://app.ecombaba.xyz/api/v1/admin/offline-operations`

## Data created

None.
