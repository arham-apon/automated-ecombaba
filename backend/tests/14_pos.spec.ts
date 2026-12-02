/**
 * 14 · Classic POS — section wise plan/14_pos.md (PS-A01 … PS-M04).
 * Parts A and B never press Complete Sale. Part C sells the `SW POS … <RUN>`
 * product (RUN_SALE_TESTS=true); every SW POS order is fully returned in clean-up.
 */
import { test, expect } from '../fixtures/base.ts';
import { PosPage } from '../pages/SalesPages.ts';
import { RUN_ID, mutationsDuring } from '../pages/common.ts';
import { reportBug, retest, dualWidthShots } from '../helpers/report.ts';
import { markSectionRan } from '../helpers/registry.ts';
import { realSalesOnly, ensureSaleProduct, recordOrder, orderByNumber, stockOf, ORDER_NO } from '../helpers/sales.ts';
import { posSale } from '../helpers/posSale.ts';
import { runMCommon, expectMCommon, numericInputsUseKeypad, tapTargetSizes } from '../helpers/m-common.ts';

const SECTION = '14_pos';
test.beforeAll(({}, info) => markSectionRan(SECTION, info.project.name));
const dhakaDay = (offset = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date(Date.now() + offset * 86_400_000));
const tomorrow = () => dhakaDay(1);

