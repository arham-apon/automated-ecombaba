/**
 * 06 · Offline Operations — section wise plan/06_offline_operations.md (OF-A01 … OF-M03).
 * Section C (offline sale / sync) runs ONLY with RUN_OFFLINE_TESTS=true, and only
 * via Playwright's context.setOffline(true) on a test browser — never on a real till.
 */
import { test, expect } from '../fixtures/base.ts';
import { gotoAdmin } from '../pages/common.ts';
import { reportBug, retest, dualWidthShots } from '../helpers/report.ts';
import { markSectionRan } from '../helpers/registry.ts';
import { runMCommon, expectMCommon, tablesResponsive } from '../helpers/m-common.ts';

const SECTION = '06_offline_operations';
const OFFLINE_OK = process.env.RUN_OFFLINE_TESTS === 'true';
test.beforeAll(({}, info) => markSectionRan(SECTION, info.project.name));

const openPage = async (page: import('@playwright/test').Page) => {
  await gotoAdmin(page, '/admin/offline-operations', 'Offline Operations');
  await page.waitForTimeout(2500);
};

/* ═══════════════ A. Page and API health ═══════════════ */
test.describe('A. Page and API health', () => {
  test('OF-A01 page data loads (200) or shows an empty state @primary', async ({ page, api }) => {
    await openPage(page);
    const hits = api.captured.filter((c) => c.method === 'GET' && c.path === '/api/v1/admin/offline-operations');
    const r = hits.find((h) => h.status >= 400) ?? hits[0] ?? { status: 0, json: null };
    const text = (await page.locator('main').last().innerText()).replace(/\s+/g, ' ');
    retest('B4-10', r.status === 200 ? 'Fixed' : 'Still Failing', `GET /api/v1/admin/offline-operations → HTTP ${r.status} (was 404 on 22 Nov); page: "${text.match(/An unexpected[^.]*\.|unavailable[^.]*\./)?.[0] ?? ''}"`);
    if (r.status >= 500)
      reportBug({ key: 'A01-500', severity: 'High', title: 'Offline Operations API now returns HTTP 500 (was 404)', steps: ['Open /admin/offline-operations'], expected: 'Device table and refund actions load', actual: `HTTP ${r.status}: "${(r.json as any)?.message ?? ''}"; both panels show errors`, apiProof: r.json, screenshots: await dualWidthShots(page, 'OF-A01') });
    expect(r.status).toBe(200);
  });

  test('OF-A02 wording when the API really fails: "Couldn\'t load, Retry", not "check the connection"', async ({ page }) => {
    await page.route('**/api/v1/admin/offline-operations**', (route) => route.fulfill({ status: 503, body: '{"success":false}' , contentType: 'application/json' }));
    await openPage(page);
    const text = (await page.locator('main').last().innerText()).replace(/\s+/g, ' ');
    const blamesConnection = /check (your|the) connection|network error/i.test(text);
    const hasRetry = await page.getByRole('button', { name: /Retry|Refresh/ }).count();
    test.info().annotations.push({ type: 'facts', description: `forced 503 → "${text.slice(0, 220)}"; retry/refresh buttons ${hasRetry}` });
    expect.soft(blamesConnection, 'does not blame the connection while online').toBe(false);
    expect.soft(hasRetry).toBeGreaterThan(0);
    await page.unroute('**/api/v1/admin/offline-operations**');
  });

  test('OF-A03 Refresh reloads without duplicate requests', async ({ page }) => {
    await openPage(page);
    const calls: string[] = [];
    page.on('request', (r) => { if (r.url().includes('/admin/offline-operations')) calls.push(r.url()); });
    await page.getByRole('button', { name: 'Refresh' }).first().click();
    await page.waitForTimeout(2500);
    test.info().annotations.push({ type: 'facts', description: `Refresh → ${calls.length} request(s)` });
    expect.soft(calls.length).toBe(1);
  });
});

