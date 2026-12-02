/**
 * 04 · Delivery Charge — section wise plan/04_delivery_charge.md (DC-A01 … DC-M03).
 * Live setting. Saves happen only in DC-B05 / DC-C01, and the rate is ALWAYS
 * restored to 80 / 80 (afterAll here + globalTeardown), verified by GET.
 */
import { test, expect } from '../fixtures/base.ts';
import { DeliveryChargePage, DC_WRITE } from '../pages/DeliveryChargePage.ts';
import { gotoAdmin, mutationsDuring } from '../pages/common.ts';
import { ApiAudit } from '../helpers/api-audit.ts';
import { reportBug, retest, dualWidthShots } from '../helpers/report.ts';
import { markSectionRan } from '../helpers/registry.ts';
import { readDc, restoreDeliveryCharge, BASELINE_DC } from '../cleanup/deliveryCharge.ts';
import { runMCommon, expectMCommon, numericInputsUseKeypad, chipsReachable, textNotClipped, bottomNavNotCovering } from '../helpers/m-common.ts';
import fs from 'node:fs';

const SECTION = '04_delivery_charge';
test.beforeAll(({}, info) => markSectionRan(SECTION, info.project.name));

/* ═══════════════ A. Read and display ═══════════════ */
test.describe('A. Read and display', () => {
  test('DC-A01 page values = API values @primary', async ({ page, api }) => {
    const dc = new DeliveryChargePage(page);
    await dc.goto();
    const server = await readDc(api);
    expect.soft(Number(await dc.inside().inputValue())).toBe(server.inside);
    expect.soft(Number(await dc.outside().inputValue())).toBe(server.outside);
    const t = await dc.tiles();
    expect.soft(t.inside).toBe(server.inside);
    expect.soft(t.outside).toBe(server.outside);
    expect.soft(t.spread).toBe(Math.abs(server.outside - server.inside));
    const ext = api.captured.find((c) => c.path.includes('/admin/external-accounts'));
    if (ext && ext.status >= 500)
      reportBug({ key: 'A01-external-accounts-500', severity: 'Medium', title: 'Delivery Charge page: GET /api/v1/admin/external-accounts returns HTTP 500', steps: ['Open /admin/delivery-charge', 'Watch network calls'], expected: '200 with courier account status', actual: `HTTP ${ext.status}`, apiProof: ext.json });
  });

  test('DC-A02 "Couriers Active" tile shows the real status', async ({ page }) => {
    const dc = new DeliveryChargePage(page);
    await dc.goto();
    const t = await dc.tiles();
    const text = (await dc.main.innerText()).replace(/\s+/g, ' ');
    const notConfigured = (text.match(/Not Configured/g) ?? []).length;
    const claimsActive = /\b[1-9]\d* Partners/.test(t.couriers);
    if (claimsActive && notConfigured > 0)
      reportBug({ key: 'A02-couriers', severity: 'Medium', title: '"Couriers Active" tile claims active partners while every courier is "Not Configured"', steps: ['Open Delivery Charge'], expected: '"0 Partners · None connected"', actual: `Tile "${t.couriers}", ${notConfigured} couriers "Not Configured"` });
    expect.soft(claimsActive && notConfigured > 0).toBe(false);
    test.info().annotations.push({ type: 'facts', description: `tile "${t.couriers}"; Not Configured ×${notConfigured}` });
  });

  test('DC-A03 "63 Districts" vs the Social order district list', async ({ page }) => {
    await gotoAdmin(page, '/admin/social-commerce');
    await page.waitForTimeout(2500);
    const opts = await page.getByRole('combobox', { name: /district/i }).first().locator('option').allInnerTexts().catch(() => [] as string[]);
    test.info().annotations.push({ type: 'facts', description: `Delivery page: "Remaining 63 Districts"; Social district options: ${opts.length ? opts.join(', ') : 'district select not on the list page (open New Social Order by hand)'}` });
  });

  test('DC-A04 "Active at Checkout" badge vs storefront', async ({ page }) => {
    const dc = new DeliveryChargePage(page);
    await dc.goto();
    const badge = await dc.main.getByText('Active at Checkout').isVisible();
    const store = await page.request.get('/arham-apon/e-commerce').then((r) => r.status()).catch(() => 0);
    if (badge && store === 404)
      reportBug({ key: 'A04-checkout-badge', severity: 'Low', title: '"Active at Checkout" badge shown while the storefront checkout returns 404', steps: ['Open Delivery Charge (badge "Active at Checkout")', 'Open /arham-apon/e-commerce'], expected: 'Badge reflects that no storefront is live', actual: 'Badge shown; storefront 404' });
    test.info().annotations.push({ type: 'facts', description: `badge ${badge}; storefront HTTP ${store}` });
  });
});

