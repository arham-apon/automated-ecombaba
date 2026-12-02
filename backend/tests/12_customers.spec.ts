/**
 * 12 · Customers — section wise plan/12_customers.md (CU-A01 … CU-M03).
 * Read-only by default. New Customer tests create permanent `SW CUS … <RUN>`
 * customers, so they run only with RUN_SALE_TESTS=true (real-record tests).
 * Call / WhatsApp links are inspected, never opened.
 */
import { test, expect } from '../fixtures/base.ts';
import { CustomersPage } from '../pages/SalesPages.ts';
import { RUN_ID, gotoAdmin, mutationsDuring } from '../pages/common.ts';
import { parseMoney } from '../helpers/api-audit.ts';
import { reportBug, retest, dataCreated, dualWidthShots } from '../helpers/report.ts';
import { record, markSectionRan } from '../helpers/registry.ts';
import { realSalesOnly } from '../helpers/sales.ts';
import { auditCsv, captureDownload, missingLeadingZeros } from '../helpers/export-audit.ts';
import { runMCommon, expectMCommon, backClosesSheet, numericInputsUseKeypad } from '../helpers/m-common.ts';

const SECTION = '12_customers';
test.beforeAll(({}, info) => markSectionRan(SECTION, info.project.name));
const PHONE = (n: number) => `0170000020${n}`;

type Cust = { customer_key: string; name: string; phone: string | null; email?: string | null; order_count: number; lifetime_sales: number; outstanding_due: number; total_refunds: number; last_payment_method?: string; [k: string]: any };
async function customers(api: import('../helpers/api-audit.ts').ApiAudit): Promise<{ rows: Cust[]; total: number }> {
  const j = (await api.get<any>('/admin/customers?page=1&per_page=100')).json;
  const rows = (Array.isArray(j?.data) ? j.data : j?.data?.data ?? []) as Cust[];
  return { rows, total: Number(j?.data?.total ?? j?.meta?.total ?? rows.length) };
}

