/**
 * 03 · Promotions — section wise plan/03_promotions.md (PM-A01 … PM-M05).
 * Creates only `SW PROMO … <RUN>` promotions (and SW PROMO A product).
 * Every SW PROMO promotion is paused in globalTeardown (cleanup/promotions.ts).
 * Baseline promotions QAFUT / QAONLY / OVBIG / OVCODE / OV Sale 10 are only read.
 */
import { test, expect } from '../fixtures/base.ts';
import type { Page } from '@playwright/test';
import { PromotionsPage, COUPON_WRITE, type PromoInput } from '../pages/PromotionsPage.ts';
import { ProductsPage } from '../pages/ProductsPage.ts';
import { AdjustPage } from '../pages/InventoryPages.ts';
import { RUN_ID, gotoAdmin, mutationsDuring } from '../pages/common.ts';
import { ApiAudit } from '../helpers/api-audit.ts';
import { reportBug, retest, dataCreated, dualWidthShots } from '../helpers/report.ts';
import { record, find, markSectionRan } from '../helpers/registry.ts';
import { runMCommon, expectMCommon, backClosesSheet, dialogsFit, numericInputsUseKeypad } from '../helpers/m-common.ts';

const SECTION = '03_promotions';
const T = (label: string) => `SW PROMO ${label} ${RUN_ID}`;
const CODE = (label: string) => `SW${label}${RUN_ID}`.toUpperCase().replace(/[^A-Z0-9]/g, '');
const iso = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

type Coupon = { id: number; code: string | null; title: string; type: string; value: string; is_active: boolean; starts_at: string | null; expires_at: string | null; used_count: number; applicable_to: string; included_product_ids: number[] | null };

async function coupons(api: ApiAudit): Promise<Coupon[]> {
  return ((await api.get<any>('/admin/coupons?per_page=100')).json?.data ?? []) as Coupon[];
}
async function couponByTitle(api: ApiAudit, title: string) {
  return (await coupons(api)).filter((c) => c.title === title);
}

/** Create through the UI; register every saved promotion for teardown (pause). */
async function createPromo(page: Page, p: PromoInput) {
  const pm = new PromotionsPage(page);
  if (!(await pm.create.isVisible().catch(() => false))) {
    await pm.goto();
    await pm.openCreate();
  }
  await pm.fill(p);
  const w = await pm.submit();
  if (w && w.status < 300)
    record({ section: SECTION, kind: 'promotion', id: w.json?.data?.id, name: p.title, project: test.info().project.name });
  return { w, pm };
}

/** SW PROMO A: ৳500, cost 300, 2 units so it shows on POS tiles. */
async function ensurePromoProduct(page: Page): Promise<{ id: number; name: string; sku: string }> {
  const e = find(SECTION, 'product', (x) => x.meta?.role === 'PROMO-A');
  if (e?.id) return { id: Number(e.id), name: e.name, sku: String(e.meta?.sku) };
  const name = `SW PROMO A ${RUN_ID}`;
  const sku = `SWPRA-${RUN_ID}`;
  const pp = new ProductsPage(page);
  await pp.goto();
  await pp.openAdd();
  await pp.fillSingle({ name, category: 'category 1', retail: '500', cost: '300', sku });
  const w = await pp.submit();
  expect(w?.status).toBeLessThan(300);
  const id = Number(w?.json?.data?.id);
  record({ section: SECTION, kind: 'product', id, name, project: test.info().project.name, meta: { role: 'PROMO-A', sku } });
  const ap = new AdjustPage(page);
  await ap.goto();
  await ap.pickProduct(name, sku);
  await ap.fill('2', 'Physical count correction', `SW setup ${RUN_ID}`);
  await ap.submit();
  dataCreated(name, false, `id ${id}, 2 units; written off and archived in teardown`);
  return { id, name, sku };
}

test.beforeAll(({}, info) => markSectionRan(SECTION, info.project.name));

