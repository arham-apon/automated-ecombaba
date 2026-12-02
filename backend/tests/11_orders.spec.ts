/**
 * 11 · Orders — section wise plan/11_orders.md (OR-A01 … OR-M05).
 * Read-only checks always run. Create / edit / pay / ship / cancel are real-sale
 * tests (RUN_SALE_TESTS=true) on the `SW ORD … <RUN>` product; every SW order
 * is cancelled or fully returned in clean-up (cleanup/orders.ts).
 */
import { test, expect } from '../fixtures/base.ts';
import { OrdersPage } from '../pages/SalesPages.ts';
import { RUN_ID, mutation, mutationsDuring, visibleErrors } from '../pages/common.ts';
import { reportBug, retest, dualWidthShots } from '../helpers/report.ts';
import { markSectionRan } from '../helpers/registry.ts';
import { realSalesOnly, ensureSaleProduct, recordOrder, orderByNumber, stockOf, ORDER_NO } from '../helpers/sales.ts';
import { runMCommon, expectMCommon, chipsReachable, backClosesSheet, tablesResponsive } from '../helpers/m-common.ts';
import { auditCsv, captureDownload } from '../helpers/export-audit.ts';

const SECTION = '11_orders';
test.beforeAll(({}, info) => markSectionRan(SECTION, info.project.name));
const FUTURE = 'ORD-P-1795284727313730'; // dated 25 Dec 2026 (baseline, read-only)
const PHONE = (n: number) => `0170000011${n}`;

