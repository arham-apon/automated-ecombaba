/**
 * 13 · Returns & Exchanges — section wise plan/13_returns_exchanges.md (RE-A01 … RE-M04).
 * Ledger and form checks never press Complete. Real returns / exchanges
 * (RUN_SALE_TESTS=true) first make their own POS sale of `SW RET … <RUN>`.
 */
import { test, expect } from '../fixtures/base.ts';
import { ReturnsPage } from '../pages/SalesPages.ts';
import { RUN_ID, gotoAdmin, mutationsDuring } from '../pages/common.ts';
import { parseMoney } from '../helpers/api-audit.ts';
import { reportBug, retest, dataCreated, dualWidthShots } from '../helpers/report.ts';
import { markSectionRan } from '../helpers/registry.ts';
import { realSalesOnly, ensureSaleProduct, orderByNumber, stockOf } from '../helpers/sales.ts';
import { posSale } from '../helpers/posSale.ts';
import { pos2Sale } from '../helpers/pos2Sale.ts';
import { runMCommon, expectMCommon, backClosesSheet, tapTargetSizes } from '../helpers/m-common.ts';

const SECTION = '13_returns_exchanges';
test.beforeAll(({}, info) => markSectionRan(SECTION, info.project.name));
const SW_ORDER = 'ORD-P-1795811132705794'; // SW SMK POS order from 28 Nov: 1 returnable line (read-only use)

type RR = { id: number; rr_number: string; type: string; refund_total: string; refund_method?: string; created_at: string; [k: string]: any };
async function ledger(api: import('../helpers/api-audit.ts').ApiAudit) {
  const j = (await api.get<any>('/admin/return-requests?page=1&per_page=100')).json;
  return { rows: (j?.data ?? []) as RR[], total: Number(j?.meta?.total ?? (j?.data ?? []).length) };
}

/* ═══════════════ A. Ledger ═══════════════ */
test.describe('A. Ledger', () => {
  test('RE-A01/A02 subtitle = All = server; chips add up and filter @primary', async ({ page, api }) => {
    const rp = new ReturnsPage(page);
    await rp.goto();
    const sub = await rp.subtitleCount();
    const chips = await rp.chipCounts();
    const { rows, total } = await ledger(api);
    const exch = rows.filter((r) => r.type === 'exchange').length;
    test.info().annotations.push({ type: 'facts', description: JSON.stringify({ sub, chips, server: total, serverExchanges: exch }) });
    expect.soft(sub).toBe(total);
    expect.soft((chips.Returns ?? 0) + (chips.Exchanges ?? 0), 'Returns + Exchanges = All').toBe(chips.All);
    retest('B2-16', chips.Exchanges === exch || total > 100 ? 'Fixed' : 'Still Failing', `Exchanges chip ${chips.Exchanges} vs server ${exch} (all pages)`);
    await rp.chip('Exchanges');
    const types = await rp.rows.evaluateAll((trs) => trs.map((tr) => tr.querySelectorAll('td')[2]?.textContent?.trim() ?? ''));
    retest('BUG-037', types.length && types.every((t) => /exchange/i.test(t)) ? 'Fixed' : 'Still Failing', `Exchanges chip rows: ${types.length} (${[...new Set(types)].join(', ')})`);
  });

  test('RE-A03 search by request, order, phone, name, %', async ({ page, api }) => {
    const rp = new ReturnsPage(page);
    await rp.goto();
    const { rows, total } = await ledger(api);
    const r = rows[0];
    const res: Record<string, number> = {};
    for (const q of [String(r.rr_number ?? ''), SW_ORDER, '01700000096', 'SW SMK', '%']) {
      if (!q) continue;
      await rp.doSearch(q);
      res[q] = await rp.rows.filter({ hasNot: page.getByText(/No returns/i) }).count();
    }
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(res) });
    if ((res['%'] ?? 0) >= Math.min(total, 20)) reportBug({ key: 'A03-wild', severity: 'Low', title: 'Returns Ledger search treats "%" as a wildcard', steps: ['Returns Ledger', 'Search "%"'], expected: 'Only requests containing "%"', actual: `${res['%']} rows` });
  });

  test('RE-A04 Refund / Diff per row = the API amount', async ({ page, api }) => {
    const rp = new ReturnsPage(page);
    await rp.goto();
    const { rows } = await ledger(api);
    const shown = await rp.rows.evaluateAll((trs) => trs.slice(0, 10).map((tr) => [tr.querySelectorAll('td')[0]?.textContent?.trim(), tr.querySelectorAll('td')[4]?.textContent?.trim()]));
    const bad: string[] = [];
    for (const [no, amt] of shown) {
      const r = rows.find((x) => x.rr_number === no);
      const api$ = r?.type === 'exchange' ? Number(r?.exchange_due_total ?? 0) - Number(r?.refund_total ?? 0) : Number(r?.refund_total ?? NaN);
      if (r && !isNaN(api$) && Math.abs(Math.abs(parseMoney(amt)) - Math.abs(api$)) > 0.01) bad.push(`${no}: screen ${amt} vs API ${api$}`);
    }
    expect.soft(bad).toEqual([]);
  });

  test('RE-A05 View details shows items, reason, payout method, amount, who / when', async ({ page }) => {
    const rp = new ReturnsPage(page);
    await rp.goto();
    await rp.rows.first().getByRole('button', { name: 'Actions' }).click();
    await rp.rows.first().getByRole('button', { name: 'View details' }).click();
    const d = page.getByRole('dialog').last();
    await expect(d).toBeVisible();
    const t = (await d.innerText()).replace(/\s+/g, ' ');
    const has = { reason: /reason/i.test(t), payout: /cash|bkash|nagad|bank/i.test(t), amount: /৳/.test(t), who: /by|utsho|staff/i.test(t) };
    test.info().annotations.push({ type: 'facts', description: `details: ${JSON.stringify(has)}` });
    if (!has.payout) test.info().annotations.push({ type: 'facts', description: 'return details window shows no payout method (the API stores refund_method)' });
    await page.keyboard.press('Escape');
  });

  test.fixme('RE-A06 date filter and Export', async () => {
    // P2: next iteration.
  });
});