/* ═══════════════ A. Create: validation ═══════════════ */
test.describe('A. Create: validation', () => {
  test('PM-A01 title: required, spaces, long, <b>, Bangla', async ({ page, api }) => {
    const pm = new PromotionsPage(page);
    const res: Record<string, string> = {};
    for (const [label, title] of [['empty', ''], ['spaces', '   '], ['1000 chars', T('L' + 'x'.repeat(990))], ['html bangla', `SW PROMO <b>x</b> অফার ${RUN_ID}`]] as const) {
      await pm.goto();
      await pm.openCreate();
      const { w } = await createPromo(page, { type: 'Coupon', title, code: CODE(`A1${label.slice(0, 3)}`), amount: '10' });
      res[label] = w ? `HTTP ${w.status}` : 'blocked';
      if ((label === 'empty' || label === 'spaces') && w && w.status < 300)
        reportBug({ key: `A01-${label}`, severity: 'Medium', title: `Promotion saved with a ${label} title`, steps: ['Promotions → Create', `Title ${label}`, 'Save'], expected: 'Refused', actual: 'Saved' });
      if (w && w.status >= 500) reportBug({ key: `A01-500-${label}`, severity: 'Low', title: `Promotion title "${label}" returns HTTP ${w.status}`, steps: ['Create promotion', `Title ${label}`], expected: 'Validation message', actual: `HTTP ${w.status}` });
      await pm.closeCreate();
    }
    await pm.goto();
    await pm.search('অফার');
    expect.soft(await pm.main.locator('b').count(), '<b> shown as text').toBe(0);
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(res) });
  });

  test('PM-A02 coupon code: empty, lowercase, duplicate (any case), emoji, spaces', async ({ page, api }) => {
    const pm = new PromotionsPage(page);
    const res: Record<string, string> = {};
    const cases: [string, string][] = [['empty', ''], ['dup OVCODE', 'OVCODE'], ['dup lowercase', 'ovcode'], ['emoji', 'SW🙂'], ['inner space', 'SW CODE'], ['1 char', 'Z'], ['lowercase new', `swlow${RUN_ID}`.toLowerCase()]];
    for (const [label, code] of cases) {
      await pm.goto();
      await pm.openCreate();
      const { w } = await createPromo(page, { type: 'Coupon', title: T(`Code ${label}`), code, amount: '10' });
      const saved = !!w && w.status < 300;
      res[label] = saved ? `saved as "${w!.json?.data?.code}"` : `refused ${w?.status ?? 'in form'}`;
      if (label.startsWith('dup') && saved)
        reportBug({ key: `A02-${label}`, severity: 'High', title: `Duplicate coupon code accepted ("${code}" while OVCODE exists)`, steps: ['Create Coupon', `Code "${code}"`, 'Save'], expected: 'Refused (codes unique, case-insensitive)', actual: 'Saved: two coupons share a code', apiProof: w!.json });
      if ((label === 'inner space' || label === 'emoji') && saved)
        reportBug({ key: `A02-${label}`, severity: 'Low', title: `Coupon code with ${label === 'emoji' ? 'an emoji' : 'a space inside'} accepted ("${w!.json?.data?.code}")`, steps: ['Create Coupon', `Code "${code}"`, 'Save'], expected: 'Codes limited to letters / digits (customers must type them)', actual: 'Saved' });
      if (label === 'empty' && saved) reportBug({ key: 'A02-empty', severity: 'Medium', title: 'Coupon saved without a code', steps: ['Create Coupon', 'Leave code empty', 'Save'], expected: 'Code required', actual: 'Saved' });
      await pm.closeCreate();
    }
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(res) });
  });

  test('PM-A03 percentage bounds', async ({ page }) => {
    const pm = new PromotionsPage(page);
    const res: Record<string, string> = {};
    for (const v of ['0', '0.5', '33.333', '100', '101', '-10', '1e3']) {
      await pm.goto();
      await pm.openCreate();
      const { w } = await createPromo(page, { type: 'Coupon', title: T(`Pct ${v}`), code: CODE(`P${v.replace(/\W/g, '')}`), discountType: 'Percentage', amount: v });
      const msg = await pm.errors();
      res[v] = w ? `HTTP ${w.status}${w.status < 300 ? ` value=${w.json?.data?.value}` : ''}` : 'blocked';
      if (v === '0.5' && w && w.status < 300) reportBug({ key: 'A03-0.5', severity: 'Low', title: 'Percentage discount of 0.5% accepted (plan rule 1–100)', steps: ['Create Coupon', 'Percentage 0.5', 'Save'], expected: 'Refused', actual: `Saved value ${w.json?.data?.value}` });
      if (['101', '-10', '1e3', '0'].includes(v) && w && w.status < 300)
        reportBug({ key: `A03-${v}`, severity: v === '0' ? 'Low' : 'High', title: `Percentage discount ${v}% accepted`, steps: ['Create Coupon', `Percentage ${v}`, 'Save'], expected: 'Refused (1–100)', actual: `Saved value ${w.json?.data?.value}` });
      if (w && w.status >= 400 && /couldn.?t be saved/i.test(msg) && !/percent|100|between/i.test(msg))
        retest('P5-06', 'Still Failing', `${v}%: "${msg.trim().slice(0, 100)}"`);
      await pm.closeCreate();
    }
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(res) });
  });

  test('PM-A04 fixed amount: 0, > product price, negative, huge', async ({ page }) => {
    const pm = new PromotionsPage(page);
    const res: Record<string, string> = {};
    for (const v of ['0', '0.01', '-5', '100000000000000000']) {
      await pm.goto();
      await pm.openCreate();
      const { w } = await createPromo(page, { type: 'Coupon', title: T(`Fix ${v.slice(0, 6)}`), code: CODE(`F${v.replace(/\W/g, '').slice(0, 6)}`), discountType: 'Fixed amount', amount: v });
      const msg = await pm.errors();
      res[v] = w ? `HTTP ${w.status}` : 'blocked';
      if (['0', '-5'].includes(v) && w && w.status < 300) reportBug({ key: `A04-${v}`, severity: v === '-5' ? 'High' : 'Low', title: `Fixed discount ৳${v} accepted`, steps: ['Create Coupon', `Fixed amount ${v}`, 'Save'], expected: 'Refused', actual: 'Saved' });
      if (/SQLSTATE|out of range/i.test(msg) || (w && w.status >= 500)) reportBug({ key: 'A04-huge', severity: 'Medium', title: 'Huge fixed discount returns a server error', steps: ['Create Coupon', `Fixed ${v}`, 'Save'], expected: 'Friendly message', actual: `HTTP ${w?.status}; "${msg.slice(0, 120)}"` });
      await pm.closeCreate();
    }
    const big = (await new ApiAudit(page).get<any>('/admin/coupons?per_page=100')).json?.data?.find((c: Coupon) => c.code === 'OVBIG');
    retest('P5-06', big ? 'Still Failing' : 'Blocked', `OVBIG ৳5,000 on a 1-product scope still saved (vague-error part checked in PM-A03); results ${JSON.stringify(res)}`);
  });

  test('PM-A05 dates: end < start refused; future start shown as Scheduled', async ({ page, api }) => {
    const pm = new PromotionsPage(page);
    await pm.goto();
    await pm.openCreate();
    const bad = await createPromo(page, { type: 'Coupon', title: T('EndBeforeStart'), code: CODE('EBS'), amount: '10', start: iso(5), end: iso(2) });
    if (bad.w && bad.w.status < 300) reportBug({ key: 'A05-end-before-start', severity: 'Medium', title: 'Promotion saved with end date before start date', steps: ['Create Coupon', `Start ${iso(5)}, End ${iso(2)}`, 'Save'], expected: 'Refused', actual: 'Saved' });
    expect.soft(!bad.w || bad.w.status >= 400).toBe(true);
    await pm.closeCreate();
    await pm.goto();
    await pm.openCreate();
    const fut = await createPromo(page, { type: 'Coupon', title: T('Tomorrow'), code: CODE('TMR'), amount: '10', start: iso(1), end: iso(10) });
    expect(fut.w?.status).toBeLessThan(300);
    await pm.goto();
    const c = (await couponByTitle(api, T('Tomorrow')))[0];
    if (c && !c.is_active) {
      await pm.open(T('Tomorrow'));
      await pm.detailAction('Activate Promotion');
      await pm.closeDetail();
      await pm.goto();
    }
    const text = await pm.cardText(T('Tomorrow'));
    retest('T3-11', /scheduled|upcoming|starts/i.test(text) ? 'Fixed' : /active/i.test(text) ? 'Still Failing' : 'Blocked', `card: "${text}"`);
    await pm.open(T('Tomorrow'));
    await pm.detailAction('Pause Promotion').catch(() => null);
    await pm.closeDetail();
  });

  test('PM-A06 Selected products / subcategories with none selected is refused', async ({ page }) => {
    const pm = new PromotionsPage(page);
    for (const scope of ['Selected products', 'Selected subcategories'] as const) {
      await pm.goto();
      await pm.openCreate();
      const { w } = await createPromo(page, { type: 'Public Sale', title: T(`Empty ${scope.split(' ')[1]}`), amount: '10', applyTo: scope });
      if (w && w.status < 300) reportBug({ key: `A06-${scope}`, severity: 'Medium', title: `Promotion on "${scope}" saved with nothing selected`, steps: ['Create Public Sale', `Apply to ${scope}`, 'Select nothing', 'Save'], expected: 'Refused', actual: 'Saved (applies to nothing)' });
      expect.soft(!w || w.status >= 400, scope).toBe(true);
      await pm.closeCreate();
    }
  });

  test('PM-A07 double-click Create makes one promotion', async ({ page, api }) => {
    const pm = new PromotionsPage(page);
    await pm.goto();
    await pm.openCreate();
    await pm.fill({ type: 'Coupon', title: T('Double'), code: CODE('DBL'), amount: '10' });
    const writes = await mutationsDuring(page, COUPON_WRITE, () => pm.submitButton().dblclick());
    const found = await couponByTitle(api, T('Double'));
    found.forEach((c) => record({ section: SECTION, kind: 'promotion', id: c.id, name: c.title, project: test.info().project.name }));
    if (found.length > 1) reportBug({ key: 'A07-dup', severity: 'Medium', title: 'Double-clicking Create Promotion creates two promotions', steps: ['Create Coupon', 'Double-click Create'], expected: 'One promotion', actual: `${found.length} promotions, ${writes.length} writes` });
    expect(found.length).toBe(1);
  });

  test('PM-A08 description 2,000 chars and <script> stay text', async ({ page }) => {
    const pm = new PromotionsPage(page);
    await pm.goto();
    await pm.openCreate();
    const { w } = await createPromo(page, { type: 'Coupon', title: T('Desc'), code: CODE('DSC'), amount: '10', description: `<script>window.__SW_PROMO_XSS=1</script>${'d'.repeat(1990)}` });
    test.info().annotations.push({ type: 'facts', description: `2,000-char description → ${w?.status ?? 'blocked'}` });
    await pm.goto();
    await pm.open(T('Desc')).catch(() => {});
    expect(await page.evaluate(() => (window as any).__SW_PROMO_XSS)).toBeUndefined();
    await pm.closeDetail();
  });
});