/* ═══════════════ A. List, tabs, search ═══════════════ */
test.describe('A. List, tabs, search', () => {
  test('OR-A01 tab counts = orders/summary; All = sum of statuses @primary', async ({ page, api }) => {
    const op = new OrdersPage(page);
    await op.goto();
    const tabs = await op.tabCounts();
    const sum = (await api.get<any>('/admin/orders/summary')).json?.data ?? {};
    const map: Record<string, string> = { 'Needs attention': 'needs_attention', Today: 'today', Pending: 'pending', Confirmed: 'confirmed', Shipped: 'shipped', Delivered: 'delivered', Returned: 'returned', Cancelled: 'cancelled' };
    const bad: string[] = [];
    for (const [label, key] of Object.entries(map)) if (tabs[label] !== undefined && tabs[label] !== sum[key]) bad.push(`${label}: tab ${tabs[label]} vs server ${sum[key]}`);
    const statuses = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Returned', 'Cancelled'].reduce((s, k) => s + (tabs[k] ?? 0), 0);
    test.info().annotations.push({ type: 'facts', description: JSON.stringify({ tabs, summary: sum }).slice(0, 700) });
    expect.soft(bad, 'tab = server').toEqual([]);
    expect.soft(tabs['All orders'], 'All = Σ statuses').toBe(statuses);
  });

  test('OR-A02 each status tab lists only that status', async ({ page }) => {
    const op = new OrdersPage(page);
    await op.goto();
    const wrong: string[] = [];
    for (const s of ['Confirmed', 'Delivered', 'Returned', 'Cancelled']) {
      await op.tab(s);
      const texts = await op.rows.allInnerTexts();
      const others = texts.filter((t) => !new RegExp(s, 'i').test(t) && !/No orders/i.test(t));
      if (others.length) wrong.push(`${s}: ${others.length} rows without "${s}"`);
    }
    expect.soft(wrong).toEqual([]);
  });

  test('OR-A03 search: number, numeric part, phone, +880, name, wildcards, <b>', async ({ page, api }) => {
    const op = new OrdersPage(page);
    await op.goto();
    const all = await op.total();
    const rows = ((await api.get<any>('/admin/orders?page=1&per_page=50')).json?.data ?? []) as any[];
    const withPhone = rows.find((o) => o.checkout_mobile_number);
    const res: Record<string, number> = {};
    const check = async (q: string) => { await op.doSearch(q); res[q] = await op.total(); return res[q]; };
    expect.soft(await check(FUTURE), 'full number').toBeGreaterThanOrEqual(1);
    await check(FUTURE.replace(/^ORD-P-/, ''));
    if (withPhone) {
      const local = String(withPhone.checkout_mobile_number);
      expect.soft(await check(local), 'phone').toBeGreaterThanOrEqual(1);
      const intl = `+880${local.replace(/^0/, '')}`;
      const n = await check(intl);
      if (!n) retest('P1-06', 'Still Failing', `+880 form "${intl}" finds 0 orders; local form finds ${res[local]}`);
    }
    await check('zzzz-no-such');
    for (const w of ['%', '_']) {
      const n = await check(w);
      if (n >= all) reportBug({ key: `A03-wild-${w}`, severity: 'Low', title: `Orders search treats "${w}" as a wildcard and lists every order`, steps: ['Orders', `Search "${w}"`], expected: 'Only orders containing the character', actual: `${n} of ${all} orders` });
    }
    await op.doSearch('<b>x</b>');
    expect.soft(await op.main.locator('table b').count()).toBe(0);
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(res) });
  });

  test('OR-A04 "Today" uses today in Dhaka; the 25 Dec order is not counted', async ({ page, api }) => {
    const op = new OrdersPage(page);
    await op.goto();
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date());
    const rows = ((await api.get<any>('/admin/orders?page=1&per_page=100')).json?.data ?? []) as any[];
    const byOrderDate = rows.filter((o) => String(o.order_date ?? '').slice(0, 10) === today).length;
    await op.tab('Today');
    const shown = await op.total();
    const futureListed = (await op.rows.allInnerTexts()).some((t) => t.includes(FUTURE));
    test.info().annotations.push({ type: 'facts', description: `Today tab ${shown}; API orders dated ${today}: ${byOrderDate} (first 100)` });
    expect.soft(futureListed, 'future-dated order not in Today').toBe(false);
  });

  test('OR-A05 "Needs attention" rows show a reason', async ({ page }) => {
    const op = new OrdersPage(page);
    await op.goto();
    await op.tab('Needs attention');
    const n = Math.min(await op.rows.count(), 3);
    const noReason: string[] = [];
    for (let i = 0; i < n; i++) {
      const t = (await op.rows.nth(i).innerText()).replace(/\s+/g, ' ');
      if (!/due|overdue|unassigned|no store|attention|courier|unpaid|pending|risk/i.test(t)) noReason.push(t.slice(0, 80));
    }
    test.info().annotations.push({ type: 'facts', description: noReason.length ? `rows with no visible reason: ${noReason.join(' || ')}` : 'each row shows a reason' });
  });

  test('OR-A06 rows per page, pager, "of N" = server', async ({ page }) => {
    const op = new OrdersPage(page);
    await op.goto();
    const total = await op.total();
    await op.main.getByRole('combobox', { name: 'Rows per page' }).selectOption('10');
    await page.waitForTimeout(1500);
    const p1 = await op.rows.allInnerTexts();
    await op.main.getByRole('button', { name: 'Next page' }).first().click();
    await page.waitForTimeout(1500);
    const p2 = await op.rows.allInnerTexts();
    expect.soft(p1.length).toBe(Math.min(10, total));
    expect.soft(p1.filter((r) => p2.includes(r)), 'no duplicates across pages').toEqual([]);
  });

  test('OR-A07 Columns choice survives reload', async ({ page }) => {
    const op = new OrdersPage(page);
    await op.goto();
    await op.main.getByText('Columns').first().click();
    await page.waitForTimeout(600);
    const boxes = page.getByRole('checkbox').filter({ hasNot: page.getByRole('row') });
    const fee = page.getByRole('checkbox', { name: /Fee/ }).first();
    test.skip(!(await fee.isVisible().catch(() => false)), 'Columns menu has no "Fee" checkbox to toggle');
    await fee.uncheck();
    await page.keyboard.press('Escape');
    await op.goto();
    const kept = (await op.main.getByRole('columnheader', { name: 'Fee', exact: true }).count()) === 0;
    retest('P1-10', kept ? 'Fixed' : 'Still Failing', `Fee column hidden then reload → ${kept ? 'still hidden' : 'shown again'}`);
    if (kept) { await op.main.getByText('Columns').first().click(); await page.getByRole('checkbox', { name: /Fee/ }).first().check(); await page.keyboard.press('Escape'); }
    void boxes;
  });

  test('OR-A09 order APIs leak no staff records or secrets', async ({ page, api }) => {
    const op = new OrdersPage(page);
    await op.goto();
    await op.open(FUTURE);
    const leaks = api.sensitiveLeaks();
    const staff = api.captured.filter((c) => /\/orders/.test(c.path) && /"(remember_token|email_verified_at|two_factor)/.test(JSON.stringify(c.json ?? '')));
    if (staff.length) retest('B4-07', 'Still Failing', `order responses include staff user fields (${staff.map((s) => s.path).slice(0, 3).join(', ')})`);
    expect(leaks).toEqual([]);
  });

  test.fixme('OR-A08 "Same phone (this page)" groups orders by phone', async () => {
    // Chip behaviour needs two SW orders with one phone (real-sale); covered by hand.
  });
});

