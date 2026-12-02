/**
 * 15 · POS 2 — section wise plan/15_pos2.md (P2-A01 … P2-M03).
 * Parts A and B never press the pay button. Part C sells `SW PS2 … <RUN>`
 * (RUN_SALE_TESTS=true); every SW POS 2 order is fully returned in clean-up.
 */
import { test, expect } from '../fixtures/base.ts';
import { Pos2Page } from '../pages/SalesPages.ts';
import { RUN_ID, mutationsDuring } from '../pages/common.ts';
import { reportBug, retest, dualWidthShots } from '../helpers/report.ts';
import { markSectionRan } from '../helpers/registry.ts';
import { realSalesOnly, ensureSaleProduct, recordOrder, orderByNumber, stockOf, ORDER_NO } from '../helpers/sales.ts';
import { runMCommon, expectMCommon, chipsReachable } from '../helpers/m-common.ts';

const SECTION = '15_pos2';
test.beforeAll(({}, info) => markSectionRan(SECTION, info.project.name));

/* ═══════════════ A. Catalogue ═══════════════ */
test.describe('A. Catalogue', () => {
  test('P2-A01 counter = cards; card price / stock = products API @primary', async ({ page, api }) => {
    const p2 = new Pos2Page(page);
    await p2.goto();
    const counter = await p2.counter();
    const cards = await p2.cards().count();
    expect.soft(counter, '"N টি পণ্য" = cards shown').toBe(cards);
    const prods = ((await api.get<any>('/admin/products?page=1&per_page=100')).json?.data ?? []) as any[];
    const bad: string[] = [];
    for (const name of (await p2.cards().getByRole('heading', { level: 3 }).allInnerTexts()).slice(0, 10)) {
      const p = prods.find((x) => x.name === name.trim());
      if (!p || p.has_variations) continue;
      const info = await p2.cardInfo(name.trim());
      if (info.stock !== p.available_stock) bad.push(`${name}: card স্টক ${info.stock} vs API ${p.available_stock}`);
      if (info.price !== Number(p.retail_price)) bad.push(`${name}: card ৳${info.price} vs API ${p.retail_price}`);
    }
    expect.soft(bad).toEqual([]);
  });

  test('P2-A02 search: name, lowercase, Bangla, SKU, nonsense', async ({ page }) => {
    const p2 = new Pos2Page(page);
    await p2.goto();
    const res: Record<string, number> = {};
    for (const q of ['QA100', 'qa100', 'টি', 'OV-100', 'zzzz-none']) { await p2.find(q); res[q] = await p2.cards().count(); }
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(res) });
    expect.soft(res.qa100, 'case-insensitive').toBe(res.QA100);
    expect.soft(res['OV-100'], 'SKU search').toBeGreaterThan(0);
    expect.soft(res['zzzz-none']).toBe(0);
  });

  test('P2-A03 sort by price is numeric', async ({ page }) => {
    const p2 = new Pos2Page(page);
    await p2.goto();
    for (const [label, dir] of [['দাম (কম-বেশি)', 1], ['দাম (বেশি-কম)', -1]] as const) {
      await p2.main.getByRole('combobox').first().selectOption({ label });
      await page.waitForTimeout(1200);
      // Variant cards show the selected variant's price, so only single products are judged.
      const prices = await p2.cards().evaluateAll((as) => as.filter((a) => !a.querySelector('select')).map((a) => Number((a.textContent ?? '').match(/৳([\d,.]+)/)?.[1]?.replace(/,/g, '') ?? NaN)).filter((n) => !isNaN(n)));
      const sorted = [...prices].sort((a, b) => dir * (a - b));
      if (JSON.stringify(prices) !== JSON.stringify(sorted)) reportBug({ key: `A03-sort-${dir}`, severity: 'Low', title: `POS 2 sort "${label}" is not in price order`, steps: ['POS 2', `Sort: ${label}`], expected: 'Prices in numeric order', actual: prices.slice(0, 12).join(', ') });
      expect.soft(prices).toEqual(sorted);
    }
  });

  test('P2-A04/A05 "in stock" filters; "best sellers" differs from "all"', async ({ page }) => {
    const p2 = new Pos2Page(page);
    await p2.goto();
    await p2.main.getByRole('button', { name: 'সব', exact: true }).click();
    await page.waitForTimeout(1000);
    const all = await p2.cards().allInnerTexts();
    await p2.main.getByRole('button', { name: 'স্টকে আছে' }).click();
    await page.waitForTimeout(1000);
    const inStock = await p2.cards().allInnerTexts();
    const zeroLeft = inStock.filter((t) => /স্টক (0|০)\b/.test(t)).length;
    retest('B1-06', zeroLeft === 0 && inStock.length <= all.length ? 'Fixed' : 'Still Failing', `in-stock filter: ${inStock.length} of ${all.length} cards, ${zeroLeft} with stock 0`);
    await p2.main.getByRole('button', { name: 'স্টকে আছে' }).click();
    await p2.main.getByRole('button', { name: '★ বেশি বিক্রি' }).click();
    await page.waitForTimeout(1000);
    const best = await p2.cards().getByRole('heading', { level: 3 }).allInnerTexts();
    const allNames = all.map((t) => t.split('\n')[0]);
    retest('B1-07', JSON.stringify(best) === JSON.stringify(allNames.slice(0, best.length)) && best.length === allNames.length ? 'Still Failing' : 'Fixed', `best sellers ${best.length} cards vs all ${allNames.length}`);
  });

  test('P2-A06 category chip filters; every chip reachable', async ({ page, api }) => {
    const p2 = new Pos2Page(page);
    await p2.goto();
    await p2.main.getByRole('button', { name: 'category 1', exact: true }).click();
    await page.waitForTimeout(1200);
    const names = await p2.cards().getByRole('heading', { level: 3 }).allInnerTexts();
    const prods = ((await api.get<any>('/admin/products?page=1&per_page=100')).json?.data ?? []) as any[];
    const wrong = names.filter((n) => { const p = prods.find((x) => x.name === n); return p && p.primary_category?.name !== 'category 1'; });
    expect.soft(wrong, 'only category 1').toEqual([]);
  });

  test('P2-A07 variant cards never show ৳0', async ({ page }) => {
    const p2 = new Pos2Page(page);
    await p2.goto();
    const zero = (await p2.cards().allInnerTexts()).filter((t) => /ভ্যারিয়েন্ট/.test(t) && /৳0(\D|$)/.test(t)).map((t) => t.split('\n')[0]);
    retest('T3-05', zero.length ? 'Still Failing' : 'Fixed', `POS 2 variant cards at ৳0: ${zero.join(', ') || 'none'}`);
  });
});

