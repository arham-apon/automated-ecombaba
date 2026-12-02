# 06 · Offline Operations: ultimate test plan

**Scope:**
- `/admin/offline-operations`: "Store Connectivity & Device Status" (Store, State, Device, Heartbeat, Last sync, Provisional, Action) and "Reconciliation Refund Actions" (victim orders, payment refunds)
- POS offline mode: the "offline sale" note field in POS, the "Sync state · All synced" line on the sale-complete screen, the POS device ID in browser storage, `pos/ping` heartbeats
- Plan: `offline.devices` 0 / 1 (enabled)

**Status today:** `GET /api/v1/admin/offline-operations` → **404**, and the page says "Offline operations data is unavailable right now. Check the connection…" (B4-10, still there on 22 Nov with the plan enabled). **Most of this plan can run only after B4-10 is fixed.** Run section A first to confirm.

**Earlier rule:** "do not test slow-network / offline". This plan needs offline tests, so **get the owner's OK first**. Use only the browser's offline switch (DevTools > Network > Offline) on a test device. Never on a real till.

## Known bugs
| ID | Short |
|---|---|
| B4-10 | Page calls a missing address; blames the connection |
| B4-22 | POS keeps sending an aborted `pos/ping` |
| frontend §27 | Unstyled error, empty table with no empty state, jargon ("victim order", "Provisional") |

---

## A. Page and API health
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| OF-A01 | P1 | Open the page; Network tab | Data loads (200); empty state "No devices registered" if none | 404 (B4-10) |
| OF-A02 | P1 | Error state wording when the API really fails (block the request) | "Couldn't load, Retry", not "check the connection" when online | — |
| OF-A03 | P2 | Refresh button (if any) | Reloads, no duplicate requests | — |

## B. Device registration and heartbeat
| ID | Pri | Steps | Expected |
|---|---|---|---|
| OF-B01 | P1 | Open POS on device 1: device registered? (POS terminal id `tenant:2:hajjmart-pos-terminal-v1` in local storage) | Appears in the device table with store, state Online, heartbeat time |
| OF-B02 | P1 | Open POS on device 2 (another browser / profile) with the limit 1 | Clear "device limit reached (1/1)" message; or device 1 replaced with a warning |
| OF-B03 | P1 | Close POS on device 1 → heartbeat stops → after N minutes state becomes Offline / Stale | State changes; "Last seen" correct in Asia/Dhaka |
| OF-B04 | P2 | Heartbeat spam: `pos/ping` frequency and aborted requests (B4-22) | One ping per interval, none aborted |
| OF-B05 | P2 | De-register / revoke a device (Action column) | Device removed; its unsynced sales handled (warned first) |

## C. Offline sale and sync (owner's OK)
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| OF-C01 | P1 | POS: go Offline, make a cash sale of 1 × `SW INV Tee`, note "QA offline" | Sale saved locally; receipt marked provisional; stock shown with a pending mark | Sale lost; error |
| OF-C02 | P1 | Back online | Sync within N seconds; one order created; order time = time of sale (not sync time); "All synced"; device row shows Last sync | Duplicate order; time = sync time |
| OF-C03 | P1 | Offline sale of the last unit while an online Social order takes the same unit | Conflict on sync: one "victim" order; it appears in "Reconciliation Refund Actions" with a clear action | Negative stock with no flag |
| OF-C04 | P1 | Resolve a reconciliation item (refund / cancel victim order) | Order cancelled or refunded once; Finance refund line; Activity Log | Double refund |
| OF-C05 | P1 | 3 offline sales, then reload the page **before** reconnecting | Sales survive the reload (stored safely, as the page promises) | Lost |
| OF-C06 | P1 | Offline sale, then sign out / session expiry, then online | Sales still sync, or a clear message on next sign-in | Silently lost |
| OF-C07 | P2 | Offline with a split payment, a discount, a coupon | Synced as entered (compare BUG-001) | — |
| OF-C08 | P2 | Offline for a long period (change the device clock? only with OK) | Order dates correct | — |
| OF-C09 | P1 | Finance after sync: one Money In per synced payment, right account | Exact |

## D. Permissions and security
- Only admins can see devices and resolve reconciliation items.
- Offline data stored in the browser is not readable by other workspaces on the same device.

## M. Mobile (run M-common, plus)
| ID | Pri | Steps | Expected | Bug if |
|---|---|---|---|---|
| OF-M01 | P1 | Page on 375 px: the 7-column device table | Cards or a scrollable table with a sticky store column | Cut off |
| OF-M02 | P1 | POS on an Android phone as the offline device: airplane mode on → sale → airplane mode off | Same as OF-C01 / C02 | Phone-only failure (e.g. storage limit) |
| OF-M03 | P2 | Android puts the browser in the background during sync | Sync resumes on return | — |

## Exit criteria
The page loads. Every offline sale syncs exactly once, with the right time and payment. Conflicts are listed and can be resolved once. Devices are counted against the plan limit.