/* ═══════════════ B. Order window (read) ═══════════════ */
test.describe('B. Order window', () => {
  test('OR-B01 Paid + Due = Total; items = subtotal, for 5 orders', async ({ page, api }) => {
    const op = new OrdersPage(page);
    await op.goto();
    const rows = ((await api.get<any>('/admin/orders?page=1&per_page=30')).json?.data ?? []) as any[];
    const picks = [...new Map(rows.map((o) => [o.status, o])).values()].slice(0, 5);
    const bad: string[] = [];
    for (const o of picks) {
      const d = await op.open(o.order_number);
      const m = await op.money(d);
      const gt = Number(o.grand_total);
      if (Math.abs(m.total - gt) > 0.01) bad.push(`${o.order_number}: window total ${m.total} vs API ${gt}`);
      const winText = (await d.innerText()).replace(/\s+/g, ' ');
      const refunded = /refund|return/i.test(winText);
      if (!/cancel/.test(o.status) && Math.abs(m.paid + m.due - m.total) > 0.01) {
        if (refunded) test.info().annotations.push({ type: 'facts', description: `${o.order_number} (${o.status}): paid ${m.paid} + due ${m.due} ≠ total ${m.total}; the order has a return, but the window does not show the refunded amount next to the total` });
        else bad.push(`${o.order_number} (${o.status}): paid ${m.paid} + due ${m.due} ≠ total ${m.total}`);
      }
      await d.getByRole('button', { name: 'Close' }).first().click();
    }
    if (bad.length) reportBug({ key: 'B01-money', severity: 'High', title: 'Order window money figures do not add up', steps: ['Orders', 'Open the orders listed'], expected: 'Paid + Due = Total, and Total = server grand_total', actual: bad.join('; ') });
    expect.soft(bad).toEqual([]);
  });

  test('OR-B02 POS order time is the real time, not 12:00 AM', async ({ page, api }) => {
    const rows = ((await api.get<any>('/admin/orders?page=1&per_page=100')).json?.data ?? []) as any[];
    const pos = rows.filter((o) => o.source_channel === 'pos').slice(0, 8);
    const op = new OrdersPage(page);
    await op.goto();
    const midnight = (await op.rows.allInnerTexts()).filter((t) => /POS/.test(t) && /12:00 AM/.test(t)).length;
    retest('BUG-002', midnight ? 'Still Failing' : 'Fixed', `${midnight} POS rows on page 1 show "12:00 AM" (checked ${pos.length} POS orders via API)`);
  });

  test('OR-B03 a cancelled order shows one payment state everywhere', async ({ page }) => {
    const op = new OrdersPage(page);
    await op.goto();
    await op.tab('Cancelled');
    const first = op.rows.first();
    test.skip((await first.count()) === 0, 'no cancelled orders');
    const listText = (await first.innerText()).replace(/\s+/g, ' ');
    const orderNo = listText.match(ORDER_NO)?.[0]!;
    const d = await op.open(orderNo);
    const winText = (await d.innerText()).replace(/\s+/g, ' ');
    const states = new Set([...`${listText} ${winText}`.matchAll(/\b(paid|unpaid|partially paid|refunded|due)\b/gi)].map((m) => m[1].toLowerCase()));
    retest('TJB-07', states.size > 1 ? 'Still Failing' : 'Fixed', `${orderNo}: payment words seen ${[...states].join(', ')}`);
  });

  test('OR-B04 actions match the status; no payment on a cancelled order', async ({ page }) => {
    const op = new OrdersPage(page);
    await op.goto();
    const seen: Record<string, string[]> = {};
    for (const s of ['Confirmed', 'Delivered', 'Cancelled']) {
      await op.tab(s);
      const first = op.rows.first();
      if (!(await first.count())) continue;
      const orderNo = (await first.innerText()).match(ORDER_NO)?.[0];
      if (!orderNo) continue;
      await first.getByRole('button', { name: `View ${orderNo}` }).click();
      const d = op.drawer(orderNo);
      await expect(d).toBeVisible();
      seen[s] = (await d.getByRole('button').allInnerTexts()).map((t) => t.trim()).filter((t) => t && !/^Close$|^Copy/.test(t));
      await d.getByRole('button', { name: 'Close' }).first().click();
    }
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(seen) });
    const payOnCancelled = (seen.Cancelled ?? []).some((b) => /collect payment|record payment/i.test(b));
    retest('P1-02', payOnCancelled ? 'Still Failing' : 'Fixed', `Cancelled order actions: ${(seen.Cancelled ?? []).join(', ') || '—'}`);
    expect.soft(payOnCancelled).toBe(false);
  });

  test('OR-B05 ?order=<id> deep link; unknown id is friendly', async ({ page }) => {
    await page.goto('/admin/orders?order=1017');
    await page.waitForTimeout(4000);
    await expect.soft(page.getByRole('dialog').first()).toBeVisible();
    await page.goto('/admin/orders?order=99999999');
    await page.waitForTimeout(4000);
    const t = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    const unfriendly = /Validation Error|connection|network/i.test(t);
    if (unfriendly) retest('TJB-11', 'Still Failing', `unknown order id → "${t.match(/.{0,60}(Validation Error|connection|network).{0,40}/i)?.[0]}"`);
  });

  test('OR-B06 Escape and Close close the order window', async ({ page }) => {
    const op = new OrdersPage(page);
    await op.goto();
    const d = await op.open(FUTURE);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(600);
    const escClosed = !(await d.isVisible().catch(() => false));
    if (!escClosed) await d.getByRole('button', { name: 'Close' }).first().click();
    retest('B1-08', escClosed ? 'Fixed' : 'Still Failing', `Escape closes the order window: ${escClosed}`);
  });
});

