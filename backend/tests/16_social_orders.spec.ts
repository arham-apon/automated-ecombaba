/**
 * 16 · New Social Order — section wise plan/16_social_orders.md (SO-A01 … SO-M03).
 * Part A never presses Confirm & Save. Part B saves real orders of `SW SOC … <RUN>`
 * (RUN_SALE_TESTS=true); every SW Social order is cancelled in clean-up.
 */
import { test, expect } from '../fixtures/base.ts';
import { SocialOrderPage } from '../pages/SalesPages.ts';
import { RUN_ID, mutationsDuring } from '../pages/common.ts';
import { reportBug, retest, dualWidthShots } from '../helpers/report.ts';
import { markSectionRan } from '../helpers/registry.ts';
import { realSalesOnly, ensureSaleProduct, recordOrder, orderByNumber, stockOf, ORDER_NO } from '../helpers/sales.ts';
import { runMCommon, expectMCommon, tapTargetSizes, popupNotHidden } from '../helpers/m-common.ts';

const SECTION = '16_social_orders';
test.beforeAll(({}, info) => markSectionRan(SECTION, info.project.name));
const PHONE = (n: number) => `0170000030${n}`;
const BN_DIGIT = /[০-৯]/;

/** Fills a complete, valid order around a product already in the cart. */
async function validDelivery(so: SocialOrderPage, n: number) {
  await so.delivery({ phone: PHONE(n), name: `SW SOC Customer ${RUN_ID}`, district: 'Dhaka', address: 'SW test address, Dhaka' });
  await so.transport().fill('80');
}

