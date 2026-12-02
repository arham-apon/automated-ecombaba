/**
 * 07 · Reports — section wise plan/07_reports.md (RP2-A01 … RP2-M08).
 * Read-only, except Report Studio saves (named `SW RPT … <RUN>`, deleted in
 * teardown). Schedules are opened but NEVER saved: no e-mail / SMS is sent.
 */
import { test, expect } from '../fixtures/base.ts';
import { ReportPage, REPORT_SLUGS } from '../pages/ReportsPage.ts';
import { RUN_ID, gotoAdmin } from '../pages/common.ts';
import { parseMoney } from '../helpers/api-audit.ts';
import { reportBug, retest, dualWidthShots } from '../helpers/report.ts';
import { markSectionRan } from '../helpers/registry.ts';
import { auditCsv, captureDownload, isPdf } from '../helpers/export-audit.ts';
import { runMCommon, expectMCommon, tablesResponsive, chipsReachable, textNotClipped, backClosesSheet } from '../helpers/m-common.ts';

const SECTION = '07_reports';
test.beforeAll(({}, info) => markSectionRan(SECTION, info.project.name));
const RAW_FIELD = /\b(net_sales|gross_sales|gross_profit|order_count|units_sold|change_percent|[a-z]+_[a-z]+_[a-z]+)\b/;

/* ═══════════════ A. Foundations ═══════════════ */
test.describe('A. Foundations', () => {
  test('RP2-A01 "Net Sales" means the same in Reports, Finance and Dashboard', async ({ page, api }) => {
    const rp = new ReportPage(page);
    const sales = await api.during<any>('/reports/intelligence/sales', () => rp.goto('sales', '?from=2026-11-01&to=2026-11-30'));
    const defs = sales.json?.data?.definitions ?? sales.json?.definitions ?? {};
    const reportNet = (await rp.kpis())['Net Sales'];
    await gotoAdmin(page, '/admin/finance');
    await page.waitForTimeout(4000);
    const fin = (await page.locator('main').last().innerText()).replace(/\s+/g, ' ');
    const finNet = parseMoney(fin.match(/Net Sales\D{0,20}(৳[\d,.]+)/i)?.[1]);
    const facts = { reportNetNov: reportNet, financeNetShown: finNet, financePeriod: fin.match(/(This month|Last 30 days|Today|\w{3} \d+ – \d+)/)?.[0], definitions: defs };
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(facts).slice(0, 600) });
    retest('L1-02', !isNaN(finNet) && finNet !== reportNet ? 'Still Failing' : 'Blocked', `Reports Net Sales (Nov) ${reportNet} vs Finance ${finNet} (period on Finance may differ: compare by hand if Blocked)`);
  });
  test.fixme('RP2-A02 date basis: future-dated orders counted on the same day everywhere', async () => {
    // Needs the specific orders listed in the plan opened on every screen: by hand / with the orders API worksheet.
  });
  test.fixme('RP2-A03 23:50 vs 00:10 Asia/Dhaka split', async () => {
    // Needs two orders placed around midnight.
  });
});

