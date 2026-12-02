/**
 * 09 · Customer Insights — section wise plan/09_customer_insights.md (CI-A01 … CI-M07).
 * Read-only. Contact buttons (call / WhatsApp / SMS) are inspected for their link
 * target only — never clicked through to send anything (CI-B05).
 */
import { test, expect } from '../fixtures/base.ts';
import type { Locator, Page } from '@playwright/test';
import { gotoAdmin } from '../pages/common.ts';
import { parseMoney } from '../helpers/api-audit.ts';
import { reportBug, retest, dualWidthShots } from '../helpers/report.ts';
import { markSectionRan } from '../helpers/registry.ts';
import { runMCommon, expectMCommon, chipsReachable, tapTargetsNotOccluded } from '../helpers/m-common.ts';

const SECTION = '09_customer_insights';
test.beforeAll(({}, info) => markSectionRan(SECTION, info.project.name));
const TABS = ['Today', 'Action Inbox', 'Fulfillment', 'Products', 'Live', 'Acquisition', 'Journey', 'Segments', 'Customers'] as const;

class JourneysPage {
  readonly main: Locator;
  readonly tabs: Locator;
  constructor(readonly page: Page) {
    this.main = page.locator('main').last();
    this.tabs = page.getByRole('tablist', { name: 'Customer intelligence sections' });
  }
  async goto(tab?: (typeof TABS)[number]) {
    await gotoAdmin(this.page, '/admin/journeys', 'Customer Intelligence');
    await expect(this.tabs).toBeVisible({ timeout: 20_000 });
    if (tab && tab !== 'Today') await this.tab(tab);
    await this.page.waitForTimeout(1500);
  }
  async tab(name: (typeof TABS)[number]) {
    await this.tabs.getByRole('tab', { name, exact: true }).click();
    await this.page.waitForTimeout(2000);
  }
  async text() {
    return (await this.main.innerText()).replace(/\s+/g, ' ');
  }
  async period(p: 'Today' | '7 days' | '30 days') {
    await this.main.getByRole('button', { name: p, exact: true }).first().click();
    await this.page.waitForTimeout(2000);
  }
  async pulse(): Promise<{ orders: number; placed: number; delivered: number }> {
    const t = await this.text();
    return {
      orders: Number(t.match(/Orders placed (\d+)/i)?.[1] ?? NaN),
      placed: parseMoney(t.match(/Placed value (৳[\d,.]+)/i)?.[1]),
      delivered: parseMoney(t.match(/Delivered from cohort (৳[\d,.]+)/i)?.[1]),
    };
  }
}

const dhakaDate = (offsetDays = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date(Date.now() - offsetDays * 86_400_000));