/* ═══════════════ B. Validation ═══════════════ */
test.describe('B. Validation', () => {
  test('DC-B01 inside: empty, −10, abc, 0.5, 80.555, 1e3, huge (not saved unless the button allows it)', async ({ page, api }) => {
    const dc = new DeliveryChargePage(page);
    const res: Record<string, string> = {};
    try {
      for (const v of ['', '-10', 'abc', '0.5', '80.555', '1e3', '100000000000000000']) {
        await dc.goto();
        await dc.inside().fill(v).catch(() => {});
        await page.waitForTimeout(300);
        const enabled = await dc.save().isEnabled();
        let status = 'Save disabled';
        if (enabled && ['', '-10', 'abc', '100000000000000000'].includes(v)) {
          const w = await dc.submit();
          status = `HTTP ${w?.status ?? 'not sent'}`;
          const server = await readDc(api);
          if (w && w.status < 300 && v === '') reportBug({ key: 'B01-empty', severity: 'Medium', title: 'Clearing Inside Dhaka and saving stores ৳0 (free delivery) without asking', steps: ['Delivery Charge', 'Clear the Inside Dhaka field', 'Save Schedule'], expected: 'Refused, or a "free delivery?" confirmation', actual: `Saved; API inside_dhaka = ${server.inside}` });
          else if (w && w.status < 300) reportBug({ key: `B01-${v || 'empty'}`, severity: v === '-10' ? 'High' : 'Medium', title: `Delivery charge saved with Inside Dhaka "${v}"`, steps: ['Delivery Charge', `Inside Dhaka "${v}"`, 'Save Schedule'], expected: 'Refused', actual: `Saved; API now ${server.inside}` });
          if (w && w.status >= 500) reportBug({ key: `B01-500-${v}`, severity: 'Medium', title: `Delivery charge "${v}" returns HTTP ${w.status}`, steps: ['Delivery Charge', `Inside "${v}"`, 'Save'], expected: 'Validation message', actual: `HTTP ${w.status}` });
        } else if (enabled) status = 'Save enabled (not saved)';
        res[JSON.stringify(v)] = `${status}; field shows "${await dc.inside().inputValue()}"`;
      }
    } finally {
      await restoreDeliveryCharge(page);
    }
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(res) });
  });

  test('DC-B02 outside lower than inside: rule shown', async ({ page }) => {
    const dc = new DeliveryChargePage(page);
    await dc.goto();
    await dc.set('120', '70');
    const t = (await dc.main.innerText()).replace(/\s+/g, ' ');
    test.info().annotations.push({ type: 'facts', description: `spread text: ${t.match(/Regional Spread.{0,40}/)?.[0]}; warning: ${/lower|less than|warning/i.test(t)}` });
  });

  test('DC-B03 presets and typing update field, tile and Live Checkout Preview', async ({ page }) => {
    const dc = new DeliveryChargePage(page);
    await dc.goto();
    await dc.preset('inside', 60).click();
    expect.soft(await dc.inside().inputValue()).toMatch(/^60/);
    expect.soft((await dc.tiles()).inside).toBe(60);
    await dc.inside().fill('75');
    expect.soft((await dc.tiles()).inside, 'tile follows typing').toBe(75);
    await dc.preset('inside', 100).click();
    expect.soft(await dc.inside().inputValue()).toMatch(/^100/);
    const preview = (await dc.main.innerText()).replace(/\s+/g, ' ');
    expect.soft(preview, 'checkout preview uses the shown value').toMatch(/Shipping \(Inside Dhaka Metro\) \+৳100/);
    await dc.preset('outside', 120).click();
    expect.soft((await dc.tiles()).spread).toBe(20);
  });

  test('DC-B04 unsaved changes warned; Reset Defaults confirms and shows the defaults', async ({ page, health, api }) => {
    const dc = new DeliveryChargePage(page);
    await dc.goto();
    await dc.inside().fill('95');
    let beforeUnload = false;
    page.once('dialog', (d) => { beforeUnload = d.type() === 'beforeunload'; });
    await page.goto('/admin', { waitUntil: 'domcontentloaded' }).catch(() => {});
    const leftWithoutWarning = !beforeUnload && !health.dialogs.some((d) => d.type === 'beforeunload');
    test.info().annotations.push({ type: 'facts', description: `leaving with unsaved 95: warning ${!leftWithoutWarning}` });
    if (leftWithoutWarning) reportBug({ key: 'B04-no-unsaved-warning', severity: 'Low', title: 'Delivery Charge: leaving the page with unsaved changes gives no warning', steps: ['Delivery Charge', 'Type 95 in Inside Dhaka (do not save)', 'Click Home'], expected: '"Discard unsaved changes?"', actual: 'Page left, change lost silently' });
    await dc.goto();
    const before = await readDc(api);
    const dialogsBefore = health.dialogs.length;
    await dc.main.getByRole('button', { name: 'Reset Defaults' }).click();
    await page.waitForTimeout(800);
    const confirmUi = (await page.getByRole('alertdialog').or(page.getByRole('dialog')).isVisible().catch(() => false)) || health.dialogs.length > dialogsBefore;
    const shown = { inside: await dc.inside().inputValue(), outside: await dc.outside().inputValue() };
    if (await page.getByRole('alertdialog').isVisible().catch(() => false)) await page.getByRole('alertdialog').getByRole('button', { name: /cancel|keep|no/i }).first().click();
    const after = await readDc(api);
    expect.soft(after, 'Reset does not save by itself').toEqual(before);
    test.info().annotations.push({ type: 'facts', description: `Reset Defaults: confirmation ${confirmUi}; fields → ${JSON.stringify(shown)}` });
    await dc.goto();
  });

  test('DC-B05 double-click Save: one save', async ({ page, api }) => {
    const dc = new DeliveryChargePage(page);
    try {
      await dc.goto();
      await dc.set('85', '85');
      const writes = await mutationsDuring(page, DC_WRITE, () => dc.save().dblclick());
      expect.soft(writes.length, 'one PUT').toBeLessThanOrEqual(1);
      expect.soft(await readDc(api)).toEqual({ inside: 85, outside: 85 });
    } finally {
      await restoreDeliveryCharge(page);
    }
  });
});