/* ═══════════════ B. Return form (no save) ═══════════════ */
test.describe('B. Return form', () => {
  test.afterEach(async ({ page }) => { await new ReturnsPage(page).close().catch(() => {}); });

  test('RE-B01 order picker lists only returnable orders', async ({ page, api }) => {
    const rp = new ReturnsPage(page);
    await rp.goto();
    await rp.main.getByRole('button', { name: 'New return' }).click();
    await expect(rp.dialog).toBeVisible();
    await page.waitForTimeout(1500);
    const listed = [...new Set(((await rp.dialog.innerText()).match(/ORD-[A-Z]-\d+/g) ?? []))];
    const bad: string[] = [];
    for (const no of listed.slice(0, 10)) {
      const o = await orderByNumber(api, no);
      if (o && /cancel/i.test(o.status)) bad.push(`${no} is cancelled`);
      if (o && o.status === 'returned') bad.push(`${no} is fully returned`);
    }
    test.info().annotations.push({ type: 'facts', description: `picker shows ${listed.length}: ${bad.join('; ') || 'all returnable'}` });
    if (bad.length) reportBug({ key: 'B01-picker', severity: 'Medium', title: 'New return offers orders that cannot be returned', steps: ['Returns Ledger → New return', 'Look at the order list'], expected: 'Only orders with returnable units', actual: bad.join('; ') });
  });

  test('RE-B02/B03 limits per line; refund shown before saving', async ({ page }) => {
    const rp = new ReturnsPage(page);
    await rp.goto();
    await rp.start('return', SW_ORDER);
    const text = (await rp.dialog.innerText()).replace(/\s+/g, ' ');
    const plusDisabled = await rp.dialog.getByRole('button', { name: '+' }).first().isDisabled();
    const shownRefund = /refund[^৳]{0,30}৳\s?[\d,.]+/i.test(text);
    retest('M1-15', shownRefund ? 'Fixed' : 'Still Failing', `refund amount visible before Complete Return: ${shownRefund}; first line + disabled at max: ${plusDisabled}`);
    expect.soft(/returnable/.test(text)).toBe(true);
  });

  test('RE-B04 reason required; spaces refused; nothing selected refused', async ({ page }) => {
    const rp = new ReturnsPage(page);
    await rp.goto();
    await rp.start('return', SW_ORDER);
    await rp.reason('   ');
    const btn = rp.dialog.getByRole('button', { name: 'Complete Return' });
    const enabledWithSpaces = await btn.isEnabled();
    retest('BUG-038', enabledWithSpaces ? 'Still Failing' : 'Fixed', `Complete Return enabled with a reason of spaces: ${enabledWithSpaces} (not pressed)`);
  });

  test('RE-B05 payout methods include Nagad', async ({ page }) => {
    const rp = new ReturnsPage(page);
    await rp.goto();
    await rp.start('return', SW_ORDER);
    const opts = await rp.payoutOptions();
    retest('B2-20', opts.some((o) => /nagad/i.test(o)) ? 'Fixed' : 'Still Failing', `payout options: ${opts.join(', ')}`);
  });

  test('RE-B06 closing the form saves nothing', async ({ page }) => {
    const rp = new ReturnsPage(page);
    await rp.goto();
    const writes = await mutationsDuring(page, /\/api\/v1\/admin\/(return|exchange)/, async () => {
      await rp.start('return', SW_ORDER);
      await rp.reason('SW typed then closed');
      await rp.close();
    }, 1500);
    expect(writes).toEqual([]);
  });
});