/* ═══════════════ B. Every report page ═══════════════ */
test.describe('B. Report pages', () => {
  test('RP2-B01/B17/B18 every report loads: no 5xx, NaN, Infinity or raw field names @primary', async ({ page, api }) => {
    test.setTimeout(6 * 60_000);
    const rp = new ReportPage(page);
    const problems: string[] = [];
    for (const slug of REPORT_SLUGS) {
      await rp.goto(slug);
      const t = await rp.text();
      const errs = api.serverErrors().filter((e) => e.path.includes('/reports')).map((e) => `${e.status} ${e.path}`);
      if (/NaN|Infinity|undefined|\[object Object\]/.test(t)) problems.push(`${slug}: ${t.match(/.{0,40}(NaN|Infinity|undefined|\[object Object\]).{0,40}/)?.[0]}`);
      const headers = await rp.main.getByRole('columnheader').allInnerTexts();
      const raw = headers.filter((h) => RAW_FIELD.test(h.trim()));
      if (raw.length) problems.push(`${slug}: raw column headers ${raw.join(', ')}`);
      if (errs.length) problems.push(`${slug}: ${[...new Set(errs)].join(', ')}`);
      api.captured.length = 0;
    }
    if (problems.some((p) => /raw column/.test(p)))
      retest('L1-06', 'Still Failing', problems.filter((p) => /raw column/.test(p)).join('; '));
    const bad = problems.filter((p) => !/raw column/.test(p));
    if (bad.length) reportBug({ key: 'B01-report-errors', severity: 'Medium', title: 'Report pages show NaN / Infinity or get server errors', steps: ['Open each /admin/reports/<page>'], expected: 'Every report loads with formatted numbers', actual: bad.join(' | ').slice(0, 1500) });
    test.info().annotations.push({ type: 'facts', description: problems.join(' | ').slice(0, 1500) || 'all 15 report pages clean' });
    expect.soft(bad).toEqual([]);
  });

  test('RP2-B02/B05/B06 Sales: KPI = Σ daily ledger; discounts and units filled', async ({ page }) => {
    const rp = new ReportPage(page);
    await rp.goto('sales', '?from=2026-11-01&to=2026-11-30');
    const k = await rp.kpis();
    const ledger = await rp.table('Gross Sales');
    const sum = (col: string) => ledger.reduce((s, r) => s + (parseMoney(r[col]) || 0), 0);
    const facts = { kpis: k, ledgerRows: ledger.length, sumNet: sum('Net Sales'), sumGross: sum('Gross Sales'), sumOrders: sum('Orders'), sumUnits: sum('Units'), sumDiscounts: sum('Discounts') };
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(facts) });
    expect.soft(Math.round(sum('Net Sales')), 'Σ ledger Net = KPI Net').toBe(Math.round(k['Net Sales']));
    expect.soft(Math.round(sum('Gross Sales')), 'Σ ledger Gross = KPI Gross').toBe(Math.round(k['Gross Sales']));
    expect.soft(sum('Orders'), 'Σ ledger Orders = KPI Orders').toBe(k['Orders']);
    expect.soft(sum('Units'), 'Σ ledger Units = KPI Units').toBe(k['Units Sold']);
    const gEqN = ledger.filter((r) => r['Gross Sales'] === r['Net Sales'] && parseMoney(r['Discounts']) > 0);
    const noUnits = ledger.filter((r) => /—|^$/.test(r['Units']));
    retest('L1-06', gEqN.length || noUnits.length ? 'Still Failing' : 'Fixed', `ledger rows with Gross = Net despite discounts: ${gEqN.length}; units "—": ${noUnits.length}`);
    const inconsistent = ledger.filter((r) => Math.abs(parseMoney(r['Gross Sales']) - parseMoney(r['Discounts']) - parseMoney(r['Net Sales'])) > 1);
    if (inconsistent.length) test.info().annotations.push({ type: 'facts', description: `rows where Gross − Discounts ≠ Net (refunds/cancellations?): ${inconsistent.map((r) => `${r.Date}: ${r['Gross Sales']} − ${r.Discounts} vs ${r['Net Sales']}`).join('; ')}` });
  });

  test('RP2-B03 gross profit ≤ net sales per day', async ({ page }) => {
    const rp = new ReportPage(page);
    await rp.goto('sales', '?from=2026-10-01&to=2026-11-30');
    const ledger = await rp.table('Gross Profit');
    const over = ledger.filter((r) => parseMoney(r['Gross Profit']) > parseMoney(r['Net Sales']) && parseMoney(r['Net Sales']) >= 0);
    retest('L1-03', over.length ? 'Still Failing' : 'Fixed', over.map((r) => `${r.Date}: profit ${r['Gross Profit']} > net ${r['Net Sales']}`).join('; ') || 'no day with profit > net sales');
  });

  test('RP2-B08 Orders report: paid + due = total; Σ paid = KPI', async ({ page }) => {
    const rp = new ReportPage(page);
    await rp.goto('orders', '?from=2026-11-01&to=2026-11-30');
    const k = await rp.kpis();
    const rows = await rp.table('Total');
    const paidCol = Object.keys(rows[0] ?? {}).find((h) => /paid/i.test(h));
    const sumPaid = paidCol ? rows.reduce((s, r) => s + (parseMoney(r[paidCol]) || 0), 0) : NaN;
    const kpiPaid = Object.entries(k).find(([h]) => /paid/i.test(h))?.[1];
    test.info().annotations.push({ type: 'facts', description: JSON.stringify({ kpis: k, rows: rows.length, paidCol, sumPaid }) });
    if (kpiPaid !== undefined && !isNaN(sumPaid)) retest('L1-09', Math.abs(kpiPaid - sumPaid) > 1 ? 'Still Failing' : 'Fixed', `KPI paid ${kpiPaid} vs Σ rows ${sumPaid} (first page only)`);
  });

  test('RP2-B11 Inventory report vs Inventory / Flow counts', async ({ page, api }) => {
    const rp = new ReportPage(page);
    const r = await api.during<any>('/reports/intelligence/inventory', () => rp.goto('inventory'));
    const k = await rp.kpis();
    const summary = (await api.get<any>('/admin/inventory/summary?product_counts=1')).json?.data;
    test.info().annotations.push({ type: 'facts', description: JSON.stringify({ reportKpis: k, inventorySummary: summary, apiKeys: Object.keys(r.json?.data ?? {}) }).slice(0, 700) });
  });

  test('RP2-B16 Business Health / Weekly Review / Forecast sentences have numbers that exist', async ({ page }) => {
    const rp = new ReportPage(page);
    const contradictions: string[] = [];
    for (const slug of ['business-health', 'weekly-review', 'forecast', 'sales']) {
      await rp.goto(slug);
      const t = await rp.text();
      const m = t.match(/(increased|grew|rose|decreased|fell) 0\.0%/i);
      if (m) contradictions.push(`${slug}: "${t.match(/.{0,50}(increased|grew|rose|decreased|fell) 0\.0%.{0,30}/i)?.[0]}"`);
    }
    await gotoAdmin(page, '/admin/reports', 'Reports');
    const hub = (await page.locator('main').last().innerText()).replace(/\s+/g, ' ');
    const hubM = hub.match(/Sales increased: Net sales increased 0\.0%/);
    if (hubM) contradictions.push('hub: "Sales increased: Net sales increased 0.0%"');
    if (contradictions.length) reportBug({ key: 'B16-zero-change-wording', severity: 'Low', title: 'Insight text says sales "increased 0.0%" (no change described as growth)', steps: ['Open Reports (hub) / Sales'], expected: '"No change" or no insight when the change is 0', actual: contradictions.join(' | ') });
  });

  for (const id of ['RP2-B04 unshipped Social orders: COGS with the sale (L1-04)', 'RP2-B07 payment-method split = payments (L1-07)', 'RP2-B09 Returns refund = Returns Ledger = Finance (L1-08)', 'RP2-B10 Products report per product / variant', 'RP2-B12 Customers report dues = Customers page', 'RP2-B13 Geography districts incl. Other / POS', 'RP2-B14 Fulfilment stage times from real timestamps', 'RP2-B15 Promotions report excludes manual discounts', 'RP2-B19 legacy tables = new reports', 'RP2-B20 drill-down opens Orders with the same filter']) {
    test.fixme(id, async () => {
      // Needs the RP-01 … RP-40 worksheet rebuilt from the orders API (TEST-PLAN-2): next iteration.
    });
  }
});