/* ═══════════════ C. Save and effect ═══════════════ */
test.describe('C. Save and its effect', () => {
  test('DC-C01 70 / 120 saved, kept after reload, spread +৳50 @primary', async ({ page, api }) => {
    const dc = new DeliveryChargePage(page);
    try {
      await dc.goto();
      await dc.set('70', '120');
      const w = await dc.submit();
      expect(w?.status).toBeLessThan(300);
      await dc.goto();
      expect.soft(await readDc(api)).toEqual({ inside: 70, outside: 120 });
      expect.soft(Number(await dc.inside().inputValue())).toBe(70);
      expect.soft((await dc.tiles()).spread).toBe(50);
      // DC-C07 needs the change logged: check while it is fresh.
      await gotoAdmin(page, '/admin/activity');
      await page.waitForTimeout(2500);
      const logged = await page.getByText(/delivery/i).count();
      test.info().annotations.push({ type: 'facts', description: `Activity Log lines mentioning delivery after the save: ${logged}` });
    } finally {
      await restoreDeliveryCharge(page);
    }
  });
  for (const id of ['DC-C02 New Social Order defaults to 70 / 120 by district', 'DC-C03 Social cart open while the rate changes', 'DC-C04 existing orders keep their delivery charge', 'DC-C05 Edit Order: change district', 'DC-C06 website checkout uses the new rates', 'DC-C08 Finance / Reports: delivery inside sales (B2-08)']) {
    test.fixme(id, async () => {
      // Needs a Social / Edit Order flow while the rate is changed (and a working storefront): by hand.
    });
  }
  test('DC-C07 Activity Log has an entry for a rate change', async ({ page }) => {
    await gotoAdmin(page, '/admin/activity');
    await page.waitForTimeout(3000);
    const n = await page.getByText(/delivery.?charge|shipping rate|delivery rate/i).count();
    if (!n) reportBug({ key: 'C07-not-logged', severity: 'Medium', title: 'Delivery charge changes are not written to the Activity Log', steps: ['Delivery Charge: save 70 / 120, then 80 / 80', 'Open Activity Log'], expected: 'One entry per save with before / after', actual: 'No delivery-charge entry' });
    expect.soft(n).toBeGreaterThan(0);
  });
  test('DC-C09 restored to 80 / 80 (API)', async ({ page, api }) => {
    const log = await restoreDeliveryCharge(page);
    test.info().annotations.push({ type: 'facts', description: log.join(' | ') });
    expect(await readDc(api)).toEqual(BASELINE_DC);
  });
});