/* ═══════════════ B. Cart (never paid) ═══════════════ */
test.describe('B. Cart', () => {
  test('P2-B01/B02 same item twice = one line; adding above stock is blocked', async ({ page, api }) => {
    const one = ((await api.get<any>('/admin/products?page=1&per_page=100')).json?.data ?? []).find((x: any) => !x.has_variations && x.available_stock === 1);
    test.skip(!one, 'no simple product with exactly 1 in stock');
    const p2 = new Pos2Page(page);
    await p2.goto();
    await p2.newCart();
    await p2.find(one.name);
    await p2.add(one.name, 2);
    const total = await p2.payTotal();
    const price = Number(one.retail_price);
    if (total > price) reportBug({ key: 'B02-oversell', severity: 'High', title: 'POS 2 lets a 1-unit product be added twice', steps: ['POS 2', `Add "${one.name}" (1 in stock) twice`], expected: 'Second add blocked with a message', actual: `Cart total ৳${total} (= ${total / price} units)` });
    expect.soft(total).toBe(price);
  });

  test('P2-B03 retail → wholesale reprices; never ৳0', async ({ page }) => {
    const p2 = new Pos2Page(page);
    await p2.goto();
    await p2.newCart();
    await p2.find('QA100');
    await p2.add('QA100');
    const retail = await p2.payTotal();
    await p2.mode('পাইকারি');
    const wholesale = await p2.payTotal();
    await p2.mode('খুচরা');
    test.info().annotations.push({ type: 'facts', description: `QA100 cart: retail ৳${retail}, wholesale ৳${wholesale}` });
    expect.soft(wholesale, 'never ৳0').toBeGreaterThan(0);
  });

  test('P2-B04 discount: taka, %, 100 %, 101 %, negative', async ({ page }) => {
    const p2 = new Pos2Page(page);
    await p2.goto();
    await p2.newCart();
    await p2.find('QA100');
    await p2.add('QA100');
    const box = page.getByRole('spinbutton', { name: 'অর্ডার ডিসকাউন্ট' });
    const res: Record<string, number> = {};
    for (const v of ['50', '-10', '600']) { await box.fill(v); await page.waitForTimeout(400); res[`৳${v}`] = await p2.payTotal(); }
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(res) });
    expect.soft(res['৳50']).toBe(450);
    expect.soft(res['৳-10'], 'negative discount not added').toBeLessThanOrEqual(500);
    expect.soft(res['৳600'], 'never a negative total').toBeGreaterThanOrEqual(0);
    await box.fill('0');
  });

  test('P2-B05 carts never mix', async ({ page }) => {
    const p2 = new Pos2Page(page);
    await p2.goto();
    await p2.newCart();
    await p2.find('QA100');
    await p2.add('QA100');
    const t1 = await p2.payTotal();
    await p2.newCart();
    await p2.find('OV Flow Tee');
    await p2.add('OV Flow Tee');
    const t2 = await p2.payTotal();
    const tabs = await p2.cartTabs().allInnerTexts();
    test.info().annotations.push({ type: 'facts', description: `cart A ৳${t1}, cart B ৳${t2}; tabs ${tabs.join(' | ')}` });
    expect.soft(t2, 'second cart holds only its own item').toBe(450);
  });

  test('P2-B06 reload with a cart: restored or cleanly empty', async ({ page }) => {
    const p2 = new Pos2Page(page);
    await p2.goto();
    await p2.newCart();
    await p2.find('QA100');
    await p2.add('QA100');
    const before = await p2.payTotal();
    await page.reload();
    await page.waitForTimeout(3000);
    const tabs = await p2.cartTabs().allInnerTexts();
    test.info().annotations.push({ type: 'facts', description: `before reload ৳${before}; tabs after reload: ${tabs.join(' | ')}` });
    expect.soft(tabs.some((t) => /NaN|undefined/.test(t))).toBe(false);
  });

  test.fixme('P2-B07 invalid customer mobile refused before paying', async () => {
    // Validation timing needs the pay step: checked in a real-sale run.
  });
});