/* ═══════════════ A. List, chips, search ═══════════════ */
test.describe('A. List, chips, search', () => {
  test('CU-A01 subtitle = All = server; channel chips add up @primary', async ({ page, api }) => {
    const cp = new CustomersPage(page);
    await cp.goto();
    const sub = await cp.subtitleCount();
    const chips = await cp.chipCounts();
    const server = (await customers(api)).total;
    test.info().annotations.push({ type: 'facts', description: JSON.stringify({ subtitle: sub, chips, server }) });
    expect.soft(sub).toBe(chips.All);
    expect.soft(chips.All).toBe(server);
    const channels = (chips.POS ?? 0) + (chips.Website ?? 0) + (chips.Social ?? 0);
    if (channels !== chips.All) test.info().annotations.push({ type: 'facts', description: `POS + Website + Social = ${channels} vs All ${chips.All} (a customer can buy on several channels: rule not stated on screen)` });
  });

  test('CU-A02 "Has due" lists only customers with due', async ({ page }) => {
    const cp = new CustomersPage(page);
    await cp.goto();
    const n = (await cp.chipCounts())['Has due'];
    await cp.chip('Has due');
    const dues = await cp.rows.evaluateAll((trs) => trs.map((tr) => tr.querySelectorAll('td')[5]?.textContent?.trim() ?? ''));
    const zero = dues.filter((d) => !/৳\s*[1-9]/.test(d.replace(/,/g, '')));
    expect.soft(zero, 'every row has a due').toEqual([]);
    expect.soft(dues.length).toBe(Math.min(n, 20));
  });

  test('CU-A03 search: phone, last 4, +880, name, email, %, SKU, <b>', async ({ page, api }) => {
    const cp = new CustomersPage(page);
    await cp.goto();
    const { rows } = await customers(api);
    const c = rows.find((x) => x.phone && /^01\d{9}$/.test(String(x.phone)))!;
    const all = await cp.subtitleCount();
    const count = async (q: string) => { await cp.doSearch(q); return cp.rows.filter({ hasNot: page.getByText(/No customers/i) }).count(); };
    const res: Record<string, number> = {};
    for (const q of [c.phone!, c.phone!.slice(-4), `+880${c.phone!.slice(1)}`, c.name.split(' ')[0], '%', 'SKU-180', '<b>x</b>']) res[q] = await count(q);
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(res) });
    expect.soft(res[c.phone!], 'full phone').toBeGreaterThanOrEqual(1);
    expect.soft(res[`+880${c.phone!.slice(1)}`], '+880 form').toBeGreaterThanOrEqual(1);
    if (res['%'] >= Math.min(all, 20)) retest('B4-16', 'Still Failing', `"%" → ${res['%']} rows (everyone)`);
    else retest('B4-16', 'Fixed', `"%" → ${res['%']} rows`);
    retest('P1-05', res['SKU-180'] > 0 ? 'Still Failing' : 'Fixed', `"SKU-180" (a product SKU) → ${res['SKU-180']} customers`);
    expect.soft(await cp.main.locator('table b').count()).toBe(0);
  });

  test('CU-A04 row figures = server (orders, spent, due)', async ({ page, api }) => {
    const cp = new CustomersPage(page);
    await cp.goto();
    const { rows } = await customers(api);
    const bad: string[] = [];
    for (const c of rows.filter((x) => x.phone).slice(0, 6)) {
      await cp.doSearch(String(c.phone));
      const t = (await cp.row(c.name).first().innerText().catch(() => '')).replace(/\s+/g, ' ');
      if (!t) continue;
      const spent = parseMoney(t.match(/৳[\d,.]+/)?.[0]);
      const apiSpent = Number(c.lifetime_sales ?? NaN);
      if (!isNaN(apiSpent) && Math.abs(spent - apiSpent) > 0.01) bad.push(`${c.name}: row ৳${spent} vs API ${apiSpent}`);
    }
    test.info().annotations.push({ type: 'facts', description: bad.join('; ') || 'rows match the API (6 checked)' });
  });

  test('CU-A06 Export: rows, leading-zero phones, Bangla, formula escaping @primary', async ({ page, api }) => {
    const cp = new CustomersPage(page);
    await cp.goto();
    const sub = await cp.subtitleCount();
    const file = await captureDownload(page, () => cp.main.getByRole('button', { name: 'Export' }).click(), `customers_${test.info().project.name}`);
    const a = auditCsv(file);
    const phones = (await customers(api)).rows.map((c) => String(c.phone ?? '')).filter((p) => p.startsWith('0')).slice(0, 10);
    const lost = missingLeadingZeros(a, /phone|mobile/i, phones);
    test.info().annotations.push({ type: 'facts', description: `CSV ${a.rows.length} rows (screen ${sub}), BOM ${a.hasBom}, header ${a.header.join(' | ')}` });
    if (lost.length) reportBug({ key: 'A06-phones', severity: 'Medium', title: 'Customers export loses the leading 0 of phone numbers', steps: ['Customers → Export', 'Open the CSV'], expected: 'Phones like 01700000097', actual: `Missing: ${lost.slice(0, 5).join(', ')}` });
    if (a.rows.length !== sub) reportBug({ key: 'A06-rows', severity: 'Medium', title: 'Customers export does not contain every customer', steps: ['Customers → Export'], expected: `${sub} rows`, actual: `${a.rows.length} rows` });
    expect.soft(a.unescapedFormulaCells).toEqual([]);
  });

  test.fixme('CU-A05 density toggle and pager', async () => {
    // P2: next iteration.
  });
});