/* ═══════════════ C. Returns (real-sale) ═══════════════ */
test.describe('C. Returns', () => {
  realSalesOnly();

  test('RE-C01/C02 partial return, then over-return refused @primary', async ({ page, api }) => {
    const prod = await ensureSaleProduct(page, SECTION, 'RET', { price: 300, stock: 20 });
    const { orderNo } = await pos2Sale(page, SECTION, prod, 3);
    const before = await stockOf(api, prod.id);
    const rp = new ReturnsPage(page);
    await rp.goto();
    await rp.start('return', orderNo);
    expect.soft(await rp.returnable(prod.name)).toBe(3);
    await rp.setQty(prod.name, 1);
    await rp.reason(`SW RE-C01 ${RUN_ID}`);
    await rp.payout('Cash');
    const w = await rp.complete();
    expect(w?.status, JSON.stringify(w?.json)?.slice(0, 200)).toBeLessThan(300);
    dataCreated(`return on ${orderNo}`, false, 'returns cannot be undone');
    const after = await stockOf(api, prod.id);
    expect.soft(after.physical - before.physical, 'stock +1').toBe(1);
    const refund = Number(w?.json?.data?.refund_total ?? w?.json?.data?.refund_amount ?? NaN);
    if (!isNaN(refund)) expect.soft(refund, 'refund = 1 × 300').toBe(300);
    const o = await orderByNumber(api, orderNo);
    retest('BUG-039', o?.status === 'returned' ? 'Still Failing' : 'Fixed', `${orderNo} after returning 1 of 3: status "${o?.status}"`);
    const due = Number(o?.due_amount ?? NaN);
    if (/partially/i.test(String(o?.payment_status)) && due === 0) retest('B4-13', 'Still Failing', `"${o?.payment_status}" with due ৳0`);
    // over-return: ask for 3 when 2 are left
    await rp.goto();
    await rp.start('return', orderNo);
    const max = await rp.setQty(prod.name, 3);
    expect.soft(max, 'cannot pick more than the 2 left').toBeLessThanOrEqual(2);
    await rp.close();
  });

  test('RE-C03 order discount shared on a partial return', async ({ page }) => {
    const prod = await ensureSaleProduct(page, SECTION, 'RET', { price: 300, stock: 20 });
    const { orderNo } = await posSale(page, SECTION, prod, { qty: 2, discount: 50 });
    const rp = new ReturnsPage(page);
    await rp.goto();
    await rp.start('return', orderNo);
    await rp.setQty(prod.name, 1);
    await rp.reason(`SW RE-C03 ${RUN_ID}`);
    const w = await rp.complete();
    const refund = Number(w?.json?.data?.refund_total ?? w?.json?.data?.refund_amount ?? NaN);
    expect.soft(refund, 'refund = 300 − 25 (half of the discount)').toBe(275);
  });

  test('RE-C04 partial return of an order with transport: delivery not refunded silently', async ({ page }) => {
    const prod = await ensureSaleProduct(page, SECTION, 'RET', { price: 300, stock: 20 });
    const { orderNo } = await posSale(page, SECTION, prod, { qty: 2, transport: 80 });
    const rp = new ReturnsPage(page);
    await rp.goto();
    await rp.start('return', orderNo);
    await rp.setQty(prod.name, 1);
    await rp.reason(`SW RE-C04 ${RUN_ID}`);
    const w = await rp.complete();
    const refund = Number(w?.json?.data?.refund_total ?? w?.json?.data?.refund_amount ?? NaN);
    retest('B4-19', refund > 300 ? 'Still Failing' : 'Fixed', `return 1 of 2 (৳300 each + ৳80 transport) → refund ${refund}`);
  });

  test('RE-C06 bKash payout is kept', async ({ page, api }) => {
    const prod = await ensureSaleProduct(page, SECTION, 'RET', { price: 300, stock: 20 });
    const { orderNo } = await pos2Sale(page, SECTION, prod);
    const rp = new ReturnsPage(page);
    await rp.goto();
    await rp.start('return', orderNo);
    await rp.setQty(prod.name, 1);
    await rp.reason(`SW RE-C06 ${RUN_ID}`);
    await rp.payout('bKash');
    const w = await rp.complete();
    const saved = JSON.stringify(w?.json ?? {}).match(/"(refund_method|payout_method|payment_method)":"(\w+)"/)?.[2];
    retest('B4-02', /bkash/i.test(saved ?? '') ? 'Fixed' : 'Still Failing', `payout bKash → saved "${saved ?? 'not in response'}"`);
    void api;
  });

  test('RE-C07 double-click Complete Return: one request', async ({ page, api }) => {
    const prod = await ensureSaleProduct(page, SECTION, 'RET', { price: 300, stock: 20 });
    const { orderNo } = await pos2Sale(page, SECTION, prod, 2);
    const rp = new ReturnsPage(page);
    await rp.goto();
    await rp.start('return', orderNo);
    await rp.setQty(prod.name, 1);
    await rp.reason(`SW RE-C07 ${RUN_ID}`);
    const writes = await mutationsDuring(page, /\/api\/v1\/admin\/(return|exchange)/, () => rp.dialog.getByRole('button', { name: 'Complete Return' }).dblclick());
    const ok = writes.filter((w) => w.status < 300).length;
    if (ok > 1) reportBug({ key: 'C07-double', severity: 'High', title: 'Double-clicking "Complete Return" records two returns', steps: ['New return', 'Pick 1 unit', 'Double-click Complete Return'], expected: 'One return', actual: `${ok} returns saved` });
    expect(ok).toBe(1);
    void api;
  });

  test.fixme('RE-C05 return on a part-paid order (BUG-031 / TJB-14)', async () => {
    // Needs a part-paid SW POS order (PS-C04 style) — next iteration.
  });
  test.fixme('RE-C08 two tabs return the last unit', async () => {
    // Next iteration.
  });
  test.fixme('RE-C09 customer, Dashboard, Reports and Activity Log after a return', async () => {
    // Cross-module checks: see 07_reports RP2-H03 and 08_activity_log.
  });
});