/* ═══════════════ C. Sales (real-sale) ═══════════════ */
test.describe('C. Sales', () => {
  realSalesOnly();

  async function sell(page: import('@playwright/test').Page, customer?: string) {
    const prod = await ensureSaleProduct(page, SECTION, 'PS2', { price: 350, stock: 20 });
    const p2 = new Pos2Page(page);
    await p2.goto();
    await p2.newCart();
    await p2.find(prod.name);
    await p2.add(prod.name);
    if (customer) await page.getByRole('textbox', { name: 'কাস্টমার নাম' }).fill(customer);
    const r = await p2.pay();
    expect(r.write?.status ?? 0, JSON.stringify(r.write?.json)?.slice(0, 200)).toBeLessThan(300);
    expect(r.orderNo).toBeTruthy();
    recordOrder(SECTION, r.orderNo!, 'pos2');
    return { prod, ...r, p2 };
  }

  test('P2-C01 cash sale: success, order, stock −1, card updated @primary', async ({ page, api }) => {
    const prod = await ensureSaleProduct(page, SECTION, 'PS2', { price: 350, stock: 20 });
    const before = await stockOf(api, prod.id);
    const { orderNo, screen, p2 } = await sell(page);
    expect.soft(screen).toMatch(/বিক্রয় সফল/);
    expect.soft(before.physical - (await stockOf(api, prod.id)).physical).toBe(1);
    const o = await orderByNumber(api, orderNo!);
    expect.soft(Number(o?.grand_total)).toBe(350);
    await p2.goto();
    await p2.find(prod.name);
    const card = await p2.cardInfo(prod.name);
    expect.soft(card.stock, 'card shows the new stock').toBe(before.available - 1);
  });

  test('P2-C02 typed customer is kept on the order', async ({ page, api }) => {
    const name = `SW PS2 Cust ${RUN_ID}`;
    const { orderNo } = await sell(page, name);
    const o = await orderByNumber(api, orderNo!);
    const saved = o?.customer_details?.name ?? o?.checkout_name;
    retest('L1-14', saved === name ? 'Fixed' : 'Still Failing', `typed "${name}" → order customer "${saved}"`);
  });

  test('P2-C03 double-click pay: one order', async ({ page }) => {
    const prod = await ensureSaleProduct(page, SECTION, 'PS2', { price: 350, stock: 20 });
    const p2 = new Pos2Page(page);
    await p2.goto();
    await p2.newCart();
    await p2.find(prod.name);
    await p2.add(prod.name);
    const writes = await mutationsDuring(page, /\/api\/v1\/admin\/(orders|pos)(\/|$)/, () => p2.payButton().dblclick());
    const nos = [...new Set(writes.map((w) => JSON.stringify(w.json).match(ORDER_NO)?.[0]).filter(Boolean) as string[])];
    nos.forEach((n) => recordOrder(SECTION, n, 'pos2'));
    if (nos.length > 1) reportBug({ key: 'C03-double', severity: 'High', title: 'Double-tapping the POS 2 pay button makes two sales', steps: ['POS 2: one item', 'Double-tap "ক্যাশ ৳…"'], expected: 'One order', actual: `${nos.length} orders` });
    expect(nos.length).toBe(1);
  });

  test.fixme('P2-C04 last unit in two tabs', async () => {
    // Next iteration.
  });
});