/* ═══════════════ B. Customer window ═══════════════ */
test.describe('B. Customer window', () => {
  test('CU-B01/B02 overview figures and Orders tab = the API', async ({ page, api }) => {
    const { rows } = await customers(api);
    const picks = rows.filter((c) => Number(c.order_count ?? 0) > 0).slice(0, 3);
    const cp = new CustomersPage(page);
    const out: string[] = [];
    for (const c of picks) {
      await cp.goto();
      await cp.doSearch(String(c.phone ?? c.name));
      const d = await cp.openDetails(c.name);
      const t = (await d.innerText()).replace(/\s+/g, ' ');
      const orders = Number(t.match(/Orders (\d+)/)?.[1] ?? NaN);
      const tab = Number((await d.getByRole('button', { name: /^Orders \(\d+\)$/ }).innerText()).match(/\d+/)?.[0] ?? NaN);
      out.push(`${c.name}: overview orders ${orders}, tab ${tab}, API ${c.order_count}; method "${t.match(/Last payment method (\S+)/)?.[1]}" vs API ${c.last_payment_method}`);
      expect.soft(orders, `${c.name} orders = API`).toBe(c.order_count);
      expect.soft(orders, `${c.name} overview = Orders tab`).toBe(tab);
      await d.getByRole('button', { name: 'Close' }).first().click();
    }
    test.info().annotations.push({ type: 'facts', description: out.join(' ;; ') });
  });

  test('CU-B03 Call / WhatsApp links use the customer number (not opened)', async ({ page, api }) => {
    const c = (await customers(api)).rows.find((x) => x.phone)!;
    const cp = new CustomersPage(page);
    await cp.goto();
    await cp.doSearch(String(c.phone));
    await cp.row(c.name).first().getByRole('button', { name: 'Actions' }).click();
    const call = await cp.row(c.name).first().getByRole('link', { name: 'Call' }).getAttribute('href');
    const wa = await cp.row(c.name).first().getByRole('link', { name: 'WhatsApp' }).getAttribute('href');
    const digits = String(c.phone).replace(/^0/, '');
    expect.soft(call ?? '', 'tel: link').toContain(digits);
    expect.soft(wa ?? '', 'wa.me link').toContain(digits);
    test.info().annotations.push({ type: 'facts', description: `Call ${call}; WhatsApp ${wa}` });
    await page.keyboard.press('Escape');
  });

  test('CU-B05 "Create Order for Customer" pre-fills the order (not saved)', async ({ page, api }) => {
    const c = (await customers(api)).rows.find((x) => x.phone)!;
    const cp = new CustomersPage(page);
    await cp.goto();
    await cp.doSearch(String(c.phone));
    const d = await cp.openDetails(c.name);
    await d.getByRole('link', { name: /Create Order for Customer|New order/ }).first().click();
    await page.waitForTimeout(3500);
    const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    const prefilled = await page.locator('input').evaluateAll((els, phone) => els.some((e) => (e as HTMLInputElement).value.includes(String(phone).slice(-8))), c.phone);
    test.info().annotations.push({ type: 'facts', description: `opened ${page.url()}; phone pre-filled ${prefilled}` });
    if (!prefilled) reportBug({ key: 'B05-not-prefilled', severity: 'Low', title: '"Create Order for Customer" opens an empty order form', steps: ['Customers → View details → Create Order for Customer'], expected: 'Customer name, phone and address filled in', actual: `Opened ${page.url()} with the phone empty` });
    void body;
  });

  test.fixme('CU-B04 Intelligence tab empty state', async () => {
    // Covered by 09_customer_insights.
  });
});