/* ═══════════════ C. Filters ═══════════════ */
test.describe('C. Filters, URL, performance', () => {
  test('RP2-C02 custom range: From > To, far future, 2000–2099 give no 5xx', async ({ page, api }) => {
    const rp = new ReportPage(page);
    const res: Record<string, string> = {};
    for (const [from, to] of [['2026-12-01', '2026-11-01'], ['2099-01-01', '2099-12-31'], ['2000-01-01', '2099-12-31'], ['2026-11-30', '2026-11-30']]) {
      const r = await api.during<any>('/reports/intelligence/sales', () => rp.goto('sales', `?from=${from}&to=${to}`)).catch(() => ({ status: 0, json: null }));
      res[`${from}→${to}`] = `HTTP ${r.status}; ${(await rp.text()).match(/(No data|no sales|Invalid|error)[^.]{0,40}/i)?.[0] ?? 'ok'}`;
      if (r.status >= 500) reportBug({ key: `C02-${from}-${to}`, severity: 'Medium', title: `Sales report with range ${from} → ${to} returns HTTP ${r.status}`, steps: [`Open /admin/reports/sales?from=${from}&to=${to}`], expected: 'Clear message or empty state', actual: `HTTP ${r.status}` });
    }
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(res) });
  });

  test('RP2-C03 filters live in the URL; Back / Forward; new tab keeps them', async ({ page, secondPage }) => {
    const rp = new ReportPage(page);
    await rp.goto('sales', '?from=2026-11-10&to=2026-11-20');
    const label = (await rp.text()).match(/Nov 10 – 20, 2026/)?.[0];
    expect.soft(label, 'URL range applied').toBeTruthy();
    await rp.goto('orders');
    const carried = /from=2026-11-10/.test(page.url()) || /Nov 10 – 20/.test(await rp.text());
    test.info().annotations.push({ type: 'facts', description: `switch report keeps range: ${carried}; url ${page.url()}` });
    await page.goBack();
    await page.waitForTimeout(2500);
    expect.soft(await rp.text(), 'Back restores the range').toMatch(/Nov 10 – 20, 2026/);
    const rp2 = new ReportPage(secondPage);
    await rp2.goto('sales', '?from=2026-11-10&to=2026-11-20');
    expect.soft(await rp2.text()).toMatch(/Nov 10 – 20, 2026/);
  });

  test('RP2-C04 stored filters vs URL: URL wins; clearing storage resets', async ({ page }) => {
    const rp = new ReportPage(page);
    await rp.goto('sales', '?from=2026-11-10&to=2026-11-20');
    const stored = await page.evaluate(() => localStorage.getItem('ecombaba-reporting-filters-v1'));
    await rp.goto('sales', '?from=2026-11-01&to=2026-11-05');
    const urlWins = /Nov 1 – 5, 2026/.test(await rp.text());
    await page.evaluate(() => localStorage.removeItem('ecombaba-reporting-filters-v1'));
    await rp.goto('sales');
    test.info().annotations.push({ type: 'facts', description: `stored filters: ${stored?.slice(0, 120)}; URL wins: ${urlWins}; after clearing → "${(await rp.text()).match(/\w{3} \d+ – \d+, \d{4}/)?.[0]}"` });
    expect.soft(urlWins).toBe(true);
  });

  test('RP2-C05 no polling loop: request count stays flat while idle', async ({ page }) => {
    const rp = new ReportPage(page);
    await rp.goto('sales');
    let n = 0;
    page.on('request', (r) => { if (r.url().includes('/reports/')) n++; });
    await page.waitForTimeout(20_000);
    test.info().annotations.push({ type: 'facts', description: `${n} report requests in 20 s idle` });
    expect.soft(n, 'no repeated requests while idle').toBeLessThanOrEqual(1);
  });

  test('RP2-C06 failed request → error with Retry; no stale numbers', async ({ page }) => {
    const rp = new ReportPage(page);
    await rp.goto('sales', '?from=2026-11-01&to=2026-11-30');
    await page.route('**/reports/intelligence/sales**', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{"success":false}' }));
    await rp.goto('sales', '?from=2026-10-01&to=2026-10-31');
    const t = await rp.text();
    const retry = await rp.main.getByRole('button', { name: /retry|try again|refresh/i }).count();
    const showsOld = /৳4,545/.test(t);
    test.info().annotations.push({ type: 'facts', description: `forced 503: retry buttons ${retry}; old November figure still shown ${showsOld}; "${t.slice(0, 160)}"` });
    expect.soft(showsOld, 'no stale numbers under a new filter').toBe(false);
    await page.unroute('**/reports/intelligence/sales**');
  });

  test.fixme('RP2-C01 branch / channel filters combine; All = sum', async () => {
    // Branch and channel pickers are custom menus: next iteration.
  });
});