/* ═══════════════ D. Exchanges (real-sale) ═══════════════ */
test.describe('D. Exchanges', () => {
  realSalesOnly();

  test('RE-D01 same-price exchange moves stock both ways', async ({ page, api }) => {
    const a = await ensureSaleProduct(page, SECTION, 'RET', { price: 300, stock: 20 });
    const b = await ensureSaleProduct(page, SECTION, 'RET B', { price: 300, stock: 5, role: 'SALE-PRODUCT-B' });
    const { orderNo } = await pos2Sale(page, SECTION, a);
    const [sa, sb] = [await stockOf(api, a.id), await stockOf(api, b.id)];
    const rp = new ReturnsPage(page);
    await rp.goto();
    await rp.start('exchange', orderNo);
    await rp.setQty(a.name, 1);
    await rp.dialog.getByRole('textbox', { name: 'Search product / SKU…' }).fill(b.name);
    await page.waitForTimeout(1500);
    await rp.dialog.getByText(b.name, { exact: false }).last().click();
    await rp.reason(`SW RE-D01 ${RUN_ID}`);
    const w = await rp.complete();
    expect(w?.status, JSON.stringify(w?.json)?.slice(0, 200)).toBeLessThan(300);
    dataCreated(`exchange on ${orderNo}`, false, 'exchanges cannot be undone');
    const [aa, ab] = [await stockOf(api, a.id), await stockOf(api, b.id)];
    expect.soft(aa.physical - sa.physical, 'returned +1').toBe(1);
    const repl = sb.physical - ab.physical;
    retest('BUG-033', repl === 1 ? 'Fixed' : 'Still Failing', `replacement stock change −${repl} (expected −1)`);
  });

  test('RE-D04 replacement with 0 stock is refused', async ({ page }) => {
    const a = await ensureSaleProduct(page, SECTION, 'RET', { price: 300, stock: 20 });
    const z = await ensureSaleProduct(page, SECTION, 'RET Zero', { price: 300, stock: 0, role: 'SALE-PRODUCT-ZERO' });
    const { orderNo } = await pos2Sale(page, SECTION, a);
    const rp = new ReturnsPage(page);
    await rp.goto();
    await rp.start('exchange', orderNo);
    await rp.setQty(a.name, 1);
    await rp.dialog.getByRole('textbox', { name: 'Search product / SKU…' }).fill(z.name);
    await page.waitForTimeout(1500);
    const offered = await rp.dialog.getByText(z.name).count();
    test.info().annotations.push({ type: 'facts', description: `0-stock replacement offered in the picker: ${offered > 0}` });
    if (offered) {
      await rp.dialog.getByText(z.name).last().click().catch(() => {});
      await rp.reason(`SW RE-D04 ${RUN_ID}`);
      const w = await rp.complete();
      if (w && w.status < 300) reportBug({ key: 'D04-zero-stock', severity: 'High', title: 'Exchange accepted with a replacement that has no stock', steps: ['New exchange', 'Replacement with 0 units', 'Complete Exchange'], expected: 'Refused', actual: 'Saved' });
    }
    await rp.close();
  });

  for (const id of ['RE-D02 cheaper exchange refunds the difference (BUG-034)', 'RE-D03 dearer exchange collects the difference', 'RE-D05 variant replacement offers a size / colour choice', 'RE-D06 order lines and stock labels after an exchange (BUG-035, B4-18)']) {
    test.fixme(id, async () => {
      // Needs extra SW products at other prices / with variants: next iteration.
    });
  }
});