/* ═══════════════ B. Devices and heartbeat ═══════════════ */
test.describe('B. Device registration and heartbeat', () => {
  test('OF-B01 POS registers this browser as a device', async ({ page }) => {
    await gotoAdmin(page, '/admin/pos');
    await page.waitForTimeout(4000);
    const keys = await page.evaluate(() => Object.keys(localStorage).filter((k) => /pos|device|terminal|offline/i.test(k)));
    test.info().annotations.push({ type: 'facts', description: `POS storage keys: ${keys.join(', ') || 'none'}` });
    await openPage(page);
    const text = (await page.locator('main').last().innerText()).replace(/\s+/g, ' ');
    test.skip(/unexpected server error|unavailable/i.test(text), 'Device table not loading (OF-A01)');
    expect.soft(text).toMatch(/Main Branch/);
  });

  test.fixme('OF-B02 second device with limit 1 → clear message', async () => {
    // Needs a second signed-in browser profile; the device limit is owner-controlled.
  });
  test.fixme('OF-B03 heartbeat stops → state Offline / Stale', async () => {
    // Needs the device table (OF-A01) and N minutes of waiting.
  });

  test('OF-B04 pos/ping: one per interval, none aborted', async ({ page }) => {
    const pings: number[] = [];
    let aborted = 0;
    page.on('request', (r) => { if (/pos\/ping|heartbeat/.test(r.url())) pings.push(Date.now()); });
    page.on('requestfailed', (r) => { if (/pos\/ping|heartbeat/.test(r.url())) aborted++; });
    await gotoAdmin(page, '/admin/pos');
    await page.waitForTimeout(65_000);
    const gaps = pings.slice(1).map((t, i) => Math.round((t - pings[i]) / 1000));
    test.info().annotations.push({ type: 'facts', description: `${pings.length} pings in 65 s, gaps ${gaps.join(',')} s, aborted ${aborted}` });
    retest('B4-22', aborted ? 'Still Failing' : 'Fixed', `${pings.length} pings / 65 s, ${aborted} aborted`);
    expect.soft(aborted).toBe(0);
  });

  test.fixme('OF-B05 revoke a device', async () => {
    // Device table not loading (OF-A01); no revoke action reachable.
  });
});

/* ═══════════════ C. Offline sale and sync (owner opt-in) ═══════════════ */
test.describe('C. Offline sale and sync', () => {
  test.skip(!OFFLINE_OK, 'Offline tests need the owner\'s OK: set RUN_OFFLINE_TESTS=true');

  test('OF-C01 / OF-C05 offline POS: sale UI available, cart survives a reload while offline', async ({ page, context }) => {
    await gotoAdmin(page, '/admin/pos');
    await page.waitForTimeout(4000);
    await context.setOffline(true);
    try {
      await page.waitForTimeout(1500);
      const offlineUi = (await page.locator('body').innerText()).match(/offline|provisional|not connected/i)?.[0];
      test.info().annotations.push({ type: 'facts', description: `POS offline indicator: ${offlineUi ?? 'none'}` });
      const tile = page.getByRole('region', { name: 'Products' }).getByRole('button', { name: /^Add SW / }).first();
      test.skip((await tile.count()) === 0, 'No in-stock SW product tile in POS to use offline');
      await tile.click();
      const cartBefore = (await page.locator('body').innerText()).match(/SW [^\n]+/)?.[0];
      await page.reload().catch(() => {});
      await page.waitForTimeout(3000);
      const survived = cartBefore ? (await page.locator('body').innerText()).includes(cartBefore) : false;
      test.info().annotations.push({ type: 'facts', description: `cart line "${cartBefore}" after offline reload: ${survived}` });
      expect.soft(survived, 'offline cart survives a reload').toBe(true);
    } finally {
      await context.setOffline(false);
    }
  });
  for (const id of ['OF-C02 back online: synced once, order time = sale time', 'OF-C03 offline last unit vs online Social order → reconciliation', 'OF-C04 resolve a reconciliation item once', 'OF-C06 offline sale then sign-out', 'OF-C07 split payment / discount / coupon offline', 'OF-C08 long offline period', 'OF-C09 Finance after sync']) {
    test.fixme(id, async () => {
      // Needs completing a POS sale offline (payment step) and the device / reconciliation table (OF-A01 is 500).
    });
  }
});

/* ═══════════════ D. Permissions ═══════════════ */
test.describe('D. Permissions and security', () => {
  test('OF-D01 staff access to devices / reconciliation', async ({ staffPage }) => {
    await openPage(staffPage);
    test.info().annotations.push({ type: 'facts', description: `staff page: "${(await staffPage.locator('main').last().innerText()).replace(/\s+/g, ' ').slice(0, 160)}"` });
  });
});

/* ═══════════════ M. Mobile ═══════════════ */
test.describe('M. Mobile', () => {
  test('OF-M01 page on a phone; device table cards or sticky column @mobile', async ({ page }) => {
    await openPage(page);
    const results = await runMCommon(page, { reload: false });
    expectMCommon(results, `offline ops ${test.info().project.name}`);
    const t = await tablesResponsive(page);
    expect.soft(t.pass, JSON.stringify(t.details)).toBe(true);
  });
  test.fixme('OF-M02 Android airplane mode sale @mobile', async () => {
    // Real phone: by hand (same as OF-C01 / C02).
  });
  test.fixme('OF-M03 browser backgrounded during sync @mobile', async () => {
    // Real phone: by hand.
  });
});