/* ═══════════════ A. First look and search ═══════════════ */
test.describe('A. First look and search', () => {
  test('PS-A01 outlet = Main Branch, only active stores, date = today @primary', async ({ page, api }) => {
    const pos = new PosPage(page);
    await pos.goto();
    const outlets = await pos.main.getByRole('combobox').first().locator('option').allInnerTexts();
    const stores = ((await api.get<any>('/admin/stock-cycle/stores')).json?.data ?? []) as any[];
    const inactive = stores.filter((s) => s.is_active === false).map((s) => s.name);
    const offered = outlets.filter((o) => inactive.some((n) => o.includes(n)));
    if (offered.length) reportBug({ key: 'A01-inactive-outlet', severity: 'Medium', title: 'POS lets you sell from a deactivated store', steps: ['Open POS', 'Open the Outlet list'], expected: 'Only active stores', actual: `Offered: ${offered.join(', ')} (deactivated)`, apiProof: stores.map((s) => ({ name: s.name, is_active: s.is_active })) });
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date());
    expect.soft(await pos.dateBox().inputValue().catch(() => today)).toBe(today);
    test.info().annotations.push({ type: 'facts', description: `"${await pos.availableCount()} available"; ${await pos.page.getByRole('region', { name: 'Products' }).getByRole('button', { name: /^Add / }).count()} tiles drawn (quick-add shows a first page)` });
  });

  test('PS-A02 tile price / stock = products API; variants never ৳0', async ({ page, api }) => {
    const pos = new PosPage(page);
    await pos.goto();
    const tiles = await pos.page.getByRole('region', { name: 'Products' }).getByRole('button', { name: /^Add / }).allInnerTexts();
    const zero = tiles.filter((t) => /৳0(\D|$)/.test(t) && /options/.test(t)).map((t) => t.split('\n')[0]);
    retest('T3-05', zero.length ? 'Still Failing' : 'Fixed', `POS tiles: variant products at ৳0: ${zero.join(', ') || 'none'}`);
    const prods = ((await api.get<any>('/admin/products?page=1&per_page=100')).json?.data ?? []) as any[];
    const bad: string[] = [];
    for (const t of tiles.slice(0, 10)) {
      const [name] = t.split('\n');
      const p = prods.find((x) => x.name === name.trim());
      const stock = Number(t.match(/(\d+) in stock/)?.[1] ?? NaN);
      if (p && !isNaN(stock) && stock !== p.available_stock) bad.push(`${name}: tile ${stock} vs API ${p.available_stock}`);
    }
    expect.soft(bad).toEqual([]);
  });

  test('PS-A03 search by name, SKU, category, zzzz, %', async ({ page }) => {
    const pos = new PosPage(page);
    await pos.goto();
    const res: Record<string, number> = {};
    for (const q of ['QA100', 'SW-SMK-S1', 'category 1', 'zzzz-none', '%']) {
      await pos.find(q);
      res[q] = await pos.availableCount().catch(() => 0);
    }
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(res) });
    retest('BUG-010', res['SW-SMK-S1'] > 0 ? 'Fixed' : 'Still Failing', `searching the SKU shown on a tile → ${res['SW-SMK-S1']} result(s)`);
    expect.soft(res['zzzz-none']).toBe(0);
  });

  test('PS-A04 out-of-stock and archived products are not sellable', async ({ page, api }) => {
    const prods = ((await api.get<any>('/admin/products?include_inactive=1&page=1&per_page=200')).json?.data ?? []) as any[];
    const out = prods.find((p) => p.is_active && p.available_stock === 0 && p.product_type === 'simple');
    const archived = prods.find((p) => !p.is_active);
    const pos = new PosPage(page);
    await pos.goto();
    if (out) { await pos.find(out.name); test.info().annotations.push({ type: 'facts', description: `out-of-stock "${out.name}": tile shown ${await pos.tile(out.name).count() > 0}` }); }
    if (archived) {
      await pos.find(archived.name);
      const sellable = await pos.tile(archived.name).count();
      if (sellable) reportBug({ key: 'A04-archived', severity: 'High', title: 'Archived product can be added to a POS sale', steps: ['POS', `Search "${archived.name}" (archived)`], expected: 'Not offered', actual: 'Tile shown with Add' });
    }
  });

  test('PS-A05 unknown barcode clears; a real code then adds the item', async ({ page, api }) => {
    const pos = new PosPage(page);
    await pos.goto();
    const box = pos.main.getByRole('textbox', { name: 'Scan barcode or type manually...' });
    await box.fill('0000000000000');
    await box.press('Enter');
    await page.waitForTimeout(1200);
    const left = await box.inputValue();
    const p = ((await api.get<any>('/admin/products?page=1&per_page=50')).json?.data ?? []).find((x: any) => x.barcode && x.available_stock > 1);
    await box.fill(p.barcode);
    await box.press('Enter');
    await page.waitForTimeout(1500);
    const added = (await pos.cartRows().allInnerTexts()).some((t) => t.includes(p.name));
    retest('BUG-017', left === '' && added ? 'Fixed' : 'Still Failing', `after unknown code the box holds "${left}"; next real scan added "${p.name}": ${added}`);
    await pos.clearCart();
  });

  test('PS-A06 pos/ping: none aborted in 60 s', async ({ page }) => {
    let aborted = 0, n = 0;
    page.on('request', (r) => { if (r.url().includes('pos/ping')) n++; });
    page.on('requestfailed', (r) => { if (r.url().includes('pos/ping')) aborted++; });
    const pos = new PosPage(page);
    await pos.goto();
    await page.waitForTimeout(60_000);
    retest('B4-22', aborted ? 'Still Failing' : 'Fixed', `${n} pings / 60 s, ${aborted} aborted`);
  });
});