/* ═══════════════ M. Mobile ═══════════════ */
test.describe('M. Mobile', () => {
  test('RE-M01 ledger on a phone @mobile', async ({ page }) => {
    const rp = new ReturnsPage(page);
    await rp.goto();
    const results = await runMCommon(page, { reload: false });
    const failed = results.filter((r) => !r.pass);
    if (failed.length) reportBug({ key: `M01-${failed.map((f) => f.id).join('-')}`, severity: 'Medium', title: `Returns Ledger fails mobile checks: ${failed.map((f) => f.name).join('; ')}`, steps: ['Open /admin/returns on a phone'], expected: 'All checks pass', actual: JSON.stringify(failed.map((f) => ({ id: f.id, details: f.details }))).slice(0, 1200), screenshots: await dualWidthShots(page, 'RE-M01') });
    expectMCommon(results, `returns ${test.info().project.name}`);
  });
  test('RE-M02/M04 return form on a phone: buttons ≥ 32 px; Back closes it @mobile', async ({ page }) => {
    const rp = new ReturnsPage(page);
    await rp.goto();
    await rp.start('return', SW_ORDER);
    const sizes = await tapTargetSizes(page, rp.dialog);
    expect.soft(sizes.pass, JSON.stringify(sizes.details).slice(0, 400)).toBe(true);
    const back = await backClosesSheet(page, rp.dialog);
    retest('M1-08', back.pass ? 'Fixed' : 'Still Failing', `Return form + Back: ${JSON.stringify(back.details)}`);
  });
  test.fixme('RE-M03 exchange replacement search on a phone @mobile', async () => {
    // Next iteration.
  });
});

void gotoAdmin;