/* ═══════════════ A. Form and search (never saved) ═══════════════ */
test.describe('A. Form and search', () => {
  test('SO-A01 empty: Confirm disabled; outlet list = active stores only @primary', async ({ page, api }) => {
    const so = new SocialOrderPage(page);
    await so.goto();
    await expect.soft(so.confirmButton()).toBeDisabled();
    const outlets = await so.main.getByRole('combobox').filter({ hasText: /Main Branch/ }).first().locator('option').allInnerTexts();
    const stores = ((await api.get<any>('/admin/stock-cycle/stores')).json?.data ?? []) as any[];
    const inactive = stores.filter((s) => s.is_active === false).map((s) => s.name);
    const offered = outlets.filter((o) => inactive.some((n) => o.includes(n)));
    if (offered.length) reportBug({ key: 'A01-inactive-outlet', severity: 'Medium', title: 'New Social Order offers a deactivated store as the fulfilment store', steps: ['New Social Order', 'Open "Outlet / fulfillment store"'], expected: 'Only active stores', actual: `Offered: ${offered.join(', ')}` });
  });

  test('SO-A02 search: name, SKU, nonsense, %; stock in English digits', async ({ page }) => {
    const so = new SocialOrderPage(page);
    await so.goto();
    await so.find('QA100');
    const stockCell = (await so.results().locator('tbody tr').first().locator('td').nth(2).innerText().catch(() => '')).trim();
    retest('BUG-028', BN_DIGIT.test(stockCell) ? 'Still Failing' : 'Fixed', `English screen shows stock "${stockCell}"`);
    const res: Record<string, string> = {};
    for (const q of ['OV-100', 'zzzz-none', '%']) {
      await so.find(q);
      res[q] = (await so.results().innerText().catch(() => '')).replace(/\s+/g, ' ').match(/(\d+|No) products? found/i)?.[0] ?? 'no results panel';
    }
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(res) });
  });

  test('SO-A03 branch availability = Inventory', async ({ page, api }) => {
    const so = new SocialOrderPage(page);
    await so.goto();
    await so.add('QA100');
    await so.main.getByRole('table').filter({ hasText: 'Product' }).getByText('QA100').first().click().catch(() => {});
    await page.waitForTimeout(800);
    const all = (await so.main.innerText()).replace(/\s+/g, ' ');
    const panel = all.slice(all.indexOf('Branch availability'), all.indexOf('Branch availability') + 200).replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));
    const p = ((await api.get<any>('/admin/products?page=1&per_page=100')).json?.data ?? []).find((x: any) => x.name === 'QA100');
    test.info().annotations.push({ type: 'facts', description: `panel "${panel.slice(0, 160)}"; API available ${p?.available_stock}` });
    expect.soft(panel).toContain(String(p?.available_stock));
  });

  test('SO-A04 district list matches the other forms', async ({ page }) => {
    const so = new SocialOrderPage(page);
    await so.goto();
    const n = await so.main.getByRole('combobox', { name: 'District *' }).locator('option').count();
    if (n < 60) reportBug({ key: 'A04-districts', severity: 'Low', title: 'New Social Order offers only a few districts; other forms list all 64', steps: ['New Social Order', 'Open District'], expected: 'Same 64 districts as Create Order and New Customer', actual: `${n - 1} districts (Dhaka, Chattogram, Sylhet, Rajshahi, Khulna, Other)` });
  });

  test('SO-A05 one "Phone number *" label', async ({ page }) => {
    const so = new SocialOrderPage(page);
    await so.goto();
    const n = await so.main.getByText('Phone number *', { exact: true }).count();
    retest('BUG-008', n > 1 ? 'Still Failing' : 'Fixed', `"Phone number *" labels: ${n}`);
  });

  test('SO-A06/A07 required fields and phone checks happen before saving', async ({ page }) => {
    const so = new SocialOrderPage(page);
    const res: Record<string, string> = {};
    for (const [label, f] of [
      ['no phone', { phone: '' }],
      ['no name', { name: '' }],
      ['no address', { address: '' }],
      ['phone 0171234', { phone: '0171234' }],
      ['phone letters', { phone: 'abcdefghijk' }],
    ] as const) {
      await so.goto();
      await so.add('QA100');
      await validDelivery(so, 1);
      await so.delivery(f);
      await page.waitForTimeout(400);
      const enabled = await so.confirmButton().isEnabled();
      const inline = (await so.main.innerText()).match(/[^.\n]*(required|invalid|valid phone|11 digit)[^.\n]*/i)?.[0];
      res[label] = enabled ? (inline ? `button on; message "${inline.slice(0, 60)}"` : 'button on, no message') : 'button off';
    }
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(res) + ' (Confirm was never pressed)' });
    retest('BUG-015', /button on, no message/.test(res['no address']) ? 'Still Failing' : 'Fixed', `empty street address: ${res['no address']}`);
    retest('BUG-014', /button on, no message/.test(res['phone 0171234']) ? 'Still Failing' : 'Fixed', `phone 0171234: ${res['phone 0171234']}`);
  });

  test('SO-A08/A09 transport and special discount: negative / above total', async ({ page }) => {
    const so = new SocialOrderPage(page);
    await so.goto();
    await so.add('QA100');
    await so.transport().fill('-10');
    await page.waitForTimeout(400);
    const withNeg = await so.total();
    await so.transport().fill('80');
    await so.special().fill('9999');
    await page.waitForTimeout(400);
    const big = await so.total();
    test.info().annotations.push({ type: 'facts', description: `transport −10 → total ৳${withNeg}; special discount 9999 → total ৳${big}` });
    expect.soft(withNeg, 'negative transport not subtracted').toBeGreaterThanOrEqual(500);
    expect.soft(big, 'never a negative total').toBeGreaterThanOrEqual(0);
    retest('BUG-016', 'Blocked', 'message timing for ৳0 shipping needs the save step (not pressed)');
  });

  test('SO-A10 wrong coupon gives a clear message', async ({ page }) => {
    const so = new SocialOrderPage(page);
    await so.goto();
    await so.add('QA100');
    await so.main.getByRole('textbox', { name: /Enter coupon/ }).fill('SWNOPE123');
    await so.main.getByRole('button', { name: 'Apply' }).click();
    await page.waitForTimeout(1500);
    const msg = (await page.locator('body').innerText()).match(/[^.\n]*(invalid|expired|not found|not valid)[^.\n]*/i)?.[0];
    expect.soft(msg, 'clear coupon message').toBeTruthy();
  });

  test('SO-A11 payment modes keep the total; no unusable methods', async ({ page }) => {
    const so = new SocialOrderPage(page);
    await so.goto();
    await so.add('QA100');
    await so.transport().fill('80');
    const totals: Record<string, number> = {};
    for (const m of ['পূর্ণ অগ্রিম', 'আংশিক অগ্রিম', 'পূর্ণ COD'] as const) { await so.mode(m); totals[m] = await so.total(); }
    expect.soft(new Set(Object.values(totals)).size, 'same total in every mode').toBe(1);
    await so.mode('আংশিক অগ্রিম');
    const methods = await so.main.getByRole('combobox').allInnerTexts();
    retest('B2-14', /rocket/i.test(methods.join(' ')) ? 'Still Failing' : 'Fixed', `advance methods offered: ${methods.join(' | ').slice(0, 160)}`);
  });

  test('SO-A12 an abandoned cart is not carried into the next order', async ({ page }) => {
    const so = new SocialOrderPage(page);
    await so.goto();
    await so.add('QA100');
    await page.goto('/admin');
    await page.waitForTimeout(1500);
    await so.goto();
    const carried = !(await so.main.getByText('Cart is empty').isVisible().catch(() => false));
    retest('TJB-03', carried ? 'Still Failing' : 'Fixed', `after leaving and coming back the cart is ${carried ? 'still filled' : 'empty'}`);
  });

  test('SO-A13 an existing customer phone offers "Use Customer"', async ({ page, api }) => {
    const cj = (await api.get<any>('/admin/customers?page=1&per_page=20')).json;
    const c = ((Array.isArray(cj?.data) ? cj.data : cj?.data?.data ?? []) as any[]).find((x: any) => x.phone);
    const so = new SocialOrderPage(page);
    await so.goto();
    await so.delivery({ phone: String(c.phone) });
    await page.waitForTimeout(2000);
    const offered = await page.getByRole('button', { name: /Use Customer/i }).isVisible().catch(() => false);
    test.info().annotations.push({ type: 'facts', description: `phone ${c.phone} (${c.name}) → "Use Customer" offered: ${offered}` });
  });
});