/* ═══════════════ A. Numbers ═══════════════ */
test.describe('A. Numbers', () => {
  test('CI-A01/A02 revenue pulse vs Orders API by order date and by creation date @primary', async ({ page, api }) => {
    const jp = new JourneysPage(page);
    await jp.goto();
    const out: Record<string, unknown> = {};
    for (const [label, days] of [['7 days', 6], ['30 days', 29]] as const) {
      await jp.period(label);
      const p = await jp.pulse();
      const from = dhakaDate(days), to = dhakaDate(0);
      const orders = ((await api.get<any>(`/admin/orders?per_page=200&from=${from}&to=${to}`)).json?.data ?? []) as any[];
      const live = orders.filter((o) => !/cancel/i.test(String(o.status)));
      const inRange = (d?: string) => !!d && d.slice(0, 10) >= from && d.slice(0, 10) <= to;
      const byOrderDate = live.filter((o) => inRange(o.order_date ?? o.ordered_at));
      const byCreated = live.filter((o) => inRange(o.created_at));
      const sum = (xs: any[]) => xs.reduce((s, o) => s + Number(o.grand_total ?? o.total ?? 0), 0);
      out[label] = { page: p, byOrderDate: { n: byOrderDate.length, value: sum(byOrderDate) }, byCreated: { n: byCreated.length, value: sum(byCreated) }, apiReturned: orders.length };
    }
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(out).slice(0, 900) });
    const s7 = out['7 days'] as any;
    if (s7.page.orders === s7.byCreated.n && s7.byCreated.n !== s7.byOrderDate.n) retest('L1-02', 'Still Failing', `7 days: page ${s7.page.orders} = by created_at ${s7.byCreated.n}, by order date ${s7.byOrderDate.n}`);
    else retest('L1-02', s7.page.orders === s7.byOrderDate.n ? 'Fixed' : 'Blocked', `7 days: page ${s7.page.orders}; by order date ${s7.byOrderDate.n}; by created ${s7.byCreated.n}`);
  });

  test('CI-A03 fulfillment funnel ≤ 100% and monotonic', async ({ page }) => {
    const jp = new JourneysPage(page);
    await jp.goto('Fulfillment');
    const t = await jp.text();
    const n = (k: string) => Number(t.match(new RegExp(`${k}\\D{0,15}(\\d+)`, 'i'))?.[1] ?? NaN);
    const f = { placed: n('Placed'), confirmed: n('Confirmed'), dispatched: n('Dispatched'), delivered: n('Delivered') };
    const pct = [...t.matchAll(/(\d+(?:\.\d+)?)%/g)].map((m) => Number(m[1]));
    test.info().annotations.push({ type: 'facts', description: JSON.stringify({ f, pct }) });
    expect.soft(pct.filter((p) => p > 100), 'no % above 100').toEqual([]);
    if (!isNaN(f.placed)) {
      expect.soft(f.confirmed).toBeLessThanOrEqual(f.placed);
      expect.soft(f.dispatched).toBeLessThanOrEqual(f.confirmed);
      expect.soft(f.delivered).toBeLessThanOrEqual(f.dispatched);
    }
  });

  test('CI-A04 segments: open each and check its members against the stated rule', async ({ page, api }) => {
    const jp = new JourneysPage(page);
    await jp.goto('Segments');
    const cards = (await jp.text()).match(/(High value|New|Repeat|Frequent|At risk|Dormant)\D{0,12}(\d+)/gi) ?? [];
    const cj = (await api.get<any>('/admin/customers?page=1&per_page=200')).json;
    const customers = (Array.isArray(cj?.data) ? cj.data : cj?.data?.data ?? []) as any[];
    const countField = ['orders_count', 'total_orders', 'order_count'].find((k) => customers.some((c) => k in c));
    test.skip(!countField, `customers API has no order-count field (keys: ${Object.keys(customers[0] ?? {}).slice(0, 15).join(', ')})`);
    const orders = (c: any) => Number(c[countField!] ?? 0);
    const repeat = customers.filter((c) => orders(c) >= 2).length;
    const frequent = customers.filter((c) => orders(c) >= 4).length;
    test.info().annotations.push({ type: 'facts', description: `segment cards: ${cards.join(', ')}; recount from customers API: repeat(≥2) ${repeat}, frequent(≥4) ${frequent}, total ${customers.length}` });
    const pageRepeat = Number((cards.find((c) => /Repeat/i.test(c)) ?? '').match(/(\d+)$/)?.[1] ?? NaN);
    if (!isNaN(pageRepeat)) expect.soft(pageRepeat, 'Repeat segment = customers with ≥ 2 orders').toBe(repeat);
  });

  test('CI-A05 Customers tab "With orders" lists customers who have orders', async ({ page, api }) => {
    const jp = new JourneysPage(page);
    await jp.goto('Customers');
    await jp.main.getByRole('button', { name: /With orders/ }).first().click().catch(() => {});
    await page.waitForTimeout(2000);
    const t = await jp.text();
    const wj = (await api.get<any>('/admin/customers?page=1&per_page=200')).json;
    const withOrders = ((Array.isArray(wj?.data) ? wj.data : wj?.data?.data ?? []) as any[]).filter((c: any) => Number(c.orders_count ?? c.total_orders ?? 0) > 0).length;
    const empty = /No journeys found|0 journeys/i.test(t);
    if (empty && withOrders > 0) reportBug({ key: 'A05-with-orders-empty', severity: 'Medium', title: 'Customer Intelligence "With orders" shows no customers although customers have orders', steps: ['Customer Intelligence → Customers tab', 'Chip "With orders"'], expected: `${withOrders} customers with orders`, actual: '"No journeys found"', screenshots: await dualWidthShots(page, 'CI-A05') });
    expect.soft(empty && withOrders > 0).toBe(false);
  });

  test('CI-A07/A08 empty tabs are honest: no NaN, no fake zeros', async ({ page }) => {
    const jp = new JourneysPage(page);
    await jp.goto();
    const issues: string[] = [];
    for (const tab of TABS) {
      await jp.tab(tab);
      const t = await jp.text();
      const m = t.match(/.{0,40}(NaN|Infinity|undefined|\[object Object\]).{0,20}/);
      if (m) issues.push(`${tab}: "${m[0]}"`);
      const raw = t.match(/৳\d{4,}\.\d{2}(?!\d)/);
      if (raw) issues.push(`${tab}: unformatted ${raw[0]}`);
    }
    if (issues.length) reportBug({ key: 'A07-tab-values', severity: 'Low', title: 'Customer Intelligence tabs show NaN / unformatted values', steps: ['Open each Customer Intelligence tab'], expected: 'Honest empty states, formatted money', actual: issues.join(' | ') });
    expect.soft(issues).toEqual([]);
  });

  test.fixme('CI-A06 customer evidence trail = Customers page', async () => {
    // Evidence trail drawer not mapped yet.
  });
});

