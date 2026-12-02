/**
 * 17 · Reports reconciliation — section wise plan/17_reports_reconciliation.md (RP2-H01 … RP2-H08).
 * Read-only: report numbers against the Orders, Returns and Customers data.
 */
import { test, expect } from '../fixtures/base.ts';
import { ReportPage } from '../pages/ReportsPage.ts';
import { OrdersPage, ReturnsPage, CustomersPage } from '../pages/SalesPages.ts';
import { gotoAdmin } from '../pages/common.ts';
import { parseMoney, type ApiAudit } from '../helpers/api-audit.ts';
import { reportBug, retest } from '../helpers/report.ts';
import { markSectionRan, entries } from '../helpers/registry.ts';

const SECTION = '17_reports_reconciliation';
test.beforeAll(({}, info) => markSectionRan(SECTION, info.project.name));
const dhaka = (offset = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date(Date.now() - offset * 86_400_000));
const FROM = dhaka(29), TO = dhaka(0);

async function allOrders(api: ApiAudit): Promise<any[]> {
  const out: any[] = [];
  for (let p = 1; p <= 10; p++) {
    const rows = ((await api.get<any>(`/admin/orders?page=${p}&per_page=100`)).json?.data ?? []) as any[];
    out.push(...rows);
    if (rows.length < 100) break;
  }
  return out;
}
const inRange = (d?: string) => !!d && d.slice(0, 10) >= FROM && d.slice(0, 10) <= TO;

test('RP2-H01/H02 Orders KPI = Orders report = orders data (last 30 days) @primary', async ({ page, api }) => {
  const rp = new ReportPage(page);
  await rp.goto('sales', `?from=${FROM}&to=${TO}`);
  const salesOrders = (await rp.kpis())['Orders'];
  await rp.goto('orders', `?from=${FROM}&to=${TO}`);
  const k = await rp.kpis();
  const reportOrders = Object.entries(k).find(([h]) => /^orders$|total orders/i.test(h))?.[1];
  const live = (await allOrders(api)).filter((o) => !/cancel/i.test(o.status));
  const byOrderDate = live.filter((o) => inRange(o.order_date)).length;
  const byCreated = live.filter((o) => inRange(o.created_at)).length;
  const facts = { range: `${FROM}..${TO}`, salesSummaryOrders: salesOrders, orderReport: reportOrders, ordersByOrderDate: byOrderDate, ordersByCreated: byCreated };
  test.info().annotations.push({ type: 'facts', description: JSON.stringify(facts) });
  const mismatch = salesOrders !== reportOrders || (salesOrders !== byOrderDate && salesOrders !== byCreated);
  retest('TJB-15', mismatch ? 'Still Failing' : 'Fixed', JSON.stringify(facts));
  expect.soft(salesOrders, 'Sales Summary = Orders report').toBe(reportOrders);
});

test('RP2-H03 Returns report refund = Σ Returns Ledger refunds; rate ≤ 100%', async ({ page, api }) => {
  const rp = new ReportPage(page);
  await rp.goto('returns', `?from=${FROM}&to=${TO}`);
  const k = await rp.kpis();
  const text = await rp.text();
  const refundKpi = Object.entries(k).find(([h]) => /refund/i.test(h))?.[1];
  const rate = Number(text.match(/Return rate\D{0,20}([\d.]+)%/i)?.[1] ?? NaN);
  const rows = ((await api.get<any>('/admin/return-requests?page=1&per_page=100')).json?.data ?? []) as any[];
  // created_at is UTC; refund_total is the money paid back (exchanges carry 0 here).
  const sum = rows.filter((r) => inRange(new Date(new Date(r.created_at).getTime() + 6 * 3600_000).toISOString())).reduce((s, r) => s + Number(r.refund_total ?? 0), 0);
  const facts = { refundKpi, ledgerSum: Math.round(sum * 100) / 100, returnRate: rate };
  test.info().annotations.push({ type: 'facts', description: JSON.stringify(facts) });
  const bad = (refundKpi !== undefined && Math.abs(refundKpi - sum) > 1) || rate > 100;
  retest('BUG-036', bad ? 'Still Failing' : 'Fixed', JSON.stringify(facts));
  void ReturnsPage;
});