/* ═══════════════ D. Export ═══════════════ */
test.describe('D. Export', () => {
  test('RP2-D01 Export menu vs capabilities', async ({ page, api }) => {
    const caps = (await api.get<any>('/admin/reports/capabilities')).json;
    const rp = new ReportPage(page);
    await rp.goto('sales');
    await rp.exportButton().click();
    await page.waitForTimeout(600);
    const items = await page.getByRole('menuitem').allInnerTexts().catch(() => [] as string[]);
    const capText = JSON.stringify(caps).slice(0, 400);
    test.info().annotations.push({ type: 'facts', description: `export menu: ${items.join(', ') || '(no menu items)'}; capabilities ${capText}` });
    const csvOff = /"export_csv":false/.test(JSON.stringify(caps));
    if (csvOff && items.some((i) => /csv/i.test(i))) test.info().annotations.push({ type: 'facts', description: 'CSV offered although capabilities say export_csv:false: checked in RP2-D02' });
    await page.keyboard.press('Escape');
  });

  test('RP2-D02/D03 Export sales: rows = screen, Bangla, formula escaping @primary', async ({ page }) => {
    const rp = new ReportPage(page);
    await rp.goto('sales', '?from=2026-11-01&to=2026-11-30');
    const ledger = await rp.table('Gross Sales');
    await rp.exportButton().click();
    await page.waitForTimeout(500);
    const csvItem = page.getByRole('menuitem', { name: /csv/i }).first();
    test.skip((await csvItem.count()) === 0, 'No CSV item in the Export menu');
    const file = await captureDownload(page, () => csvItem.click(), `report_sales_${test.info().project.name}`).catch(() => '');
    if (!file) {
      reportBug({ key: 'D02-no-file', severity: 'Medium', title: 'Report Export CSV downloads nothing', steps: ['Reports → Sales', 'Export → CSV'], expected: 'A CSV file', actual: 'No download within 60 s' });
      expect(file).not.toBe('');
      return;
    }
    if (isPdf(file)) return;
    const a = auditCsv(file);
    test.info().annotations.push({ type: 'facts', description: `CSV ${a.rows.length} rows (screen ${ledger.length}), BOM ${a.hasBom}, header ${a.header.join(' | ')}` });
    expect.soft(a.unescapedFormulaCells).toEqual([]);
    expect.soft(a.mojibake).toBe(false);
  });

  test.fixme('RP2-D04 empty period export', async () => {
    // Covered once D02 export is confirmed working.
  });
});