/* ═══════════════ B. Save (real-sale) ═══════════════ */
test.describe('B. Save', () => {
  realSalesOnly();

  test('SO-B01 full COD: one order, real number, Confirmed, 2 reserved @primary', async ({ page, api }) => {
    const prod = await ensureSaleProduct(page, SECTION, 'SOC', { price: 350, stock: 20 });
    const before = await stockOf(api, prod.id);
    const so = new SocialOrderPage(page);
    await so.goto();
    await so.add(prod.name, 2);
    await validDelivery(so, 1);
    const r = await so.save();
    expect(r.write?.status ?? 0, JSON.stringify(r.write?.json)?.slice(0, 200)).toBeLessThan(300);
    expect(r.orderNo).toBeTruthy();
    recordOrder(SECTION, r.orderNo!, 'social');
    retest('BUG-004', /SC-ONLINE/.test(r.screen) ? 'Still Failing' : 'Fixed', `success screen shows ${r.screen.match(/SC-ONLINE|ORD-S-\d+/)?.[0]}`);
    const o = await orderByNumber(api, r.orderNo!);
    expect.soft(Number(o?.grand_total)).toBe(780);
    expect.soft(o?.status).toMatch(/confirmed|pending/);
    expect.soft((await stockOf(api, prod.id)).reserved - before.reserved, 'reserved +2').toBe(2);
  });

  test('SO-B02 part advance bKash 200 is saved as bKash', async ({ page, api }) => {
    const prod = await ensureSaleProduct(page, SECTION, 'SOC', { price: 350, stock: 20 });
    const so = new SocialOrderPage(page);
    await so.goto();
    await so.add(prod.name);
    await validDelivery(so, 2);
    await so.mode('আংশিক অগ্রিম');
    const amount = so.main.getByRole('spinbutton').filter({ hasNot: page.locator('[disabled]') }).last();
    await amount.fill('200');
    const method = so.main.getByRole('combobox').filter({ hasText: /bKash/i }).first();
    if (await method.count()) await method.selectOption({ label: 'bKash' }).catch(() => {});
    const r = await so.save();
    expect(r.orderNo).toBeTruthy();
    recordOrder(SECTION, r.orderNo!, 'social');
    const o = await orderByNumber(api, r.orderNo!);
    const saved = JSON.stringify(o?.payments ?? o).match(/"(method|payment_method)":"(\w+)"/)?.[2];
    retest('BUG-005', /bkash/i.test(saved ?? '') ? 'Fixed' : 'Still Failing', `${r.orderNo}: advance method saved "${saved}"`);
  });

  test('SO-B03 double-click Confirm & Save: one order', async ({ page }) => {
    const prod = await ensureSaleProduct(page, SECTION, 'SOC', { price: 350, stock: 20 });
    const so = new SocialOrderPage(page);
    await so.goto();
    await so.add(prod.name);
    await validDelivery(so, 3);
    const writes = await mutationsDuring(page, /\/api\/v1\/admin\/(orders|social|social-commerce)(\/|$)/, () => so.confirmButton().dblclick());
    const nos = [...new Set(writes.map((w) => JSON.stringify(w.json).match(ORDER_NO)?.[0]).filter(Boolean) as string[])];
    nos.forEach((n) => recordOrder(SECTION, n, 'social'));
    retest('TJB-02', nos.length > 1 ? 'Still Failing' : 'Fixed', `double-click → ${nos.length} order(s)`);
    expect(nos.length).toBe(1);
  });

  test('SO-B04/B05 order page shows note, source, store; one customer per phone', async ({ page, api }) => {
    const prod = await ensureSaleProduct(page, SECTION, 'SOC', { price: 350, stock: 20 });
    const so = new SocialOrderPage(page);
    await so.goto();
    await so.add(prod.name);
    await validDelivery(so, 1);
    const note = `SW SOC note ${RUN_ID}`;
    await so.main.getByRole('textbox', { name: /internal note/ }).fill(note);
    const r = await so.save();
    expect(r.orderNo).toBeTruthy();
    recordOrder(SECTION, r.orderNo!, 'social');
    const o = await orderByNumber(api, r.orderNo!);
    retest('BUG-023', JSON.stringify(o).includes(note) ? 'Fixed' : 'Still Failing', `note saved on ${r.orderNo}: ${JSON.stringify(o).includes(note)}`);
    const cj = (await api.get<any>('/admin/customers?page=1&per_page=100')).json;
    const custs = ((Array.isArray(cj?.data) ? cj.data : cj?.data?.data ?? []) as any[]).filter((c: any) => String(c.phone) === PHONE(1));
    expect.soft(custs.length, 'one customer for the phone used twice').toBe(1);
  });

  test.fixme('SO-B06 last unit race in two tabs', async () => {
    // Next iteration.
  });
});