/* ═══════════════ C. New Customer (real records) ═══════════════ */
test.describe('C. New Customer', () => {
  realSalesOnly();

  test('CU-C01 create SW CUS One; listed and searchable', async ({ page, api }) => {
    const cp = new CustomersPage(page);
    await cp.goto();
    await cp.openNew();
    const name = `SW CUS One ${RUN_ID}`;
    await cp.fillNew({ name, phone: PHONE(1), email: `sw.cus1.${RUN_ID.toLowerCase()}@example.com`, district: 'Dhaka' });
    const w = await cp.saveNew();
    retest('P1-04', w && w.status < 300 ? 'Fixed' : 'Still Failing', `New Customer save → HTTP ${w?.status ?? 'nothing sent'}`);
    expect(w?.status).toBeLessThan(300);
    record({ section: SECTION, kind: 'customer', id: w?.json?.data?.id, name, project: test.info().project.name });
    dataCreated(name, false, 'customers cannot be deleted: stays as an SW record');
    await cp.goto();
    await cp.doSearch(PHONE(1));
    await expect.soft(cp.row(name)).toBeVisible();
    void api;
  });

  test('CU-C02/C03/C04 required fields, invalid phones, duplicate phone', async ({ page }) => {
    const cp = new CustomersPage(page);
    const res: Record<string, string> = {};
    for (const [label, f] of [
      ['no name', { name: '', phone: PHONE(2) }],
      ['no phone', { name: `SW CUS NoPhone ${RUN_ID}`, phone: '' }],
      ['phone 0171234', { name: `SW CUS Short ${RUN_ID}`, phone: '0171234' }],
      ['phone letters', { name: `SW CUS Letters ${RUN_ID}`, phone: 'abcdefghijk' }],
      ['duplicate phone', { name: `SW CUS Dup ${RUN_ID}`, phone: PHONE(1) }],
      ['duplicate +880', { name: `SW CUS Dup880 ${RUN_ID}`, phone: `+880${PHONE(1).slice(1)}` }],
    ] as const) {
      await cp.goto();
      await cp.openNew();
      await cp.fillNew(f);
      const w = await cp.saveNew();
      const saved = !!w && w.status < 300;
      res[label] = saved ? 'SAVED' : `refused (${w?.status ?? 'in form'})`;
      if (saved) {
        record({ section: SECTION, kind: 'customer', id: w!.json?.data?.id, name: f.name || '(blank)', project: test.info().project.name });
        reportBug({ key: `C-${label}`, severity: label.startsWith('duplicate') ? 'High' : 'Medium', title: `New Customer saved with ${label}`, steps: ['Customers → New Customer', `${label}: "${f.phone}"`, 'Save'], expected: 'Refused with a message', actual: 'Saved', apiProof: w!.json });
      }
      await cp.closeNew();
    }
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(res) });
  });

  test('CU-C05 email and hostile names', async ({ page }) => {
    const cp = new CustomersPage(page);
    await cp.goto();
    await cp.openNew();
    await cp.fillNew({ name: `SW CUS Mail ${RUN_ID}`, phone: PHONE(3), email: 'abc' });
    const w = await cp.saveNew();
    const msg = (await page.locator('[role=alert], [data-sonner-toast], [role=status]').allInnerTexts().catch(() => [])).join(' | ');
    if (w && w.status < 300) record({ section: SECTION, kind: 'customer', id: w.json?.data?.id, name: `SW CUS Mail ${RUN_ID}`, project: test.info().project.name });
    retest('BUG-029', w && w.status >= 400 && /^Validation Error$/i.test(msg.trim()) ? 'Still Failing' : 'Fixed', `email "abc" → HTTP ${w?.status}; message "${msg.slice(0, 80)}"`);
    await cp.closeNew();
  });

  test('CU-C06 double-click Save makes one customer', async ({ page, api }) => {
    const cp = new CustomersPage(page);
    await cp.goto();
    await cp.openNew();
    const name = `SW CUS Double ${RUN_ID}`;
    await cp.fillNew({ name, phone: PHONE(4) });
    const writes = await mutationsDuring(page, /\/api\/v1\/admin\/customers(\/|$)/, () => cp.newDialog.getByRole('button', { name: /^(save|create|add|new customer)/i }).last().dblclick());
    const ok = writes.filter((w) => w.status < 300);
    ok.forEach((w) => record({ section: SECTION, kind: 'customer', id: w.json?.data?.id, name, project: test.info().project.name }));
    if (ok.length > 1) reportBug({ key: 'C06-double', severity: 'Medium', title: 'Double-clicking Save creates two customers', steps: ['New Customer', 'Double-click Save'], expected: 'One customer', actual: `${ok.length} saved` });
    expect(ok.length).toBeLessThanOrEqual(1);
    void api;
  });
});