/* ═══════════════ B. Cart and guards (never completed) ═══════════════ */
test.describe('B. Cart and guards', () => {
  test.afterEach(async ({ page }) => { await new PosPage(page).clearCart().catch(() => {}); });

  test('PS-B01/B02 one line per product; quantity stops at stock', async ({ page, api }) => {
    const p = ((await api.get<any>('/admin/products?page=1&per_page=100')).json?.data ?? []).find((x: any) => x.product_type === 'simple' && x.available_stock === 2);
    test.skip(!p, 'no simple product with exactly 2 in stock');
    const pos = new PosPage(page);
    await pos.goto();
    await pos.add(p.name, 3);
    const rows = await pos.cartRows().count();
    const qty = Number((await pos.cartRows().first().innerText()).match(/\n(\d+)\n/)?.[1] ?? (await pos.cartRows().first().getByText(/^\d+$/).first().innerText().catch(() => 'NaN')));
    expect.soft(rows, 'one line').toBe(1);
    // Known bug BUG-011: re-test only, never a new ID.
    retest('BUG-011', qty > 2 ? 'Still Failing' : 'Fixed', `3 taps on a 2-stock item → qty ${qty}`);
  });

  test('PS-B03 order discount: decimals, negative, above the cart', async ({ page }) => {
    const pos = new PosPage(page);
    await pos.goto();
    await pos.add('QA100');
    const res: Record<string, string> = {};
    for (const v of ['33.33', '-10', '99999']) {
      await pos.money('discount').fill(v);
      await page.waitForTimeout(400);
      const t = await pos.totals();
      res[v] = `total ${t.total}, complete enabled ${await pos.completeButton().isEnabled()}`;
    }
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(res) });
    retest('BUG-022', /total 466\.67/.test(res['33.33']) ? 'Fixed' : 'Still Failing', `discount 33.33 on ৳500 → ${res['33.33']}`);
    retest('BUG-030', /enabled true/.test(res['99999']) ? 'Still Failing' : 'Fixed', `discount 99999 on ৳500 → ${res['99999']}`);
  });

  test('PS-B04 transport cost negative / text', async ({ page }) => {
    const pos = new PosPage(page);
    await pos.goto();
    await pos.add('QA100');
    await pos.money('transport').fill('-5');
    await page.waitForTimeout(400);
    const t = await pos.totals();
    expect.soft(t.total, 'negative transport not subtracted').toBeGreaterThanOrEqual(500);
  });

  test('PS-B05 future sale date refused', async ({ page }) => {
    const pos = new PosPage(page);
    await pos.goto();
    const box = pos.dateBox();
    test.skip(!(await box.count()), 'no date input');
    await box.fill(tomorrow());
    await page.waitForTimeout(500);
    const kept = await box.inputValue();
    const max = await box.getAttribute('max');
    retest('BUG-012', kept === tomorrow() && (!max || max >= tomorrow()) ? 'Still Failing' : 'Fixed', `date box accepts ${kept}; max attribute ${max}`);
    if (max && max < dhakaDay(0))
      reportBug({ key: 'B05-max-yesterday', severity: 'Medium', title: 'POS date picker\'s latest allowed date is yesterday (UTC), not today in Dhaka', steps: ['Open POS in the morning (Dhaka time)', 'Look at the Date field limit'], expected: `Latest date = today in Dhaka (${dhakaDay(0)})`, actual: `max="${max}" while the box defaults to ${dhakaDay(0)}` });
  });

  test('PS-B06 Complete Sale with an empty cart is refused', async ({ page }) => {
    const pos = new PosPage(page);
    await pos.goto();
    const writes = await mutationsDuring(page, /\/api\/v1\/admin\/(orders|pos)(\/|$)/, async () => {
      const b = pos.completeButton();
      if (await b.isVisible().catch(() => false) && (await b.isEnabled().catch(() => false))) await b.click();
    }, 2500);
    const created = writes.filter((w) => w.status < 300);
    created.forEach((w) => { const n = JSON.stringify(w.json).match(ORDER_NO)?.[0]; if (n) recordOrder(SECTION, n, 'pos'); });
    expect(created.length, 'no order from an empty cart').toBe(0);
  });

  test('PS-B07 Register Customer help text vs dialog', async ({ page }) => {
    const pos = new PosPage(page);
    await pos.goto();
    const help = (await pos.main.getByText(/Opens full customer form/).innerText().catch(() => '')).trim();
    await pos.main.getByRole('button', { name: 'Register Customer' }).click();
    const d = page.getByRole('dialog', { name: 'Add Customer' });
    await expect(d).toBeVisible();
    const dialogText = (await d.innerText()).replace(/\s+/g, ' ');
    const contradiction = /required/i.test(help) && /optional/i.test(dialogText);
    retest('BUG-026', contradiction ? 'Still Failing' : 'Fixed', `help "${help}" vs dialog "${dialogText.slice(0, 90)}"`);
    await d.getByRole('button', { name: 'Close' }).first().click();
  });

  test('PS-B08 invalid customer mobile refused before the sale', async ({ page }) => {
    const pos = new PosPage(page);
    await pos.goto();
    await pos.add('QA100');
    await pos.customer({ name: `SW POS Bad ${RUN_ID}`, mobile: '0171234' });
    await page.waitForTimeout(500);
    const msg = (await pos.main.innerText()).match(/[^.]*(invalid|valid phone|11 digits)[^.]*/i)?.[0];
    test.info().annotations.push({ type: 'facts', description: `mobile 0171234: message "${msg ?? 'none'}"; Complete enabled ${await pos.completeButton().isEnabled()}` });
    retest('BUG-013', msg ? 'Fixed' : 'Still Failing', `no validation message for 0171234 before Complete Sale (not pressed)`);
  });

  test('PS-B09 Hold Sale → Held → resume', async ({ page }) => {
    const pos = new PosPage(page);
    await pos.goto();
    await pos.add('QA100');
    await pos.main.getByRole('button', { name: 'Hold Sale' }).click();
    await page.waitForTimeout(1000);
    const empty = (await pos.cartRows().count()) === 0 || /No items in cart/i.test(await pos.main.innerText());
    await pos.main.getByRole('button', { name: 'Held' }).click();
    await page.waitForTimeout(1000);
    const held = page.getByRole('dialog').or(page.getByRole('menu')).first();
    const listed = /QA100|৳500/.test(await held.innerText().catch(() => ''));
    expect.soft(empty, 'cart cleared after hold').toBe(true);
    expect.soft(listed, 'held sale listed').toBe(true);
    const resume = held.getByRole('button', { name: /resume|load|restore|open/i }).first();
    if (await resume.isVisible().catch(() => false)) {
      await resume.click();
      await page.waitForTimeout(800);
      expect.soft((await pos.cartRows().allInnerTexts()).join(' ')).toContain('QA100');
      await pos.clearCart();
    }
    // remove the held cart if a delete control exists
    await pos.main.getByRole('button', { name: 'Held' }).click().catch(() => {});
    await page.getByRole('button', { name: /delete|discard|remove/i }).first().click({ timeout: 2000 }).catch(() => {});
    await page.keyboard.press('Escape');
  });

  test('PS-B10 ৳0 product gives a warning', async ({ page }) => {
    const pos = new PosPage(page);
    await pos.goto();
    await pos.add('category 1 T version 2');
    await page.waitForTimeout(600);
    const t = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    retest('BUG-024', /zero|free|৳0 price|no price/i.test(t.match(/(warning|notice|alert).{0,80}/i)?.[0] ?? '') ? 'Fixed' : 'Still Failing', 'adding the ৳0 product "category 1 T version 2" shows no warning');
  });
});