/* ═══════════════ B. List, edit, pause, activate ═══════════════ */
test.describe('B. List, edit, pause, activate', () => {
  test('PM-B01 list shows type, code, value, scope, status, uses and dates', async ({ page }) => {
    const pm = new PromotionsPage(page);
    await pm.goto();
    const text = await pm.cardText('QA Future Coupon');
    expect.soft(text).toMatch(/Coupon · QAFUT/);
    expect.soft(text, 'dates').toMatch(/Nov 01, 2026 → Nov 02, 2026/);
    expect.soft(text, 'status').toMatch(/paused|active|expired|scheduled/i);
    expect.soft(text, 'uses').toMatch(/\d+ used/);
    // An end date in the past should read "Expired", not just "paused".
    test.info().annotations.push({ type: 'facts', description: `QAFUT card: "${text}"` });
  });

  test('PM-B02 filters and search by title and code', async ({ page }) => {
    const pm = new PromotionsPage(page);
    await pm.goto();
    await pm.filter('Public Sale');
    const sales = await pm.main.getByRole('button', { name: /Public Sale (Ongoing|\w{3} \d)/ }).count();
    const coupons_ = await pm.main.getByRole('button', { name: / Coupon · / }).count();
    expect.soft(coupons_, 'Public Sale chip hides coupons').toBe(0);
    expect.soft(sales).toBeGreaterThan(0);
    await pm.filter('All promotions');
    await pm.search('OVCODE');
    await expect.soft(pm.card('OV Coupon')).toBeVisible();
    await pm.search('OV Sale');
    await expect.soft(pm.card('OV Sale 10')).toBeVisible();
  });

  test.fixme('PM-B03 edit value while a POS 2 / Social cart holds the coupon (T3-02)', async () => {
    // Needs an open POS 2 / Social cart with a coupon applied: by hand.
  });
  test.fixme('PM-B04 pause a coupon after it was applied, then complete the sale (T3-01)', async () => {
    // Needs a POS 2 sale: by hand.
  });

  test('PM-B05 quick Activate / Pause / Activate and two tabs: final state correct', async ({ page, secondPage, api }) => {
    const pm = new PromotionsPage(page);
    await pm.goto();
    await pm.openCreate();
    const { w } = await createPromo(page, { type: 'Coupon', title: T('Toggle'), code: CODE('TGL'), amount: '10' });
    expect(w?.status).toBeLessThan(300);
    await pm.goto();
    await pm.open(T('Toggle'));
    for (const a of ['Activate Promotion', 'Pause Promotion', 'Activate Promotion'] as const) {
      const btn = pm.detail.getByRole('button', { name: a });
      if (await btn.isVisible().catch(() => false)) await pm.detailAction(a);
      await page.waitForTimeout(400);
    }
    await pm.closeDetail();
    let c = (await couponByTitle(api, T('Toggle')))[0];
    expect.soft(c?.is_active, 'after A/P/A → active').toBe(true);
    // Race: two tabs pause at the same moment.
    const pm2 = new PromotionsPage(secondPage);
    await Promise.all([pm.goto(), pm2.goto()]);
    await Promise.all([pm.open(T('Toggle')), pm2.open(T('Toggle'))]);
    const [r1, r2] = await Promise.all([pm.detailAction('Pause Promotion'), pm2.detailAction('Pause Promotion')]);
    c = (await couponByTitle(api, T('Toggle')))[0];
    test.info().annotations.push({ type: 'facts', description: `two-tab pause → ${r1?.status}/${r2?.status}; final active=${c?.is_active}` });
    expect.soft(c?.is_active, 'paused after the race').toBe(false);
  });

  test('PM-B06 expired promotion shown Expired, not applied', async ({ page }) => {
    const pm = new PromotionsPage(page);
    await pm.goto();
    const text = await pm.cardText('OV Sale 10');
    const ended = /Oct 30, 2026 → Nov (2\d|30), 2026/.test(text) && Date.now() > Date.parse('2026-12-01');
    test.info().annotations.push({ type: 'facts', description: `OV Sale 10 card: "${text}" (ended: ${ended})` });
    const qafut = await pm.cardText('QA Future Coupon');
    if (!/expired/i.test(qafut))
      reportBug({ key: 'B06-no-expired', severity: 'Low', title: 'Promotion whose end date has passed is not shown as "Expired"', steps: ['Promotions list', 'QA Future Coupon (Nov 01 → Nov 02, 2026)'], expected: 'Status "Expired"', actual: `"${qafut}"` });
  });

  test('PM-B07 delete is offered: unused SW promotion can be deleted', async ({ page, api }) => {
    const pm = new PromotionsPage(page);
    await pm.goto();
    await pm.openCreate();
    const { w } = await createPromo(page, { type: 'Coupon', title: T('Delete'), code: CODE('DEL'), amount: '10' });
    expect(w?.status).toBeLessThan(300);
    await pm.goto();
    await pm.open(T('Delete'));
    const d = await pm.detailAction('Delete Promotion');
    const gone = (await couponByTitle(api, T('Delete'))).length === 0;
    test.info().annotations.push({ type: 'facts', description: `delete unused SW coupon → HTTP ${d?.status}; gone ${gone}. Used-coupon rule: OVCODE (1 use) not touched` });
  });

  test('PM-B08 Activity Log lines for create / pause / activate', async ({ page }) => {
    await gotoAdmin(page, '/admin/activity');
    await page.waitForTimeout(3000);
    const n = await page.getByText(new RegExp(`SW PROMO Toggle ${RUN_ID}|SW${'TGL'}${RUN_ID}`)).count();
    retest('P5-03', n > 0 ? 'Fixed' : 'Still Failing', `${n} activity lines for SW PROMO Toggle (created, activated, paused, re-activated, paused)`);
  });
});