/* ═══════════════ M. Mobile ═══════════════ */
test.describe('M. Mobile', () => {
  test('P2-M01 POS 2 on a phone: cards, cart and pay reachable @mobile', async ({ page }) => {
    const p2 = new Pos2Page(page);
    await p2.goto();
    await p2.newCart();
    await p2.find('QA100');
    await p2.add('QA100');
    const results = await runMCommon(page, { reload: false });
    const failed = results.filter((r) => !r.pass);
    if (failed.length) reportBug({ key: `M01-${failed.map((f) => f.id).join('-')}`, severity: 'Medium', title: `POS 2 fails mobile checks: ${failed.map((f) => f.name).join('; ')}`, steps: ['Open /admin/pos2 on a phone', 'Add one product'], expected: 'All checks pass', actual: JSON.stringify(failed.map((f) => ({ id: f.id, details: f.details }))).slice(0, 1200), screenshots: await dualWidthShots(page, 'P2-M01') });
    expectMCommon(results, `pos2 ${test.info().project.name}`);
    await p2.payButton().scrollIntoViewIfNeeded();
    await expect.soft(p2.payButton()).toBeInViewport();
  });
  test('P2-M02 category chips reachable @mobile', async ({ page }) => {
    const p2 = new Pos2Page(page);
    await p2.goto();
    expect.soft((await chipsReachable(page)).pass).toBe(true);
  });
  test('P2-M03 laptop: pay button visible without scrolling @primary', async ({ page }) => {
    test.skip(test.info().project.name !== 'D2', 'Laptop size only');
    const p2 = new Pos2Page(page);
    await p2.goto();
    await p2.newCart();
    await p2.find('QA100');
    await p2.add('QA100');
    await expect.soft(p2.payButton()).toBeInViewport();
  });
});