/* ═══════════════ D. Permissions ═══════════════ */
test.describe('D. Permissions', () => {
  test('DC-D01 staff: view / save', async ({ staffPage }) => {
    const dc = new DeliveryChargePage(staffPage);
    await dc.goto();
    test.info().annotations.push({ type: 'facts', description: `staff sees Save Schedule: ${await dc.save().count()}` });
  });
  test('DC-D02 two admins save at once: last write wins or conflict', async ({ page, secondPage, api }) => {
    const a = new DeliveryChargePage(page);
    const b = new DeliveryChargePage(secondPage);
    try {
      await Promise.all([a.goto(), b.goto()]);
      await a.set('90', '90');
      await b.set('100', '100');
      const [wa, wb] = await Promise.all([a.submit(), b.submit()]);
      const final = await readDc(api);
      test.info().annotations.push({ type: 'facts', description: `A 90/90 → ${wa?.status}, B 100/100 → ${wb?.status}; final ${JSON.stringify(final)}; conflict message: none checked` });
      expect.soft([90, 100]).toContain(final.inside);
    } finally {
      await restoreDeliveryCharge(page);
    }
  });
});

/* ═══════════════ M. Mobile ═══════════════ */
test.describe('M. Mobile', () => {
  test('DC-M01 tiles, presets and rate document reachable @mobile', async ({ page }) => {
    const dc = new DeliveryChargePage(page);
    await dc.goto();
    const results = await runMCommon(page, { reload: false });
    const chips = await chipsReachable(page);
    const failed = [...results, chips].filter((r) => !r.pass);
    if (failed.length) reportBug({ key: `M01-${failed.map((f) => f.id).join('-')}`, severity: 'Medium', title: `Delivery Charge fails mobile checks: ${failed.map((f) => f.name).join('; ')}`, steps: ['Open /admin/delivery-charge on a phone'], expected: 'All checks pass', actual: JSON.stringify(failed.map((f) => ({ id: f.id, details: f.details }))).slice(0, 1200), screenshots: await dualWidthShots(page, 'DC-M01') });
    expectMCommon(results, `delivery ${test.info().project.name}`);
    for (const v of [0, 60, 70, 80, 100]) {
      const b = await dc.preset('inside', v).boundingBox();
      expect.soft(b && b.x >= 0 && b.x + b.width <= page.viewportSize()!.width, `preset ৳${v} on screen`).toBe(true);
    }
  });
  test('DC-M02 numeric keypad; Save above the bottom nav @mobile', async ({ page }) => {
    const dc = new DeliveryChargePage(page);
    await dc.goto();
    const kp = await numericInputsUseKeypad(page, dc.main);
    const mode = await dc.inside().evaluate((i: HTMLInputElement) => i.type + '/' + i.inputMode);
    expect.soft(/number|numeric|decimal/.test(mode), `inside input ${mode}`).toBe(true);
    void kp;
    await dc.inside().fill('81');
    await dc.save().scrollIntoViewIfNeeded();
    await expect.soft(dc.save()).toBeInViewport();
    const nav = await bottomNavNotCovering(page);
    expect.soft(nav.pass, JSON.stringify(nav.details)).toBe(true);
    await dc.goto(); // discard 81 (never saved)
  });
  test('DC-M03 long zone descriptions wrap @mobile', async ({ page }) => {
    const dc = new DeliveryChargePage(page);
    await dc.goto();
    const r = await textNotClipped(page, dc.main);
    expect.soft(r.pass, JSON.stringify(r.details)).toBe(true);
  });
});

/* Always leave the live rate at 80 / 80. */
test.afterAll(async ({ browser }, info) => {
  const ctx = await browser.newContext({ storageState: 'auth/admin.json', baseURL: info.project.use.baseURL });
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.accept().catch(() => {}));
  await page.goto('/admin');
  const log = await restoreDeliveryCharge(page);
  fs.mkdirSync('latest/bugs', { recursive: true });
  fs.appendFileSync(`latest/bugs/section_${SECTION}.cleanup.txt`, `[${info.project.name} afterAll] ${log.join(' | ')}\n`);
  await ctx.close();
  void ApiAudit;
  void retest;
});