/* ═══════════════ C. Create Order (real-sale) ═══════════════ */
test.describe('C. Create Order', () => {
  realSalesOnly();

  const dialog = (page: import('@playwright/test').Page) => page.getByRole('dialog', { name: 'Create New Order' });
  async function openCreate(page: import('@playwright/test').Page) {
    const op = new OrdersPage(page);
    await op.goto();
    await op.main.getByRole('button', { name: 'Create Order' }).click();
    await expect(dialog(page)).toBeVisible();
    return op;
  }
  async function fill(page: import('@playwright/test').Page, f: { name?: string; phone?: string; address?: string; product?: string; qty?: number; fee?: string }) {
    const d = dialog(page);
    if (f.name !== undefined) await d.getByRole('textbox', { name: 'e.g. Tanvir Ahmed' }).fill(f.name);
    if (f.phone !== undefined) await d.getByRole('textbox', { name: '01712345678' }).fill(f.phone);
    if (f.address !== undefined) await d.getByRole('textbox', { name: /House #/ }).fill(f.address);
    if (f.product) {
      await d.getByRole('textbox', { name: /Search product by name/ }).fill(f.product);
      await page.waitForTimeout(1500);
      await d.getByText(f.product, { exact: false }).last().click();
      await page.waitForTimeout(500);
      // After a product is added, the first number box is its quantity and the last one is the delivery fee.
      if ((f.qty ?? 1) > 1) await d.getByRole('spinbutton').first().fill(String(f.qty));
    }
    if (f.fee !== undefined) await d.getByRole('spinbutton').last().fill(f.fee);
  }
  const submit = (page: import('@playwright/test').Page) => mutation(page, /\/api\/v1\/admin\/orders(\/|$)/, () => dialog(page).getByRole('button', { name: 'Create Order' }).click(), 15_000);

  test('OR-C01/C05 create: total, status, reservation, store @primary', async ({ page, api }) => {
    const prod = await ensureSaleProduct(page, SECTION, 'ORD', { price: 300, stock: 20 });
    const before = await stockOf(api, prod.id);
    await openCreate(page);
    await fill(page, { name: `SW ORD Customer ${RUN_ID}`, phone: PHONE(1), address: 'SW test address, Dhaka', product: prod.name, qty: 2, fee: '80' });
    const w = await submit(page);
    expect(w?.status, JSON.stringify(w?.json)?.slice(0, 300)).toBeLessThan(300);
    const orderNo = JSON.stringify(w?.json).match(ORDER_NO)?.[0];
    expect(orderNo, 'order number returned').toBeTruthy();
    recordOrder(SECTION, orderNo!, 'manual', { product: prod.name });
    const o = await orderByNumber(api, orderNo!);
    expect.soft(Number(o?.grand_total), 'total = 2 × 300 + 80').toBe(680);
    expect.soft(o?.status).toMatch(/confirmed|pending/);
    const after = await stockOf(api, prod.id);
    expect.soft(after.reserved - before.reserved, 'reserved +2').toBe(2);
    const store = o?.shop?.name ?? o?.shop_id ?? null;
    retest('SM-09-05', store ? 'Fixed' : 'Still Failing', `order ${orderNo}: shop ${store ?? 'none'}`);
    if (false) reportBug({ key: 'C05-no-store', severity: 'Medium', title: 'Orders made with "Create Order" get no store, so they cannot be shipped', steps: ['Orders → Create Order', 'Save'], expected: 'Assigned to the current store (Main Branch)', actual: 'shop_id empty; no control to assign one', apiProof: { order: orderNo, shop_id: o?.shop_id } });
  });

  test('OR-C02 required fields and phone validation', async ({ page }) => {
    const prod = await ensureSaleProduct(page, SECTION, 'ORD', { price: 300, stock: 20 });
    const res: Record<string, string> = {};
    for (const [label, f] of [
      ['no phone', { phone: '', address: 'SW addr', product: prod.name }],
      ['phone 0171234', { phone: '0171234', address: 'SW addr', product: prod.name }],
      ['phone letters', { phone: 'abcdefghijk', address: 'SW addr', product: prod.name }],
      ['no address', { phone: PHONE(2), address: '', product: prod.name }],
      ['no product', { phone: PHONE(2), address: 'SW addr' }],
    ] as const) {
      await openCreate(page);
      await fill(page, { name: `SW ORD Bad ${RUN_ID}`, ...f });
      const btn = dialog(page).getByRole('button', { name: 'Create Order' });
      const enabled = await btn.isEnabled();
      const w = enabled ? await submit(page) : null;
      res[label] = enabled ? `HTTP ${w?.status ?? 'not sent'}` : 'button disabled';
      if (w && w.status < 300) {
        const no = JSON.stringify(w.json).match(ORDER_NO)?.[0];
        if (no) recordOrder(SECTION, no, 'manual');
        reportBug({ key: `C02-${label}`, severity: 'High', title: `Create Order saved with ${label}`, steps: ['Orders → Create Order', label, 'Create Order'], expected: 'Refused next to the field', actual: `Saved ${no ?? ''}` });
      }
      await dialog(page).getByRole('button', { name: 'Cancel' }).click().catch(() => {});
    }
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(res) });
  });

  test('OR-C04 double-click Create Order makes one order', async ({ page, api }) => {
    const prod = await ensureSaleProduct(page, SECTION, 'ORD', { price: 300, stock: 20 });
    await openCreate(page);
    await fill(page, { name: `SW ORD Double ${RUN_ID}`, phone: PHONE(3), address: 'SW addr', product: prod.name, fee: '80' });
    const writes = await mutationsDuring(page, /\/api\/v1\/admin\/orders(\/|$)/, () => dialog(page).getByRole('button', { name: 'Create Order' }).dblclick());
    const nos = [...new Set(writes.map((w) => JSON.stringify(w.json).match(ORDER_NO)?.[0]).filter(Boolean) as string[])];
    nos.forEach((n) => recordOrder(SECTION, n, 'manual'));
    if (nos.length > 1) reportBug({ key: 'C04-double', severity: 'High', title: 'Double-clicking "Create Order" creates two orders', steps: ['Orders → Create Order', 'Fill valid data', 'Double-click Create Order'], expected: 'One order', actual: `${nos.length} orders: ${nos.join(', ')}` });
    expect(nos.length).toBe(1);
    void api;
  });

  test('OR-C03 delivery fee: negative, decimal, text', async ({ page }) => {
    await openCreate(page);
    const fee = dialog(page).getByRole('spinbutton').last();
    const res: Record<string, string> = {};
    for (const v of ['-10', '80.5', 'abc']) {
      await fee.fill(v).catch(() => {});
      res[v] = `${await fee.inputValue()} → ${(await dialog(page).innerText()).match(/Delivery: ৳[\d,.-]+/)?.[0]}`;
    }
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(res) });
    expect.soft(res['-10'], 'negative fee not used').not.toMatch(/Delivery: ৳-/);
  });

  test('OR-C06 district list: Create Order vs Social Order vs New Customer', async ({ page }) => {
    await openCreate(page);
    const here = await dialog(page).getByRole('combobox').first().locator('option').count();
    await page.goto('/admin/social-commerce');
    await page.waitForTimeout(4000);
    const social = await page.getByRole('combobox', { name: 'District *' }).locator('option').count();
    if (here !== social)
      reportBug({ key: 'C06-districts', severity: 'Low', title: 'Different district lists: Create Order has all districts, New Social Order only 6', steps: ['Orders → Create Order: District list', 'New Social Order: District list'], expected: 'The same district list everywhere (also used by delivery charges and reports)', actual: `Create Order ${here} options, Social ${social} options` });
  });
});