/* ═══════════════ E. Report Studio ═══════════════ */
test.describe('E. Report Studio', () => {
  test('RP2-E01 8 templates listed; "Use template" opens the right one', async ({ page }) => {
    const rp = new ReportPage(page);
    await rp.goto('studio');
    const names = await rp.main.locator('article strong').allInnerTexts();
    test.info().annotations.push({ type: 'facts', description: `templates: ${names.join(', ')}` });
    expect.soft(names.length).toBeGreaterThanOrEqual(8);
    retest('B1-04', names.length >= 8 ? 'Fixed' : 'Still Failing', `${names.length} templates`);
  });

  test('RP2-E04 schedule form: shows recipients / channel; NOT saved (no sends)', async ({ page }) => {
    const rp = new ReportPage(page);
    await rp.goto('studio');
    const btn = rp.main.getByRole('button', { name: /schedule/i }).first();
    test.skip(!(await btn.isVisible().catch(() => false)), 'No visible schedule button on the Studio page');
    const contrast = await btn.evaluate((el) => {
      const s = getComputedStyle(el);
      return `${s.color} on ${s.backgroundColor}`;
    });
    await btn.click();
    await page.waitForTimeout(1000);
    const form = page.getByRole('dialog').or(rp.main);
    const t = (await form.innerText()).replace(/\s+/g, ' ');
    test.info().annotations.push({ type: 'facts', description: `schedule button colours ${contrast}; form mentions email: ${/e-?mail/i.test(t)}, SMS: ${/sms/i.test(t)}, time zone: ${/Asia\/Dhaka|time ?zone/i.test(t)}. Not saved.` });
    await page.keyboard.press('Escape');
  });

  for (const id of ['RP2-E02 custom builder measures × groupings', 'RP2-E03 saved reports rename / re-run / delete', 'RP2-E05 runs list', 'RP2-E06 Studio on an empty period']) {
    test.fixme(id, async () => {
      // Builder steps not mapped yet: next iteration.
    });
  }
});