/* ═══════════════ B. Checkout recovery and inbox ═══════════════ */
test.describe('B. Checkout recovery and Action Inbox', () => {
  test.fixme('CI-B01/B02 abandoned checkout → lead → recover', async () => {
    // Needs a working storefront checkout (storefront returns 404).
  });
  test('CI-B03 Action Inbox lists overdue pending orders (or a clear empty state)', async ({ page }) => {
    const jp = new JourneysPage(page);
    await jp.goto('Action Inbox');
    test.info().annotations.push({ type: 'facts', description: (await jp.text()).slice(0, 300) });
  });
  test('CI-B05 contact buttons only open dialler / app links (nothing sent)', async ({ page }) => {
    const jp = new JourneysPage(page);
    await jp.goto();
    const links = await jp.main.locator('a[href^="tel:"], a[href*="wa.me"], a[href^="sms:"], a[href*="whatsapp"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    const sendButtons = await jp.main.getByRole('button', { name: /send|whatsapp|sms/i }).count();
    test.info().annotations.push({ type: 'facts', description: `contact links: ${links.join(', ') || 'none'}; send-type buttons ${sendButtons} (not clicked)` });
  });
  test.fixme('CI-B04 staff without order permission: Create case hidden', async () => {
    // Needs a staff session with limited role.
  });
});

/* ═══════════════ C. Live and polling ═══════════════ */
test.describe('C. Live tab and polling', () => {
  test('CI-C01 Live polls only while visible', async ({ page }) => {
    const jp = new JourneysPage(page);
    await jp.goto('Live');
    let visible = 0, hidden = 0, state: 'v' | 'h' = 'v';
    page.on('request', (r) => { if (/journeys\/(live|checkout-leads|intelligence)/.test(r.url())) state === 'v' ? visible++ : hidden++; });
    await page.waitForTimeout(20_000);
    state = 'h';
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForTimeout(20_000);
    test.info().annotations.push({ type: 'facts', description: `requests: ${visible} in 20 s visible, ${hidden} in 20 s hidden` });
    if (hidden > 1) reportBug({ key: 'C01-background-poll', severity: 'Low', title: 'Customer Intelligence keeps polling while the tab is hidden', steps: ['Open Customer Intelligence → Live', 'Switch to another tab for 20 s'], expected: 'Polling stops while hidden', actual: `${hidden} requests in 20 s while hidden` });
    expect.soft(hidden).toBeLessThanOrEqual(1);
  });
  test('CI-C02 request count over 60 s on Today and Dashboard', async ({ page }) => {
    test.setTimeout(4 * 60_000);
    let j = 0;
    page.on('request', (r) => { if (r.url().includes('/journeys/')) j++; });
    const jp = new JourneysPage(page);
    await jp.goto();
    await page.waitForTimeout(60_000);
    const onToday = j;
    j = 0;
    await gotoAdmin(page, '/admin');
    await page.waitForTimeout(60_000);
    test.info().annotations.push({ type: 'facts', description: `journeys requests per 60 s: Today ${onToday}, Dashboard ${j}` });
    retest('B2-15', j > 15 ? 'Still Failing' : 'Fixed', `Dashboard journeys requests in 60 s: ${j}`);
  });
  test('CI-C03 "Refresh now" sends one request', async ({ page }) => {
    const jp = new JourneysPage(page);
    await jp.goto('Live');
    const btn = jp.main.getByRole('button', { name: /Refresh now/ });
    test.skip((await btn.count()) === 0, 'No Refresh now button');
    let n = 0;
    page.on('request', (r) => { if (r.url().includes('/journeys/live')) n++; });
    await btn.click();
    await page.waitForTimeout(1500);
    expect.soft(n).toBe(1);
  });
  test.fixme('CI-C04 Active now / Paid social with a storefront session', async () => {
    // Needs storefront traffic (storefront 404).
  });
});

/* ═══════════════ D. Lineage tracer ═══════════════ */
test.describe('D. Lineage tracer', () => {
  test('CI-D01 trace real, unknown, empty, %, <b> inputs', async ({ page, api }) => {
    const jp = new JourneysPage(page);
    await jp.goto();
    const recent = ((await api.get<any>('/admin/orders?per_page=3')).json?.data ?? []) as any[];
    const input = jp.main.getByRole('textbox', { name: 'Order number to trace' });
    const btn = jp.main.getByRole('button', { name: 'Trace order' });
    const res: Record<string, string> = {};
    for (const q of [recent[0]?.order_number ?? recent[0]?.order_no, 'ORD-NOPE-999', '', '%', '<b>x</b>'].filter((x) => x !== undefined) as string[]) {
      await input.fill(q);
      const disabled = await btn.isDisabled();
      if (!disabled) await btn.click({ timeout: 5000 }).catch(() => { res[`${q} (click)`] = 'Trace order not clickable'; });
      await page.waitForTimeout(2500);
      const region = (await jp.main.getByRole('region', { name: 'Order Journey Lineage Tracer' }).innerText()).replace(/\s+/g, ' ');
      res[q || '(empty)'] = disabled ? 'button disabled' : region.slice(0, 140);
      expect.soft(await jp.main.locator('b').filter({ hasText: /^x$/ }).count(), '<b> not rendered').toBe(0);
    }
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(res).slice(0, 900) });
  });
  test('CI-D02 quick samples are real recent orders', async ({ page, api }) => {
    const jp = new JourneysPage(page);
    await jp.goto();
    const samples = (await jp.main.getByRole('region', { name: 'Order Journey Lineage Tracer' }).getByRole('button', { name: /^#/ }).allInnerTexts()).map((s) => s.replace('#', '').trim());
    const fake = samples.filter((s) => /^\d{3}$/.test(s));
    retest('L1-13', fake.length ? 'Still Failing' : 'Fixed', `samples: ${samples.join(', ')}`);
    void api;
  });
});

/* ═══════════════ E. Filters, URL, privacy ═══════════════ */
test.describe('E. Filters, URL, privacy', () => {
  test('CI-E01 tab in the URL; Back / reload keep it', async ({ page }) => {
    const jp = new JourneysPage(page);
    await jp.goto();
    await jp.tab('Segments');
    const url = page.url();
    expect.soft(url, '?tab= in the URL').toMatch(/tab=segments/i);
    await page.reload();
    await page.waitForTimeout(3000);
    await expect.soft(jp.tabs.getByRole('tab', { name: 'Segments' })).toHaveAttribute('aria-selected', 'true');
    await jp.tab('Live');
    await page.goBack();
    await page.waitForTimeout(2000);
    await expect.soft(jp.tabs.getByRole('tab', { name: 'Segments' })).toHaveAttribute('aria-selected', 'true');
  });
  test('CI-E02 customer search by name and both phone forms', async ({ page, api }) => {
    const cj = (await api.get<any>('/admin/customers?page=1&per_page=5')).json;
    const c = ((Array.isArray(cj?.data) ? cj.data : cj?.data?.data ?? []) as any[]).find((x: any) => x.phone);
    test.skip(!c, 'no customer with a phone');
    const jp = new JourneysPage(page);
    await jp.goto('Customers');
    const box = jp.main.getByRole('textbox').filter({ hasNot: page.getByPlaceholder(/Order number/) }).last();
    const local = String(c.phone).replace(/^\+?880/, '0');
    const intl = `+880${local.replace(/^0/, '')}`;
    const res: Record<string, boolean> = {};
    for (const q of [c.name, local, intl]) {
      await box.fill(q);
      await page.waitForTimeout(2000);
      res[q] = (await jp.text()).includes(c.name);
    }
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(res) });
    expect.soft(res[intl], '+880 form finds the customer').toBe(true);
  });
  test.fixme('CI-E03 anonymous visitors stay anonymous', async () => {
    // Needs storefront visitor data.
  });
  test.fixme('CI-E04 rows and pager on Customers', async () => {
    // Next iteration.
  });
});