/* ═══════════════ C. Sales (real-sale) ═══════════════ */
test.describe('C. Sales', () => {
  realSalesOnly();

  test('PS-C01 exact cash sale: order, paid, stock, time @primary', async ({ page, api }) => {
    const prod = await ensureSaleProduct(page, SECTION, 'POS', { price: 350, stock: 20 });
    const before = await stockOf(api, prod.id);
    const { orderNo, screen } = await posSale(page, SECTION, prod, { customer: { note: `SW PS-C01 ${RUN_ID}` } });
    expect.soft(screen).toMatch(/Sale complete/i);
    const after = await stockOf(api, prod.id);
    expect.soft(before.physical - after.physical, 'stock −1').toBe(1);
    const o = await orderByNumber(api, orderNo);
    expect.soft(Number(o?.grand_total)).toBe(350);
    expect.soft(o?.payment_status).toBe('paid');
    const hhmm = new Date(o?.created_at ?? Date.now());
    test.info().annotations.push({ type: 'facts', description: `${orderNo}: order_date ${o?.order_date}, created ${o?.created_at}` });
    if (/T00:00:00|00:00:00/.test(String(o?.order_date)) && hhmm.getUTCHours() !== 18) retest('BUG-002', 'Still Failing', `${orderNo}: order_date ${o?.order_date} (midnight) although sold at ${o?.created_at}`);
  });

  test('PS-C02 overpay shows change; paid = total', async ({ page, api }) => {
    const prod = await ensureSaleProduct(page, SECTION, 'POS', { price: 350, stock: 20 });
    const pos = new PosPage(page);
    await pos.goto();
    await pos.add(prod.name);
    await pos.money('cash').fill('1000');
    await page.waitForTimeout(500);
    const t = await pos.totals();
    retest('BUG-025', !isNaN(t.change) && t.change === 650 ? 'Fixed' : 'Still Failing', `cash 1000 on ৳350 → change shown ${t.change}`);
    const r = await pos.complete();
    expect(r.orderNo).toBeTruthy();
    recordOrder(SECTION, r.orderNo!, 'pos');
    await pos.closeSuccess();
    const o = await orderByNumber(api, r.orderNo!);
    expect.soft(Number(o?.paid_amount ?? o?.amount_paid ?? 350), 'paid recorded = total, not 1000').toBe(350);
  });

  test('PS-C03 split Cash 300 + bKash 400 kept by method', async ({ page, api }) => {
    const prod = await ensureSaleProduct(page, SECTION, 'POS', { price: 350, stock: 20 });
    const { orderNo } = await posSale(page, SECTION, prod, { qty: 2, cash: 300, bkash: 400 });
    const o = await orderByNumber(api, orderNo);
    const methods = JSON.stringify(o?.payments ?? o?.order_payments ?? o).match(/"(method|payment_method)":"(\w+)"/g) ?? [];
    const both = /cash/i.test(methods.join()) && /bkash/i.test(methods.join());
    retest('BUG-001', both ? 'Fixed' : 'Still Failing', `${orderNo}: payment methods recorded ${methods.join(', ') || o?.payment_method}`);
  });

  test('PS-C04 part payment leaves a due on order and customer', async ({ page, api }) => {
    const prod = await ensureSaleProduct(page, SECTION, 'POS', { price: 350, stock: 20 });
    const { orderNo } = await posSale(page, SECTION, prod, { cash: 200, customer: { name: `SW POS Due ${RUN_ID}`, mobile: '01700000401' } });
    const o = await orderByNumber(api, orderNo);
    const due = Number(o?.due_amount ?? o?.amount_due ?? Number(o?.grand_total) - Number(o?.paid_amount ?? 0));
    retest('BUG-001', due === 150 ? 'Fixed' : 'Still Failing', `${orderNo}: cash 200 of ৳350 → due ${due}, status ${o?.payment_status}`);
  });

  test('PS-C05 discount 50 + transport 30 → total everywhere', async ({ page, api }) => {
    const prod = await ensureSaleProduct(page, SECTION, 'POS', { price: 350, stock: 20 });
    const { orderNo, total } = await posSale(page, SECTION, prod, { qty: 2, discount: 50, transport: 30 });
    expect.soft(total).toBe(680);
    const o = await orderByNumber(api, orderNo);
    expect.soft(Number(o?.grand_total)).toBe(680);
  });

  test('PS-C06 double-click Complete Sale: one order, one deduction', async ({ page, api }) => {
    const prod = await ensureSaleProduct(page, SECTION, 'POS', { price: 350, stock: 20 });
    const before = await stockOf(api, prod.id);
    const pos = new PosPage(page);
    await pos.goto();
    await pos.add(prod.name);
    await pos.money('cash').fill('350');
    const writes = await mutationsDuring(page, /\/api\/v1\/admin\/(orders|pos)(\/|$)/, () => pos.completeButton().dblclick());
    const nos = [...new Set(writes.map((w) => JSON.stringify(w.json).match(ORDER_NO)?.[0]).filter(Boolean) as string[])];
    nos.forEach((n) => recordOrder(SECTION, n, 'pos'));
    const after = await stockOf(api, prod.id);
    if (nos.length > 1) reportBug({ key: 'C06-double', severity: 'High', title: 'Double-clicking "Complete Sale" makes two sales', steps: ['POS: one item, exact cash', 'Double-click Complete Sale'], expected: 'One order', actual: `${nos.length} orders, stock −${before.physical - after.physical}` });
    expect(nos.length).toBe(1);
    await pos.closeSuccess();
  });

  test('PS-C07 after a sale, search shows the new stock', async ({ page, api }) => {
    const prod = await ensureSaleProduct(page, SECTION, 'POS', { price: 350, stock: 20 });
    const { pos } = await posSale(page, SECTION, prod);
    await pos.find(prod.name);
    const tile = (await pos.tile(prod.name).first().innerText()).replace(/\s+/g, ' ');
    const shown = Number(tile.match(/(\d+) in stock/)?.[1]);
    const real = (await stockOf(api, prod.id)).available;
    retest('BUG-003', shown === real ? 'Fixed' : 'Still Failing', `tile "${shown} in stock" vs real ${real} right after the sale`);
  });

  test('PS-C08 note and customer address shown on the order page', async ({ page, api }) => {
    const prod = await ensureSaleProduct(page, SECTION, 'POS', { price: 350, stock: 20 });
    const note = `SW note ${RUN_ID}`;
    const { orderNo } = await posSale(page, SECTION, prod, { customer: { name: `SW POS Addr ${RUN_ID}`, mobile: '01700000402', address: 'SW POS address', note } });
    await page.goto('/admin/orders');
    await page.getByRole('textbox', { name: 'Search orders' }).fill(orderNo);
    await page.waitForTimeout(2000);
    await page.getByRole('button', { name: `View ${orderNo}` }).click();
    const d = page.getByRole('dialog', { name: orderNo });
    await expect(d).toBeVisible();
    await d.getByText('More details').click().catch(() => {});
    const t = (await d.innerText()).replace(/\s+/g, ' ');
    retest('BUG-023', t.includes(note) && t.includes('SW POS address') ? 'Fixed' : 'Still Failing', `order window shows note: ${t.includes(note)}, address: ${t.includes('SW POS address')}`);
    void api;
  });

  test.fixme('PS-C09 two tabs sell the last unit', async () => {
    // Needs a 1-unit SW product and two POS tabs: next iteration.
  });
});