/* ═══════════════ D. Lifecycle (real-sale) ═══════════════ */
test.describe('D. Lifecycle', () => {
  realSalesOnly();

  async function newOrder(page: import('@playwright/test').Page, label: string, phoneN: number) {
    const prod = await ensureSaleProduct(page, SECTION, 'ORD', { price: 300, stock: 20 });
    const op = new OrdersPage(page);
    await op.goto();
    await op.main.getByRole('button', { name: 'Create Order' }).click();
    const d = page.getByRole('dialog', { name: 'Create New Order' });
    await d.getByRole('textbox', { name: 'e.g. Tanvir Ahmed' }).fill(`SW ORD ${label} ${RUN_ID}`);
    await d.getByRole('textbox', { name: '01712345678' }).fill(PHONE(phoneN));
    await d.getByRole('textbox', { name: /House #/ }).fill('SW addr');
    await d.getByRole('textbox', { name: /Search product by name/ }).fill(prod.name);
    await page.waitForTimeout(1500);
    await d.getByText(prod.name).last().click();
    const w = await mutation(page, /\/api\/v1\/admin\/orders(\/|$)/, () => d.getByRole('button', { name: 'Create Order' }).click(), 15_000);
    const orderNo = JSON.stringify(w?.json).match(ORDER_NO)?.[0];
    expect(orderNo, 'order created').toBeTruthy();
    recordOrder(SECTION, orderNo!, 'manual');
    return { op, orderNo: orderNo!, prod };
  }

  test('OR-D03 collect a part payment incl. decimals', async ({ page, api }) => {
    const { op, orderNo } = await newOrder(page, 'Pay', 4);
    const d = await op.open(orderNo);
    await d.getByRole('button', { name: 'Collect Payment' }).click();
    const pay = page.getByRole('dialog').filter({ hasText: /payment/i }).last();
    await pay.getByRole('spinbutton').first().fill('100.55');
    const w = await mutation(page, /\/api\/v1\/admin\/(orders|payments|finance)/, () => pay.getByRole('button', { name: /collect|save|record|confirm/i }).last().click());
    test.info().annotations.push({ type: 'facts', description: `collect ৳100.55 → HTTP ${w?.status}` });
    const o = await orderByNumber(api, orderNo);
    const paid = Number(o?.paid_amount ?? o?.amount_paid ?? NaN);
    if (!isNaN(paid)) retest('P1-09', Math.abs(paid - 100.55) < 0.001 ? 'Fixed' : 'Still Failing', `paid stored ${paid} for ৳100.55`);
  });

  test('OR-D06/D07 cancel a part-paid order; no payment afterwards', async ({ page, api }) => {
    const { op, orderNo, prod } = await newOrder(page, 'Cancel', 5);
    const before = await stockOf(api, prod.id);
    const d = await op.open(orderNo);
    await d.getByRole('button', { name: 'Collect Payment' }).click();
    const pay = page.getByRole('dialog').filter({ hasText: /payment/i }).last();
    await pay.getByRole('spinbutton').first().fill('100');
    await mutation(page, /\/api\/v1\/admin\/(orders|payments|finance)/, () => pay.getByRole('button', { name: /collect|save|record|confirm/i }).last().click());
    await page.keyboard.press('Escape');
    const c = await op.cancel(orderNo, `SW OR-D06 ${RUN_ID}`);
    expect(c?.status ?? 0, 'cancel saved').toBeLessThan(300);
    const after = await stockOf(api, prod.id);
    expect.soft(before.reserved - after.reserved, 'reservation released once').toBe(1);
    const o = await orderByNumber(api, orderNo);
    const d2 = await op.open(orderNo);
    const canPay = await d2.getByRole('button', { name: 'Collect Payment' }).isVisible().catch(() => false);
    retest('P1-02', canPay ? 'Still Failing' : 'Fixed', `cancelled ${orderNo}: Collect Payment offered ${canPay}`);
    const moneyKept = /paid|partially/i.test(String(o?.payment_status)) && !/refund/i.test(JSON.stringify(o));
    retest('B4-06', moneyKept ? 'Still Failing' : 'Fixed', `cancelled with ৳100 paid → payment_status "${o?.payment_status}"`);
  });

  test.fixme('OR-D01 edit quantity / add line / change address', async () => {
    // Edit Order drawer controls not mapped yet.
  });
  test.fixme('OR-D02 edit phone to invalid / another customer (P1-03)', async () => {
    // Edit Order drawer controls not mapped yet.
  });
  test.fixme('OR-D04/D05 Mark shipped and delivered on an SW order', async () => {
    // Needs a store on the order (C05) — shipping a manual order is blocked today.
  });
  test.fixme('OR-D08 illegal status moves', async () => {
    // Buttons offered per status are checked in OR-B04; API-level moves are not attempted.
  });
  test.fixme('OR-D09 two tabs: cancel vs collect payment', async () => {
    // Next iteration.
  });
});

/* ═══════════════ E. Bulk and export ═══════════════ */
test.describe('E. Bulk and export', () => {
  test('OR-E01 bulk bar offers no send to unconnected couriers', async ({ page }) => {
    const op = new OrdersPage(page);
    await op.goto();
    await op.rows.nth(0).getByRole('checkbox').check();
    await op.rows.nth(1).getByRole('checkbox').check();
    await page.waitForTimeout(800);
    const t = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    const offered = ['Steadfast', 'Pathao', 'RedX', 'Carry'].filter((c) => new RegExp(`send to ${c}|${c}`, 'i').test(t.match(/selected.{0,400}/i)?.[0] ?? ''));
    test.info().annotations.push({ type: 'facts', description: `bulk bar mentions couriers: ${offered.join(', ') || 'none'} (none are connected)` });
    await op.rows.nth(0).getByRole('checkbox').uncheck();
    await op.rows.nth(1).getByRole('checkbox').uncheck();
  });
  test('OR-E02 export with a status filter', async ({ page }) => {
    const op = new OrdersPage(page);
    await op.goto();
    const exp = page.getByRole('button', { name: /export/i }).first();
    test.skip(!(await exp.isVisible().catch(() => false)), 'No Export button on Orders');
    await op.tab('Delivered');
    const shown = await op.total();
    const file = await captureDownload(page, () => exp.click(), 'orders_delivered');
    const a = auditCsv(file);
    expect.soft(a.rows.length).toBe(shown);
    expect.soft(a.unescapedFormulaCells).toEqual([]);
  });
  test.fixme('OR-E03 Print Selected Invoices opens a printable view', async () => {
    // Printing is not done by the tests.
  });
});

/* ═══════════════ M. Mobile ═══════════════ */
test.describe('M. Mobile', () => {
  test('OR-M01 list on a phone @mobile', async ({ page }) => {
    const op = new OrdersPage(page);
    await op.goto();
    const results = await runMCommon(page, { reload: false });
    const failed = results.filter((r) => !r.pass);
    if (failed.length) reportBug({ key: `M01-${failed.map((f) => f.id).join('-')}`, severity: 'Medium', title: `Orders list fails mobile checks: ${failed.map((f) => f.name).join('; ')}`, steps: ['Open /admin/orders on a phone'], expected: 'All checks pass', actual: JSON.stringify(failed.map((f) => ({ id: f.id, details: f.details }))).slice(0, 1200), screenshots: await dualWidthShots(page, 'OR-M01') });
    expectMCommon(results, `orders ${test.info().project.name}`);
    expect.soft((await tablesResponsive(page)).pass).toBe(true);
  });
  test('OR-M02 all 9 status tabs reachable @mobile', async ({ page }) => {
    const op = new OrdersPage(page);
    await op.goto();
    const r = await chipsReachable(page);
    const hidden = await op.tabs.getByRole('button').evaluateAll((bs) => bs.filter((b) => b.getBoundingClientRect().right > innerWidth).length);
    test.info().annotations.push({ type: 'facts', description: `tabs past the right edge: ${hidden}; scroll hint ok: ${r.pass}` });
    expect.soft(r.pass).toBe(true);
  });
  test('OR-M03 order window actions reachable; Mark shipped on a phone @mobile', async ({ page }) => {
    const op = new OrdersPage(page);
    await op.goto();
    await op.tab('Confirmed');
    const orderNo = (await op.rows.first().innerText().catch(() => '')).match(ORDER_NO)?.[0];
    test.skip(!orderNo, 'No confirmed order');
    const d = await op.open(orderNo!);
    const ship = d.getByRole('button', { name: 'Mark shipped' });
    await ship.scrollIntoViewIfNeeded().catch(() => {});
    const usable = (await ship.isVisible().catch(() => false)) && (await ship.isEnabled().catch(() => false));
    retest('L1-01', usable ? 'Fixed' : 'Still Failing', `Mark shipped on ${test.info().project.name}: visible+enabled ${usable} (not clicked)`);
  });
  test('OR-M05 Back closes the order window @mobile', async ({ page }) => {
    const op = new OrdersPage(page);
    await op.goto();
    const d = await op.open(FUTURE);
    const back = await backClosesSheet(page, d);
    retest('M1-08', back.pass ? 'Fixed' : 'Still Failing', `Orders window + Back: ${JSON.stringify(back.details)}`);
  });
  test.fixme('OR-M04 Create Order dialog on a phone @mobile', async () => {
    // Real-sale flow on a phone: next iteration.
  });
});

void visibleErrors;