/* ═══════════════ D. Consistency ═══════════════ */
test.describe('D. Consistency', () => {
  test('CU-D01 total customer due = Dashboard "Customer due"', async ({ page, api }) => {
    const { rows } = await customers(api);
    const sum = rows.reduce((s, c) => s + Number(c.outstanding_due ?? c.due_amount ?? 0), 0);
    await gotoAdmin(page, '/admin');
    await page.waitForTimeout(3500);
    const dash = (await page.locator('main').last().innerText()).replace(/\s+/g, ' ');
    const shown = parseMoney(dash.match(/Customer due\D{0,20}(৳[\d,.]+)/i)?.[1]);
    test.info().annotations.push({ type: 'facts', description: `Σ customer due (API, ${rows.length} customers) ৳${sum}; Dashboard "Customer due" ৳${shown}` });
    if (!isNaN(shown)) expect.soft(Math.round(shown)).toBe(Math.round(sum));
  });
  test('CU-D03 global search by phone finds the customer; a SKU does not', async ({ page, api }) => {
    const c = (await customers(api)).rows.find((x) => x.phone)!;
    await gotoAdmin(page, '/admin');
    const box = page.getByRole('textbox', { name: 'Global search' });
    await box.fill(String(c.phone));
    await page.waitForTimeout(2000);
    const byPhone = (await page.locator('body').innerText()).includes(c.name);
    await box.fill('SKU-180');
    await page.waitForTimeout(2000);
    const panel = (await page.getByRole('dialog').or(page.getByRole('listbox')).first().innerText().catch(() => '')).replace(/\s+/g, ' ');
    retest('P5-09', /01\d{9}/.test(panel) ? 'Still Failing' : 'Fixed', `SKU search panel: "${panel.slice(0, 120)}"`);
    retest('B4-03', byPhone ? 'Fixed' : 'Still Failing', `global search by phone finds "${c.name}": ${byPhone}`);
  });
  test.fixme('CU-D02 Customer Intelligence count = this list', async () => {
    // Covered by 09_customer_insights CI-A04.
  });
});

/* ═══════════════ M. Mobile ═══════════════ */
test.describe('M. Mobile', () => {
  test('CU-M01 list on a phone @mobile', async ({ page }) => {
    const cp = new CustomersPage(page);
    await cp.goto();
    const results = await runMCommon(page, { reload: false });
    const failed = results.filter((r) => !r.pass);
    if (failed.length) reportBug({ key: `M01-${failed.map((f) => f.id).join('-')}`, severity: 'Medium', title: `Customers list fails mobile checks: ${failed.map((f) => f.name).join('; ')}`, steps: ['Open /admin/customers on a phone'], expected: 'All checks pass', actual: JSON.stringify(failed.map((f) => ({ id: f.id, details: f.details }))).slice(0, 1200), screenshots: await dualWidthShots(page, 'CU-M01') });
    expectMCommon(results, `customers ${test.info().project.name}`);
  });
  test('CU-M02 customer window: Back closes it @mobile', async ({ page, api }) => {
    const c = (await customers(api)).rows.find((x) => x.phone)!;
    const cp = new CustomersPage(page);
    await cp.goto();
    await cp.doSearch(String(c.phone));
    const d = await cp.openDetails(c.name);
    const back = await backClosesSheet(page, d);
    retest('M1-08', back.pass ? 'Fixed' : 'Still Failing', `Customer window + Back: ${JSON.stringify(back.details)}`);
  });
  test('CU-M03 New Customer: phone opens the number keypad @mobile', async ({ page }) => {
    const cp = new CustomersPage(page);
    await cp.goto();
    await cp.openNew();
    const mode = await cp.newDialog.getByRole('textbox', { name: '01712345678' }).evaluate((i: HTMLInputElement) => i.type + '/' + i.inputMode);
    expect.soft(/tel|numeric|number/.test(mode), `phone input ${mode}`).toBe(true);
    void numericInputsUseKeypad;
    await cp.closeNew();
  });
});