test('RP2-H04 channels add up to net sales', async ({ page }) => {
  const rp = new ReportPage(page);
  await rp.goto('sales', `?from=${FROM}&to=${TO}`);
  const net = (await rp.kpis())['Net Sales'];
  const chans = (await rp.main.getByRole('button', { name: /^\d{2} .+ ৳[\d,]+/ }).allInnerTexts()).map((t) => parseMoney(t.match(/৳[\d,.]+/)?.[0]));
  const sum = chans.reduce((s, n) => s + (n || 0), 0);
  test.info().annotations.push({ type: 'facts', description: `net ${net}; channels ${chans.join(' + ')} = ${sum}` });
  if (chans.length) expect.soft(Math.round(sum)).toBe(Math.round(net));
});

test('RP2-H05 Customers report dues = Customers page "Has due" total', async ({ page, api }) => {
  const rp = new ReportPage(page);
  await rp.goto('customers');
  const text = await rp.text();
  const reportDue = parseMoney(text.match(/(?:Customer )?dues?\D{0,25}(৳[\d,.]+)/i)?.[1]);
  const j = (await api.get<any>('/admin/customers?page=1&per_page=100')).json;
  const rows = (Array.isArray(j?.data) ? j.data : j?.data?.data ?? []) as any[];
  const sum = rows.reduce((s, c) => s + Number(c.outstanding_due ?? c.due_amount ?? 0), 0);
  test.info().annotations.push({ type: 'facts', description: `Customers report due ৳${reportDue}; Σ customer due ৳${sum}` });
  if (!isNaN(reportDue)) expect.soft(Math.round(reportDue)).toBe(Math.round(sum));
  void CustomersPage;
});

test('RP2-H06 hub "Orders today" = Orders "Today" tab', async ({ page }) => {
  await gotoAdmin(page, '/admin/reports', 'Reports');
  const hub = (await page.locator('main').last().innerText()).replace(/\s+/g, ' ');
  const hubToday = Number(hub.match(/Orders today\s*(\d+)/i)?.[1] ?? NaN);
  const op = new OrdersPage(page);
  await op.goto();
  const tab = (await op.tabCounts())['Today'];
  test.info().annotations.push({ type: 'facts', description: `hub "Orders today" ${hubToday}; Orders Today tab ${tab}` });
  expect.soft(hubToday).toBe(tab);
});

test('RP2-H07 Dashboard "sales channels active today" with no sales', async ({ page }) => {
  await gotoAdmin(page, '/admin');
  await page.waitForTimeout(3500);
  const t = (await page.locator('main').last().innerText()).replace(/\s+/g, ' ');
  const channels = Number(t.match(/(\d+) sales channels? active/i)?.[1] ?? NaN);
  const salesToday = parseMoney(t.match(/Sales today\D{0,10}(৳[\d,.]+)/i)?.[1]);
  if (!isNaN(channels)) retest('TJB-16', channels > 0 && salesToday === 0 ? 'Still Failing' : 'Fixed', `"${channels} sales channels active" with sales today ৳${salesToday}`);
});

test('RP2-H08 today\'s Sales Summary includes this run\'s SW sales', async ({ page, api }) => {
  const sw = entries().filter((e) => e.meta?.order === true && e.meta?.channel !== 'manual');
  test.skip(!sw.length, 'No SW sales in this run (run sections 14 / 15 / 16 with real-sale tests first, same RUN_ID)');
  const rp = new ReportPage(page);
  await rp.goto('sales', `?from=${dhaka(0)}&to=${dhaka(0)}`);
  const net = (await rp.kpis())['Net Sales'];
  const today = (await allOrders(api)).filter((o) => String(o.created_at).slice(0, 10) === new Date().toISOString().slice(0, 10) && !/cancel/i.test(o.status));
  const swTotal = today.filter((o) => sw.some((e) => e.name === o.order_number)).reduce((s, o) => s + Number(o.grand_total), 0);
  test.info().annotations.push({ type: 'facts', description: `today's net sales ${net}; this run's SW sales ৳${swTotal} (${sw.length} orders)` });
  expect.soft(net).toBeGreaterThanOrEqual(swTotal - 0.01);
});

void reportBug;