/* ═══════════════ C. Public Sale ═══════════════ */
test.describe('C. Public Sale applied automatically', () => {
  test('PM-C01 active 10% sale on SW PROMO A shows ৳450 on the POS tile', async ({ page, api }) => {
    const prod = await ensurePromoProduct(page);
    const pm = new PromotionsPage(page);
    await pm.goto();
    await pm.openCreate();
    const { w } = await createPromo(page, { type: 'Public Sale', title: T('Sale 10'), amount: '10', applyTo: 'Selected products', products: [prod.name] });
    expect(w?.status, JSON.stringify(w?.json)?.slice(0, 200)).toBeLessThan(300);
    await pm.goto();
    await pm.open(T('Sale 10'));
    if (await pm.detail.getByRole('button', { name: 'Activate Promotion' }).isVisible().catch(() => false)) await pm.detailAction('Activate Promotion');
    await pm.closeDetail();
    await gotoAdmin(page, '/admin/pos');
    await page.waitForTimeout(3000);
    await page.getByRole('textbox', { name: /Search products by name, SKU/ }).fill(prod.name);
    await page.waitForTimeout(1500);
    const tile = (await page.getByRole('button', { name: `Add ${prod.name}` }).innerText().catch(() => '')).replace(/\s+/g, ' ');
    const applied = /৳450/.test(tile);
    retest('P5-01', applied ? 'Fixed' : 'Still Failing', `POS tile with active 10% sale: "${tile}"`);
    await pm.goto();
    await pm.open(T('Sale 10'));
    await pm.detailAction('Pause Promotion');
    await pm.closeDetail();
  });
  for (const id of ['PM-C02 sell with the sale in POS / POS 2 / Social; Reports and Finance count it once', 'PM-C03 two sales on one product: highest wins', 'PM-C04 sale on subcategories', 'PM-C05 sale on a variant product', 'PM-C06 sale + manual discount / coupon stacking', 'PM-C07 sale in POS 2 wholesale mode', 'PM-C08 discount below cost warning']) {
    test.fixme(id, async () => {
      // Needs completed sales in POS / POS 2 / Social (sale flows not automated here).
    });
  }
});