/* ═══════════════ M. Mobile ═══════════════ */
test.describe('M. Mobile', () => {
  test('SO-M01 form on a phone: results not hidden; Confirm reachable @mobile', async ({ page }) => {
    const so = new SocialOrderPage(page);
    await so.goto();
    await so.find('QA100');
    const hidden = await popupNotHidden(page, so.results());
    retest('M1-01', hidden.pass ? 'Fixed' : 'Still Failing', `Social search results on ${test.info().project.name}: ${JSON.stringify(hidden.details).slice(0, 200)}`);
    const results = await runMCommon(page, { reload: false });
    const failed = results.filter((r) => !r.pass);
    if (failed.length) reportBug({ key: `M01-${failed.map((f) => f.id).join('-')}`, severity: 'Medium', title: `New Social Order fails mobile checks: ${failed.map((f) => f.name).join('; ')}`, steps: ['Open New Social Order on a phone', 'Search a product'], expected: 'All checks pass', actual: JSON.stringify(failed.map((f) => ({ id: f.id, details: f.details }))).slice(0, 1200), screenshots: await dualWidthShots(page, 'SO-M01') });
    expectMCommon(results, `social ${test.info().project.name}`);
  });
  test('SO-M02 phone opens the number keypad; payment buttons ≥ 32 px @mobile', async ({ page }) => {
    const so = new SocialOrderPage(page);
    await so.goto();
    const mode = await so.main.getByPlaceholder('01XXXXXXXXX').first().evaluate((i: HTMLInputElement) => i.type + '/' + i.inputMode);
    expect.soft(/tel|numeric|number/.test(mode), `phone input ${mode}`).toBe(true);
    const sizes = await tapTargetSizes(page, so.main.getByRole('group', { name: 'পেমেন্ট পদ্ধতি' }));
    expect.soft(sizes.pass, JSON.stringify(sizes.details)).toBe(true);
  });
  test.fixme('SO-M03 Back with a filled form asks first @mobile', async () => {
    // Next iteration.
  });
});