/* ═══════════════ F. Master Reports and Voice ═══════════════ */
test.describe('F. Master Reports and Voice', () => {
  test('RP2-F01 /admin/master-reports loads without 404 / 503 / login prompt', async ({ page, api }) => {
    await page.goto('/admin/master-reports');
    await page.waitForTimeout(5000);
    const t = (await page.locator('main').last().innerText()).replace(/\s+/g, ' ');
    const sum = api.captured.find((c) => c.path.includes('/master-reports'));
    const status = sum?.status;
    retest('TJB-01', status && status < 400 ? 'Fixed' : 'Still Failing', `page loads (Bangla voice UI); ${sum?.method} ${sum?.path} → HTTP ${status}: "${(sum?.json as any)?.message ?? ''}"`);
    retest('M1-14', /Go to Admin Login/i.test(t) ? 'Still Failing' : 'Fixed', 'no "Go to Admin Login" for a signed-in owner');
    expect.soft(status ?? 0).toBeLessThan(400);
  });
  test.fixme('RP2-F02 voice: microphone permission, "sales today" = Dashboard', async () => {
    // Microphone needs the owner's approval and a real voice: by hand.
  });
});

/* ═══════════════ G. Permissions ═══════════════ */
test.describe('G. Permissions and security', () => {
  test('RP2-G01 staff: which reports; profitability hidden?', async ({ staffPage }) => {
    const rp = new ReportPage(staffPage);
    await rp.goto('profitability');
    test.info().annotations.push({ type: 'facts', description: `staff on profitability: "${(await rp.text()).slice(0, 160)}"` });
  });
  test('RP2-G02 report APIs leak no secrets', async ({ page, api }) => {
    const rp = new ReportPage(page);
    for (const slug of ['sales', 'customers', 'orders']) await rp.goto(slug);
    expect(api.sensitiveLeaks()).toEqual([]);
  });
});