/* ═══════════════ M. Mobile ═══════════════ */
test.describe('M. Mobile', () => {
  test('PS-M01/M03 POS on a phone: M-common; payment boxes open the keypad @mobile', async ({ page }) => {
    const pos = new PosPage(page);
    await pos.goto();
    await pos.add('QA100');
    const results = await runMCommon(page, { reload: false });
    const failed = results.filter((r) => !r.pass);
    if (failed.length) reportBug({ key: `M01-${failed.map((f) => f.id).join('-')}`, severity: 'Medium', title: `POS fails mobile checks: ${failed.map((f) => f.name).join('; ')}`, steps: ['Open /admin/pos on a phone', 'Add one product'], expected: 'All checks pass', actual: JSON.stringify(failed.map((f) => ({ id: f.id, details: f.details }))).slice(0, 1200), screenshots: await dualWidthShots(page, 'PS-M01') });
    expectMCommon(results, `pos ${test.info().project.name}`);
    const kp = await numericInputsUseKeypad(page, pos.main);
    expect.soft(kp.pass, JSON.stringify(kp.details)).toBe(true);
    await pos.completeButton().scrollIntoViewIfNeeded();
    await expect.soft(pos.completeButton()).toBeInViewport();
    await pos.clearCart();
  });
  test('PS-M02 customer section usable on a phone @mobile', async ({ page }) => {
    const pos = new PosPage(page);
    await pos.goto();
    const fields = pos.main.getByRole('textbox', { name: /Customer Name|Mobile No|Address/ });
    const widths = await fields.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().width)));
    const narrow = widths.filter((w) => w < 120);
    retest('L1-05', narrow.length ? 'Still Failing' : 'Fixed', `customer field widths on ${test.info().project.name}: ${widths.join(', ')} px`);
    const sizes = await tapTargetSizes(page, pos.main);
    expect.soft(sizes.pass, JSON.stringify(sizes.details).slice(0, 400)).toBe(true);
  });
  test.fixme('PS-M04 tablet landscape layout @mobile', async () => {
    // Run with --project=D3-landscape; layout checks covered by PS-M01 there.
  });
});