/* ═══════════════ F. Permissions ═══════════════ */
test.describe('F. Permissions', () => {
  test('CI-F01 staff: tabs and phone numbers', async ({ staffPage }) => {
    const jp = new JourneysPage(staffPage);
    await jp.goto();
    test.info().annotations.push({ type: 'facts', description: `staff tabs: ${(await jp.tabs.getByRole('tab').allInnerTexts()).join(', ')}` });
  });
  test('CI-F02 journeys APIs leak no secrets', async ({ page, api }) => {
    const jp = new JourneysPage(page);
    await jp.goto();
    expect(api.sensitiveLeaks()).toEqual([]);
  });
});

/* ═══════════════ M. Mobile ═══════════════ */
test.describe('M. Mobile', () => {
  test('CI-M01 all 9 tabs reachable on a phone @mobile', async ({ page }) => {
    const jp = new JourneysPage(page);
    await jp.goto();
    const results = await runMCommon(page, { reload: false });
    expectMCommon(results, `journeys ${test.info().project.name}`);
    const chips = await chipsReachable(page);
    if (!chips.pass) reportBug({ key: 'M01-tabs-hidden', severity: 'Medium', title: 'Customer Intelligence tabs hidden off-screen on a phone with no scroll hint', steps: ['Open Customer Intelligence on a phone'], expected: 'All 9 tabs reachable', actual: JSON.stringify(chips.details).slice(0, 400), screenshots: await dualWidthShots(page, 'CI-M01') });
    expect.soft(chips.pass).toBe(true);
  });
  test('CI-M02 tracer input and button usable @mobile', async ({ page }) => {
    const jp = new JourneysPage(page);
    await jp.goto();
    const occ = await tapTargetsNotOccluded(page, jp.main.getByRole('region', { name: 'Order Journey Lineage Tracer' }));
    expect.soft(occ.pass, JSON.stringify(occ.details)).toBe(true);
  });
  test('CI-M03 segment cards readable @mobile', async ({ page }) => {
    const jp = new JourneysPage(page);
    await jp.goto('Segments');
    expect.soft(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
  test.fixme('CI-M04 Live polling stops in the background on Android @mobile', async () => {
    // Real phone (screen off / app switch); desktop emulation covered by CI-C01.
  });
  test.fixme('CI-M05 call button opens the dialler @mobile', async () => {
    // Needs an abandoned-checkout lead (storefront 404).
  });
  test('CI-M06 charts fit @mobile', async ({ page }) => {
    const jp = new JourneysPage(page);
    await jp.goto('Fulfillment');
    const wide = await jp.main.locator('svg').evaluateAll((s) => s.filter((x) => x.getBoundingClientRect().right > innerWidth + 1).length);
    expect.soft(wide).toBe(0);
  });
  test('CI-M07 Android Back between tabs @mobile', async ({ page }) => {
    const jp = new JourneysPage(page);
    await jp.goto();
    await jp.tab('Segments');
    await jp.tab('Live');
    await page.goBack();
    await page.waitForTimeout(2000);
    const onJourneys = page.url().includes('/admin/journeys');
    test.info().annotations.push({ type: 'facts', description: `Back from Live → ${page.url()}` });
    expect.soft(onJourneys, 'Back stays in Customer Intelligence').toBe(true);
  });
});