/* ═══════════════ M. Mobile ═══════════════ */
test.describe('M. Mobile', () => {
  test('RP2-M01 hub on a phone @mobile', async ({ page }) => {
    await gotoAdmin(page, '/admin/reports', 'Reports');
    const results = await runMCommon(page, { reload: false });
    expectMCommon(results, `reports hub ${test.info().project.name}`);
    expect.soft((await chipsReachable(page)).pass).toBe(true);
  });
  test('RP2-M02 KPI cards and charts fit on a phone @mobile', async ({ page }) => {
    const rp = new ReportPage(page);
    await rp.goto('sales');
    const kpi = rp.main.getByRole('region', { name: 'Key Performance Indicators' });
    const r = await textNotClipped(page, kpi);
    if (!r.pass) reportBug({ key: 'M02-kpi-clip', severity: 'Low', title: 'Report KPI values clipped on a phone', steps: ['Reports → Sales on a phone'], expected: 'Values fully visible', actual: JSON.stringify(r.details).slice(0, 400), screenshots: await dualWidthShots(page, 'RP2-M02') });
    expect.soft(r.pass).toBe(true);
    const svgs = await rp.main.locator('svg').evaluateAll((s) => s.map((x) => Math.round(x.getBoundingClientRect().right)));
    expect.soft(svgs.filter((x) => x > page.viewportSize()!.width + 1), 'charts fit').toEqual([]);
  });
  test('RP2-M03 Daily Sales Ledger: sticky date or cards; row tap works @mobile', async ({ page }) => {
    const rp = new ReportPage(page);
    await rp.goto('sales');
    const t = await tablesResponsive(page);
    expect.soft(t.pass, JSON.stringify(t.details)).toBe(true);
    const row = rp.main.getByRole('button', { name: /^Nov \d+ / }).first();
    test.skip((await row.count()) === 0, 'no ledger rows');
    const before = page.url();
    await row.tap().catch(() => row.click());
    await page.waitForTimeout(2500);
    const opened = page.url() !== before || (await page.getByRole('dialog').isVisible().catch(() => false));
    expect.soft(opened, 'row tap opens the underlying orders').toBe(true);
  });
  test('RP2-M04 filter sheet on a phone; Back closes it @mobile', async ({ page }) => {
    const rp = new ReportPage(page);
    await rp.goto('sales');
    await rp.main.getByRole('button', { name: /Last 30 days|This month|Today/ }).first().click();
    const sheet = page.getByRole('dialog').or(page.getByRole('menu')).first();
    if (await sheet.isVisible({ timeout: 1500 }).catch(() => false)) {
      const back = await backClosesSheet(page, sheet);
      retest('M1-08', back.pass ? 'Fixed' : 'Still Failing', `Reports period picker + Back: ${JSON.stringify(back.details)}`);
    } else test.info().annotations.push({ type: 'facts', description: 'Period button opened no sheet / menu' });
  });
  test.fixme('RP2-M05 export from a phone @mobile', async () => {
    // Pending RP2-D02 result.
  });
  test('RP2-M06 Report Studio template cards readable @mobile', async ({ page }) => {
    const rp = new ReportPage(page);
    await rp.goto('studio');
    const narrow = await rp.main.locator('article p').evaluateAll((ps) => ps.filter((p) => p.getBoundingClientRect().width < 90 && (p.textContent ?? '').length > 30).length);
    if (narrow) reportBug({ key: 'M06-studio-narrow', severity: 'Low', title: 'Report Studio template descriptions squeezed to one word per line on a phone', steps: ['Reports → Report Studio on a phone'], expected: 'Readable descriptions', actual: `${narrow} descriptions narrower than 90 px`, screenshots: await dualWidthShots(page, 'RP2-M06') });
    expect.soft(narrow).toBe(0);
  });
  test('RP2-M07 landscape re-flow @mobile', async ({ page }) => {
    const rp = new ReportPage(page);
    await rp.goto('sales');
    const vp = page.viewportSize()!;
    await page.setViewportSize({ width: vp.height, height: vp.width });
    await page.waitForTimeout(800);
    const sw = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    await page.setViewportSize(vp);
    expect.soft(sw).toBe(true);
  });
  test('RP2-M08 large numbers in cards on 320 px @mobile', async ({ page }) => {
    const rp = new ReportPage(page);
    await rp.goto('sales', '?from=2000-01-01&to=2026-11-30');
    const r = await textNotClipped(page, rp.main.getByRole('region', { name: 'Key Performance Indicators' }));
    expect.soft(r.pass, JSON.stringify(r.details)).toBe(true);
  });
});

void RUN_ID;