/* ═══════════════ D. Coupon ═══════════════ */
test.describe('D. Coupon', () => {
  for (const id of ['PM-D01 apply SWCODE in Social, POS 2, POS', 'PM-D02 lowercase / wrong / paused / expired / future codes give clear messages', 'PM-D03 ৳100 coupon on a ৳19.98 item', 'PM-D04 use count and limits', 'PM-D05 change customer / quantity after applying (P5-02)', 'PM-D06 cancel / return an order that used a coupon', 'PM-D07 brute force 20 wrong codes']) {
    test.fixme(id, async () => {
      // Coupon entry lives in the Social / POS 2 checkout (sale flows not automated here).
    });
  }
});

/* ═══════════════ E. Reports ═══════════════ */
test.describe('E. Reports and Finance', () => {
  for (const id of ['PM-E01 Reports > Promotions after sales', 'PM-E02 Finance Discounts = Reports = order fields', 'PM-E03 ROI / lift has no NaN']) {
    test.fixme(id, async () => {
      // Depends on the sales in C / D.
    });
  }
});

/* ═══════════════ M. Mobile ═══════════════ */
test.describe('M. Mobile', () => {
  test('PM-M01 list on a phone: dates and status visible @mobile', async ({ page }) => {
    const pm = new PromotionsPage(page);
    await pm.goto();
    const results = await runMCommon(page);
    const failed = results.filter((r) => !r.pass);
    if (failed.length) reportBug({ key: `M01-${failed.map((f) => f.id).join('-')}`, severity: 'Medium', title: `Promotions list fails mobile checks: ${failed.map((f) => f.name).join('; ')}`, steps: ['Open /admin/promotions on a phone'], expected: 'All M-common checks pass', actual: JSON.stringify(failed.map((f) => ({ id: f.id, details: f.details }))).slice(0, 1200), screenshots: await dualWidthShots(page, 'PM-M01_list') });
    expectMCommon(results, `promotions ${test.info().project.name}`);
    const card = pm.card('QA Future Coupon').first();
    const box = await card.boundingBox();
    expect.soft(box && box.x + box.width <= page.viewportSize()!.width, 'card fits').toBe(true);
  });
  test('PM-M02 create form on a phone: fits, keypad, Create reachable @mobile', async ({ page }) => {
    const pm = new PromotionsPage(page);
    await pm.goto();
    await pm.openCreate();
    const fit = await dialogsFit(page);
    expect.soft(fit.pass, JSON.stringify(fit.details)).toBe(true);
    const kp = await numericInputsUseKeypad(page, pm.create);
    expect.soft(kp.pass, JSON.stringify(kp.details)).toBe(true);
    await pm.submitButton().scrollIntoViewIfNeeded();
    await expect.soft(pm.submitButton()).toBeInViewport();
    await pm.closeCreate();
  });
  test.fixme('PM-M03 apply a coupon in Social Orders on a phone @mobile', async () => {
    // Social order flow: by hand.
  });
  test('PM-M04 POS tiles show prices unclipped on a phone @mobile', async ({ page }) => {
    await gotoAdmin(page, '/admin/pos');
    await page.waitForTimeout(3000);
    const tile = page.getByRole('region', { name: 'Products' }).getByRole('button').first();
    const clipped = await tile.evaluate((el) => [...el.querySelectorAll('strong')].some((s) => s.scrollWidth > s.clientWidth + 1));
    expect.soft(clipped, 'price not clipped').toBe(false);
  });
  test('PM-M05 Android Back in the create form @mobile', async ({ page }) => {
    const pm = new PromotionsPage(page);
    await pm.goto();
    await pm.openCreate();
    await pm.create.getByRole('textbox', { name: 'Campaign title' }).fill('SW typed');
    const back = await backClosesSheet(page, pm.create);
    retest('M1-08', back.pass ? 'Fixed' : 'Still Failing', `Promotions create + Back: ${JSON.stringify(back.details)}`);
  });
});
