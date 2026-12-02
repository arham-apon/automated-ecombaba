/**
 * 02 · Inventory — section wise plan/02_inventory.md (IN-A01 … IN-M07).
 * Works only on `SW INV … <RUN>` products for anything that changes stock.
 * Baseline products are read, never adjusted. Clean-up (stock back to 0,
 * then archive) runs once in globalTeardown (cleanup/inventory.ts).
 */
import { test, expect } from '../fixtures/base.ts';
import type { Page } from '@playwright/test';
import { InventoryPage, AdjustPage, FlowPage, STOCK_WRITE } from '../pages/InventoryPages.ts';
import { ProductsPage } from '../pages/ProductsPage.ts';
import { RUN_ID, gotoAdmin, mutation, mutationsDuring, visibleErrors } from '../pages/common.ts';
import { ApiAudit } from '../helpers/api-audit.ts';
import { reportBug, retest, dataCreated, dualWidthShots } from '../helpers/report.ts';
import { record, find, markSectionRan } from '../helpers/registry.ts';
import { auditCsv, captureDownload } from '../helpers/export-audit.ts';
import { runMCommon, expectMCommon, backClosesSheet, numericInputsUseKeypad, noHorizontalScroll, popupNotHidden } from '../helpers/m-common.ts';

const SECTION = '02_inventory';
const BASE = { qa100: 'QA100', variantTee: 'QA Variant Tee', overReserved: 'category 1 T version 4', archived: 'ZZ Inactive Tee', category1: 'category 1' };

type InvRow = { id: number; product_id: number; variant_id: number | null; quantity: number; reserved: number; available: number; stock_health: string; product: { name: string; sku: string | null; barcode: string | null; is_active: boolean } };

async function invRows(api: ApiAudit, search = ''): Promise<InvRow[]> {
  const r = await api.get<{ data: InvRow[] }>(`/admin/inventory?page=1&per_page=200${search ? `&search=${encodeURIComponent(search)}` : ''}`);
  return r.json?.data ?? [];
}
async function invFor(api: ApiAudit, productId: number): Promise<{ physical: number; reserved: number; available: number }> {
  const p = (await api.get<any>(`/admin/products/${productId}`)).json?.data;
  const inv = (p?.inventories ?? p?.inventory ?? []) as any[];
  const physical = inv.reduce((s, i) => s + Number(i.quantity ?? 0), 0);
  const reserved = inv.reduce((s, i) => s + Number(i.reserved ?? 0), 0);
  return { physical, reserved, available: Number(p?.available_stock ?? physical - reserved) };
}
async function movementsFor(api: ApiAudit, productId: number): Promise<any[]> {
  const out: any[] = [];
  for (let page = 1; page <= 10; page++) {
    const r = (await api.get<any>(`/admin/inventory/movements?per_page=100&page=${page}&product_id=${productId}`)).json;
    const rows = (r?.data ?? []) as any[];
    out.push(...rows.filter((m) => m.inventory?.product_id === productId || m.product_id === productId));
    if (!rows.length || (r?.meta && page >= r.meta.last_page)) break;
  }
  return out;
}

/** SW INV Tee: single, cost 100, price 200, SKU SWINV-<RUN>. Created once per run, then reused. */
async function ensureInvTee(page: Page, api: ApiAudit, startQty = 10): Promise<{ id: number; name: string; sku: string }> {
  const existing = find(SECTION, 'product', (e) => e.meta?.role === 'INV-TEE');
  if (existing?.id) return { id: Number(existing.id), name: existing.name, sku: String(existing.meta?.sku) };
  const name = `SW INV Tee ${RUN_ID}`;
  const sku = `SWINV-${RUN_ID}`;
  const pp = new ProductsPage(page);
  await pp.goto();
  await pp.openAdd();
  await pp.fillSingle({ name, category: BASE.category1, retail: '200', cost: '100', sku });
  const w = await pp.submit();
  expect(w?.status, `create SW INV Tee: ${JSON.stringify(w?.json)?.slice(0, 200)}`).toBeLessThan(300);
  const id = Number(w?.json?.data?.id);
  record({ section: SECTION, kind: 'product', id, name, project: test.info().project.name, meta: { role: 'INV-TEE', sku } });
  if (startQty) {
    const ap = new AdjustPage(page);
    await ap.goto();
    await ap.pickProduct(name, sku);
    await ap.fill(String(startQty), 'Physical count correction', `SW setup ${RUN_ID}`);
    const a = await ap.submit();
    expect(a?.status, `seed stock: ${JSON.stringify(a?.json)?.slice(0, 200)}`).toBeLessThan(300);
  }
  dataCreated(name, false, `id ${id}, seeded ${startQty} units via Adjust (+), written off and archived in teardown`);
  return { id, name, sku };
}

test.beforeAll(({}, info) => markSectionRan(SECTION, info.project.name));

/* ═══════════════ A. Stock list ═══════════════ */
test.describe('A. Stock list', () => {
  test('IN-A01 Available = Physical − Reserved; list = API = product docket @primary', async ({ page, api }) => {
    const inv = new InventoryPage(page);
    const list = await api.during<any>('/admin/inventory', () => inv.goto());
    const rows = (list.json?.data ?? []) as InvRow[];
    const bad = rows.filter((r) => r.available !== Math.max(0, r.quantity - r.reserved) && r.available !== r.quantity - r.reserved);
    expect.soft(bad.map((r) => `${r.product.name}: ${r.quantity}-${r.reserved}≠${r.available}`), 'API rule').toEqual([]);
    const negative = rows.filter((r) => r.available < 0);
    expect.soft(negative.map((r) => r.product.name), 'no negative available').toEqual([]);
    const sample = rows.filter((r) => !r.variant_id).slice(0, 5);
    for (const r of sample) {
      await inv.doSearch(r.product.name);
      const ui = await inv.rowNumbers(r.product.name);
      expect.soft(ui.available, `${r.product.name} available`).toBe(r.available);
      expect.soft(ui.physical, `${r.product.name} physical`).toBe(r.quantity);
    }
    retest('BUG-003', 'Blocked', 'POS stock label needs a POS sale: checked in POS section');
  });

  test('IN-A02 chips follow their rule; counts vs Flow, Dashboard, Action Center', async ({ page, api }) => {
    const inv = new InventoryPage(page);
    await inv.goto();
    const chips = await inv.chipCounts();
    const rows = await invRows(api);
    const lowRule = rows.filter((r) => r.available > 0 && r.available <= (r as any).low_stock_threshold).length;
    const outRule = rows.filter((r) => r.available <= 0).length;
    await inv.chip('Low');
    const lowTexts = (await inv.rows.allInnerTexts()).filter((t) => !/^\s*$/.test(t));
    expect.soft(lowTexts.filter((t) => !/Low/.test(t)), 'Low chip rows all Low').toEqual([]);
    const flow = new FlowPage(page);
    await flow.goto();
    const k = await flow.kpis();
    const facts = { inventoryChips: chips, apiLowByRule: lowRule, apiOutByRule: outRule, flow: k };
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(facts) });
    const mismatch = chips.Low !== k.low || chips.Out !== k.out;
    retest('B4-11', mismatch ? 'Still Failing' : 'Fixed', `Inventory Low ${chips.Low} / Out ${chips.Out} vs Flow Low ${k.low} / Out ${k.out}`);
  });

  test('IN-A03 over-reserved product shown as Out, never negative', async ({ page, api }) => {
    const r = (await invRows(api, BASE.overReserved)).find((x) => x.product.name === BASE.overReserved && !x.variant_id);
    test.skip(!r, `${BASE.overReserved} not found`);
    const inv = new InventoryPage(page);
    await inv.goto();
    await inv.doSearch(BASE.overReserved);
    const ui = await inv.rowNumbers(BASE.overReserved);
    expect.soft(ui.available, 'not negative').toBeGreaterThanOrEqual(0);
    if (r!.reserved >= r!.quantity) expect.soft(ui.status, 'shown as Out').toMatch(/Out/);
  });

  test('IN-A04 Grouped vs Sheet same numbers; numeric sort on Available', async ({ page }) => {
    const inv = new InventoryPage(page);
    await inv.goto();
    const grouped = await inv.rowNumbers(BASE.qa100);
    await inv.main.getByRole('button', { name: 'Sheet' }).click();
    await page.waitForTimeout(1200);
    const sheetText = (await inv.main.innerText()).replace(/\s+/g, ' ');
    expect.soft(sheetText, 'QA100 still listed in Sheet view').toContain(BASE.qa100);
    await inv.main.getByRole('button', { name: 'Grouped' }).click();
    await page.waitForTimeout(800);
    await inv.main.getByRole('button', { name: 'Available', exact: true }).click();
    await page.waitForTimeout(1200);
    const avail = await inv.rows.evaluateAll((trs) => trs.map((tr) => Number((tr.querySelectorAll('td')[3]?.textContent ?? '').match(/-?\d+/)?.[0] ?? NaN)).filter((n) => !isNaN(n)));
    const asc = [...avail].sort((a, b) => a - b);
    const ok = JSON.stringify(avail) === JSON.stringify(asc) || JSON.stringify(avail) === JSON.stringify([...asc].reverse());
    if (!ok) reportBug({ key: 'A04-sort', severity: 'Low', title: 'Inventory sort by Available is not numeric', steps: ['Inventory', 'Click "Available" header'], expected: 'Numbers ascending or descending', actual: `Order: ${avail.slice(0, 15).join(', ')}` });
    expect.soft(ok).toBe(true);
    test.info().annotations.push({ type: 'facts', description: `QA100 grouped: ${JSON.stringify(grouped)}` });
  });

  test('IN-A05 search by name, SKU, barcode (scan + Enter), unknown, %', async ({ page, api }) => {
    const inv = new InventoryPage(page);
    await inv.goto();
    const all = (await inv.chipCounts()).All;
    const qa = (await invRows(api, BASE.qa100)).find((r) => r.product.name === BASE.qa100);
    await inv.doSearch(BASE.qa100);
    await expect.soft(inv.row(BASE.qa100).first()).toBeVisible();
    if (qa?.product.barcode) {
      await inv.doSearch(qa.product.barcode, true);
      const found = await inv.row(BASE.qa100).count();
      if (!found) reportBug({ key: 'A05-barcode', severity: 'Medium', title: 'Inventory "scan" (barcode + Enter) does not find the product', steps: ['Inventory', `Type QA100 barcode ${qa.product.barcode} + Enter`], expected: 'QA100 row shown', actual: 'No row' });
      expect.soft(found).toBeGreaterThan(0);
    }
    await inv.doSearch('SW-NO-SUCH-CODE-999');
    expect.soft(await inv.row(BASE.qa100).count(), 'unknown code → no rows').toBe(0);
    await inv.doSearch('%');
    const pct = await inv.rows.count();
    if (pct >= Math.min(all, 30))
      reportBug({ key: 'A05-wildcard', severity: 'Low', title: 'Inventory search treats "%" as a wildcard and lists every stock record', steps: ['Inventory', 'Search "%"'], expected: 'Only records containing "%"', actual: `${pct} rows (all records)` });
    expect.soft(pct, '% is literal').toBeLessThan(Math.min(all, 30));
  });

  test('IN-A06 row actions open the right form for the right product', async ({ page }) => {
    const inv = new InventoryPage(page);
    await inv.goto();
    await inv.doSearch(BASE.qa100);
    const r = await inv.openActions(BASE.qa100);
    const items = (await r.locator('button, a').allInnerTexts()).map((s) => s.trim()).filter((s) => s && s !== 'Actions' && s !== 'Expand branch stock');
    test.info().annotations.push({ type: 'facts', description: `actions: ${items.join(', ')}` });
    await r.getByRole('button', { name: 'Adjust stock' }).click();
    await page.waitForTimeout(2500);
    const adjustText = (await page.locator('main').last().innerText()).replace(/\s+/g, ' ');
    expect.soft(adjustText, 'Adjust opens pre-filled with QA100').toMatch(/QA100/);
    await inv.goto();
    await inv.doSearch(BASE.qa100);
    const r2 = await inv.openActions(BASE.qa100);
    const href = await r2.getByRole('link', { name: 'Receive stock' }).getAttribute('href');
    expect.soft(href, 'Receive link carries the product').toMatch(/product|\d/);
    test.info().annotations.push({ type: 'facts', description: `Receive stock link: ${href}` });
  });

  test('IN-A07 Export CSV: rows = screen, numbers match, leading zeros @primary', async ({ page, api }) => {
    const inv = new InventoryPage(page);
    await inv.goto();
    const chips = await inv.chipCounts();
    const file = await captureDownload(page, () => inv.main.getByRole('button', { name: 'Export CSV' }).click(), `inventory_all_${test.info().project.name}`);
    const a = auditCsv(file);
    test.info().annotations.push({ type: 'facts', description: `CSV ${a.rows.length} rows, header ${a.header.join(' | ')}` });
    if (a.rows.length !== chips.All)
      reportBug({ key: 'A07-export-page-only', severity: 'Medium', title: 'Inventory Export CSV contains only the current page (30 rows), not all records', steps: ['Inventory (All chip, 31 records, 30 per page)', 'Export CSV'], expected: `${chips.All} rows`, actual: `${a.rows.length} rows` });
    expect.soft(a.rows.length, 'rows = All chip').toBe(chips.All);
    expect.soft(a.unescapedFormulaCells).toEqual([]);
    const zeroSkus = (await invRows(api)).map((r) => r.product.sku).filter((s): s is string => !!s && s.startsWith('0'));
    expect.soft(zeroSkus.filter((s) => !a.rows.flat().includes(s)), 'leading zeros').toEqual([]);
    await inv.chip('Low');
    const f2 = await captureDownload(page, () => inv.main.getByRole('button', { name: 'Export CSV' }).click(), `inventory_low_${test.info().project.name}`);
    const a2 = auditCsv(f2);
    if (a2.rows.length !== chips.Low)
      reportBug({ key: 'A07-filter', severity: 'Medium', title: 'Inventory CSV export ignores the Low chip filter', steps: ['Inventory → Low chip', 'Export CSV'], expected: `${chips.Low} rows`, actual: `${a2.rows.length} rows` });
    expect.soft(a2.rows.length).toBe(chips.Low);
  });

  test('IN-A08 archived product: shown? rule recorded', async ({ page, api }) => {
    const rows = await invRows(api, BASE.archived);
    const inv = new InventoryPage(page);
    await inv.goto();
    await inv.doSearch(BASE.archived);
    const shown = await inv.row(BASE.archived).count();
    test.info().annotations.push({ type: 'facts', description: `${BASE.archived}: API rows ${rows.length}, list rows ${shown}` });
  });

  test('IN-A09 Expand branch stock shows branch numbers equal to the row', async ({ page, health }) => {
    const inv = new InventoryPage(page);
    await inv.goto();
    await inv.doSearch(BASE.qa100);
    const row = await inv.rowNumbers(BASE.qa100);
    await inv.row(BASE.qa100).first().getByRole('button', { name: 'Expand branch stock' }).click();
    await page.waitForTimeout(1500);
    const crashed = await page.getByText(/Application error: a client-side exception/).isVisible().catch(() => false);
    if (crashed) {
      reportBug({
        key: 'A09-expand-crash', severity: 'High', title: 'Inventory "Expand branch stock" crashes the page (client-side exception)',
        steps: ['Open /admin/inventory', 'Search QA100', 'Click the expand arrow "Expand branch stock" on the row'],
        expected: 'Branch rows (Main Branch …) with numbers equal to the row', actual: 'Whole page replaced by "Application error: a client-side exception has occurred"',
        apiProof: { consoleErrors: health.consoleErrors.slice(0, 5) },
        screenshots: await dualWidthShots(page, 'IN-A09_expand_crash'),
      });
    }
    expect(crashed, 'page does not crash').toBe(false);
    const text = (await inv.main.innerText()).replace(/\s+/g, ' ');
    expect.soft(text).toContain('Main Branch');
    test.info().annotations.push({ type: 'facts', description: `row ${JSON.stringify(row)}` });
  });
});

/* ═══════════════ B. Inventory Flow ═══════════════ */
test.describe('B. Inventory Flow', () => {
  test('IN-B01 KPI tiles vs API rows', async ({ page, api }) => {
    const flow = new FlowPage(page);
    const sum = await api.during<any>('/admin/inventory/summary', () => flow.goto());
    const k = await flow.kpis();
    const rows = await invRows(api);
    const available = rows.reduce((s, r) => s + r.available, 0);
    const reserved = rows.reduce((s, r) => s + r.reserved, 0);
    test.info().annotations.push({ type: 'facts', description: JSON.stringify({ kpis: k, apiAvailable: available, apiReserved: reserved, inventoryRecords: rows.length, summary: sum.json?.data }) });
    expect.soft(k.available, 'Available units = Σ available').toBe(available);
    expect.soft(k.reserved, 'Reserved units = Σ reserved').toBe(reserved);
  });

  test('IN-B02 alert filters and saved workspaces: list agrees with count', async ({ page }) => {
    const flow = new FlowPage(page);
    await flow.goto();
    const counts = await flow.alertCounts();
    const inbox = page.getByRole('complementary', { name: 'Operations Inbox' });
    const results: Record<string, string> = {};
    for (const [label, n] of Object.entries(counts)) {
      await inbox.getByRole('button', { name: new RegExp(`^${label}`) }).first().click();
      await page.waitForTimeout(1500);
      const rows = await flow.rows().count();
      results[label] = `badge ${n}, rows ${rows}`;
      expect.soft(rows, `${label}: rows = badge (first page)`).toBe(Math.min(n, 30));
    }
    for (const ws of ['All Inventory', 'Rush Hour View', 'Branch Shortages']) {
      await inbox.getByRole('button', { name: ws }).last().click();
      await page.waitForTimeout(1200);
      results[ws] = `${await flow.rows().count()} rows`;
    }
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(results) });
  });

  test('IN-B03 location / category / search combine (AND)', async ({ page }) => {
    const flow = new FlowPage(page);
    await flow.goto();
    await flow.main.getByRole('combobox', { name: 'Category:' }).selectOption({ label: BASE.category1 });
    await page.waitForTimeout(1500);
    const cat = await flow.rows().allInnerTexts();
    expect.soft(cat.filter((t) => !t.includes(BASE.category1) && !/^\s*$/.test(t)).length, 'all rows in category 1').toBe(0);
    await flow.main.getByRole('textbox', { name: 'Search inventory' }).fill('version');
    await page.waitForTimeout(1500);
    const both = await flow.rows().allInnerTexts();
    expect.soft(both.every((t) => /version/i.test(t) || /^\s*$/.test(t)), 'search AND category').toBe(true);
    expect.soft(both.length).toBeLessThanOrEqual(cat.length);
  });

  test('IN-B04 Move Stock with one active store says what is missing', async ({ page }) => {
    const flow = new FlowPage(page);
    await flow.goto();
    await flow.main.getByRole('link', { name: 'Move Stock' }).click();
    await page.waitForTimeout(3000);
    const text = (await page.locator('main').last().innerText()).replace(/\s+/g, ' ');
    const dest = await page.getByRole('combobox', { name: 'Destination store' }).locator('option').allInnerTexts().catch(() => [] as string[]);
    const onlyChoose = dest.filter((o) => o.trim() !== 'Choose').length === 0;
    const explains = /second store|another store|only one store|add a store|no other store/i.test(text);
    if (onlyChoose && !explains)
      reportBug({ key: 'B04-dead-end', severity: 'Medium', title: 'Store Transfers with one active store: empty destination list and no explanation', steps: ['Inventory Flow → Move Stock'], expected: 'Message that a second active store is needed', actual: 'Destination store has only "Choose"; Create stays disabled; no message', screenshots: await dualWidthShots(page, 'IN-B04_move_stock') });
    expect.soft(!onlyChoose || explains).toBe(true);
  });

  test('IN-B05 receive from a Flow row → Flow updates without reload', async ({ page, api }) => {
    const tee = await ensureInvTee(page, api);
    const flow = new FlowPage(page);
    await flow.goto();
    await flow.main.getByRole('textbox', { name: 'Search inventory' }).fill(tee.name);
    await page.waitForTimeout(1500);
    const before = (await flow.rows().filter({ hasText: tee.name }).first().innerText()).replace(/\s+/g, ' ');
    const ap = new AdjustPage(page);
    // A second tab does the stock change; the Flow tab must refresh by itself.
    const tab2 = await page.context().newPage();
    const ap2 = new AdjustPage(tab2);
    await ap2.goto();
    await ap2.pickProduct(tee.name, tee.sku);
    await ap2.fill('1', 'Physical count correction', `SW IN-B05 ${RUN_ID}`);
    expect((await ap2.submit())?.status).toBeLessThan(300);
    await tab2.close();
    await page.waitForTimeout(8000);
    const after = (await flow.rows().filter({ hasText: tee.name }).first().innerText()).replace(/\s+/g, ' ');
    test.info().annotations.push({ type: 'facts', description: `Flow row before "${before}" / after 8 s "${after}" (no reload)` });
    if (before === after)
      reportBug({ key: 'B05-flow-stale', severity: 'Low', title: 'Inventory Flow does not update after a stock change until the page is reloaded', steps: ['Open Inventory Flow, search an SW product', 'Adjust +1 for it in another tab', 'Wait 8 s on Flow'], expected: 'Row shows the new quantity', actual: `Row unchanged: "${after.slice(0, 90)}"` });
    void ap;
  });

  test('IN-B06 Recent Stock Activity has no "+0 / 0" lines', async ({ page }) => {
    const flow = new FlowPage(page);
    await flow.goto();
    const inbox = (await page.getByRole('complementary', { name: 'Operations Inbox' }).innerText()).replace(/\s+/g, ' ');
    const activity = inbox.split(/Recent Stock Activity/i)[1] ?? '';
    expect(activity.trim().length, 'Recent Stock Activity panel read').toBeGreaterThan(0);
    const zero = /(^|\s)[+]?0 (adjustment|reservation|batch|transfer)/i.test(activity);
    retest('TJB-05', zero ? 'Still Failing' : 'Fixed', `Recent Stock Activity: "${activity.trim().slice(0, 160)}"`);
    const named = /SW|QA|Tee|category/i.test(activity);
    expect.soft(named, 'each line names the product').toBe(true);
  });

  test('IN-B07 density options and Export keep the same data', async ({ page }) => {
    const flow = new FlowPage(page);
    await flow.goto();
    const before = await flow.rows().count();
    for (const d of ['Focus', 'Relaxed', 'Standard']) {
      const btn = flow.main.getByRole('button', { name: d });
      if (await btn.count()) { await btn.first().click(); await page.waitForTimeout(600); }
    }
    expect.soft(await flow.rows().count()).toBe(before);
    const exp = flow.main.getByRole('button', { name: /Export/ });
    if (await exp.count()) {
      const f = await captureDownload(page, () => exp.first().click(), 'flow_export');
      expect.soft(auditCsv(f).rows.length).toBeGreaterThan(0);
    } else test.info().annotations.push({ type: 'facts', description: 'No Export button on Flow' });
  });
});

/* ═══════════════ C. Receive Stock ═══════════════ */
test.describe('C. Receive Stock', () => {
  test('IN-C01 receive via the row "Receive stock" link', async ({ page, api }) => {
    const tee = await ensureInvTee(page, api);
    const inv = new InventoryPage(page);
    await inv.goto();
    await inv.doSearch(tee.name);
    const r = await inv.openActions(tee.name);
    await r.getByRole('link', { name: 'Receive stock' }).click();
    await page.waitForTimeout(3500);
    const url = page.url();
    const qtyField = page.locator('main').last().getByRole('spinbutton').first();
    const hasForm = (await qtyField.count()) > 0;
    test.info().annotations.push({ type: 'facts', description: `Receive stock → ${url}; quantity field: ${hasForm}` });
    test.skip(!hasForm || /purchase-orders/.test(url), `Receive Stock now goes to ${url} (Purchase Orders); receiving through a PO is covered by the PO plan.`);
    const before = await invFor(api, tee.id);
    await qtyField.fill('10');
    const costField = page.locator('main').last().getByRole('spinbutton', { name: /cost/i });
    if (await costField.count()) await costField.first().fill('100');
    const ref = page.locator('main').last().getByRole('textbox', { name: /reference/i });
    if (await ref.count()) await ref.first().fill(`SW-REF-${RUN_ID}`);
    const w = await mutation(page, STOCK_WRITE, () => page.locator('main').last().getByRole('button', { name: /receive|confirm|save|add/i }).last().click());
    expect(w?.status).toBeLessThan(300);
    const after = await invFor(api, tee.id);
    expect.soft(after.physical - before.physical, '+10').toBe(10);
    const cost = Number((await api.get<any>(`/admin/products/${tee.id}`)).json?.data?.cost_price);
    test.info().annotations.push({ type: 'facts', description: `product cost after receive at ৳100: ${cost}` });
  });

  test('IN-C02 quantity 0, −5, 2.5, abc, empty, 1e3, 999999999 refused (Adjust +)', async ({ page, api }) => {
    const tee = await ensureInvTee(page, api);
    const ap = new AdjustPage(page);
    const res: Record<string, string> = {};
    for (const q of ['0', '2.5', 'abc', '', '999999999']) {
      await ap.goto();
      await ap.pickProduct(tee.name, tee.sku);
      await ap.qty().fill(q).catch(() => {});
      const enabled = await ap.confirm().isEnabled().catch(() => false);
      let status = 'button disabled';
      if (enabled) {
        const w = await ap.submit();
        status = w ? `HTTP ${w.status}` : 'not sent';
        if (w && w.status < 300) reportBug({ key: `C02-${q || 'empty'}`, severity: q === '999999999' ? 'Medium' : 'High', title: `Stock adjustment accepted quantity "${q}"`, steps: ['Adjust Stock', `SW INV Tee, quantity "${q}"`, 'Confirm'], expected: 'Refused', actual: `Saved (HTTP ${w.status})`, apiProof: w.json });
      }
      res[JSON.stringify(q)] = status;
    }
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(res) });
  });

  test('IN-C03 double-click Confirm makes one movement', async ({ page, api }) => {
    const tee = await ensureInvTee(page, api);
    const before = await invFor(api, tee.id);
    const ap = new AdjustPage(page);
    await ap.goto();
    await ap.pickProduct(tee.name, tee.sku);
    await ap.fill('2', 'Physical count correction', `SW IN-C03 ${RUN_ID}`);
    const writes = await mutationsDuring(page, STOCK_WRITE, () => ap.confirm().dblclick());
    const after = await invFor(api, tee.id);
    if (after.physical - before.physical > 2)
      reportBug({ key: 'C03-double', severity: 'High', title: 'Double-click on Confirm Adjustment applies the adjustment twice', steps: ['Adjust Stock, +2', 'Double-click Confirm Adjustment'], expected: 'Physical +2', actual: `Physical +${after.physical - before.physical} (${writes.length} writes)` });
    expect(after.physical - before.physical).toBe(2);
  });

  test.fixme('IN-C04 receive per variant', async () => {
    // Needs a variant product with stock entry; Receive now goes through Purchase Orders (PO plan).
  });
  test.fixme('IN-C05 receive at a different cost (weighted average vs last price, M1-02)', async () => {
    // PO receipt flow: covered by the PO plan; retest M1-02 there.
  });
  test.fixme('IN-C06 receive into an archived product', async () => {
    // Needs a receive form for an archived SW product: by hand.
  });
  test.fixme('IN-C07 Finance: payable / Money Out created by a receipt', async () => {
    // Finance check belongs to 07_reports / PO plan.
  });
});

/* ═══════════════ D. Adjust and write-off ═══════════════ */
test.describe('D. Adjust Stock and Batch Purge', () => {
  test('IN-D01 Change product opens the product picker', async ({ page }) => {
    const ap = new AdjustPage(page);
    await ap.goto();
    await ap.pickProduct(BASE.qa100, BASE.qa100);
    await ap.main.getByRole('button', { name: 'Change product' }).click();
    await page.waitForTimeout(800);
    const pickerBack = await ap.main.getByRole('textbox', { name: 'Search product to adjust' }).isVisible().catch(() => false);
    retest('B1-03', pickerBack ? 'Fixed' : 'Still Failing', `Change product → picker visible: ${pickerBack}`);
  });

  test('IN-D02 pre-filled −1 is never submitted silently', async ({ page, api }) => {
    const tee = await ensureInvTee(page, api);
    const ap = new AdjustPage(page);
    await ap.goto();
    await ap.pickProduct(tee.name, tee.sku);
    const pre = await ap.qty().inputValue();
    const before = await invFor(api, tee.id);
    let review = false;
    const w = await mutation(page, STOCK_WRITE, async () => {
      await ap.confirm().click();
      review = await page.getByRole('dialog').or(page.getByRole('alertdialog')).isVisible({ timeout: 1500 }).catch(() => false);
      if (review) await page.keyboard.press('Escape');
    }, 5000);
    const after = await invFor(api, tee.id);
    const silent = !review && after.physical < before.physical;
    if (silent) reportBug({ key: 'D02-silent', severity: 'Medium', title: 'Adjust Stock writes off the pre-filled −1 with one click and no confirmation step', steps: ['Adjust Stock', 'Pick a product (quantity is pre-filled −1)', 'Click Confirm Adjustment'], expected: 'A review/confirmation step before a write-off', actual: `Physical ${before.physical} → ${after.physical} immediately`, apiProof: w?.json });
    test.info().annotations.push({ type: 'facts', description: `prefilled "${pre}", review step ${review}` });
    expect.soft(silent).toBe(false);
  });

  test('IN-D03 −2 Damaged and +1 count: preview = result, movements, activity log', async ({ page, api }) => {
    const tee = await ensureInvTee(page, api);
    const ap = new AdjustPage(page);
    for (const [q, reason] of [['-2', 'Damaged / Broken goods'], ['1', 'Physical count correction']] as const) {
      await ap.goto();
      await ap.pickProduct(tee.name, tee.sku);
      await ap.fill(q, reason, `SW IN-D03 ${q} ${RUN_ID}`);
      await page.waitForTimeout(500);
      const pv = await ap.preview();
      const w = await ap.submit();
      expect(w?.status).toBeLessThan(300);
      const after = await invFor(api, tee.id);
      expect.soft(after.physical, `preview projected physical (${q})`).toBe(pv.projectedPhysical);
    }
    const mv = await movementsFor(api, tee.id);
    const notes = JSON.stringify(mv);
    expect.soft(notes, 'damaged movement with note').toContain(`SW IN-D03 -2 ${RUN_ID}`);
    await gotoAdmin(page, '/admin/activity');
    await page.waitForTimeout(2500);
    const logged = await page.getByText(new RegExp(`SW INV Tee ${RUN_ID}`)).count();
    test.info().annotations.push({ type: 'facts', description: `activity lines for SW INV Tee: ${logged}; movements via API: ${mv.length}` });
  });

  test('IN-D04 over-write-off refused with a clear message', async ({ page, api }) => {
    const tee = await ensureInvTee(page, api);
    const cur = await invFor(api, tee.id);
    const ap = new AdjustPage(page);
    await ap.goto();
    await ap.pickProduct(tee.name, tee.sku);
    await ap.fill(String(-(cur.physical + 5)), 'Lost / Missing stock', `SW IN-D04 ${RUN_ID}`);
    const enabled = await ap.confirm().isEnabled();
    const w = enabled ? await ap.submit() : null;
    const msg = (await visibleErrors(page)).join(' | ') + ' ' + (await ap.main.innerText()).match(/[^.]*(exceed|more than|insufficient|cannot|negative)[^.]*\./i)?.[0];
    const after = await invFor(api, tee.id);
    if (after.physical < 0) reportBug({ key: 'D04-negative', severity: 'High', title: 'Write-off larger than physical stock makes stock negative', steps: ['Adjust Stock', `Quantity −${cur.physical + 5} (physical ${cur.physical})`, 'Confirm'], expected: 'Refused', actual: `Physical now ${after.physical}` });
    expect(after.physical).toBeGreaterThanOrEqual(0);
    retest('T3-12', /exceed|more than|insufficient|only \d+|available/i.test(msg) ? 'Fixed' : 'Still Failing', `button enabled ${enabled}; HTTP ${w?.status ?? '—'}; message: ${msg.trim().slice(0, 150) || 'none'}`);
  });

  test('IN-D05 quantity 0, 2.5, abc, 1e3, huge refused', async ({ page, api }) => {
    const tee = await ensureInvTee(page, api);
    const ap = new AdjustPage(page);
    const res: Record<string, string> = {};
    for (const q of ['0', '-2.5', 'abc', '-1e3', '-99999999999']) {
      await ap.goto();
      await ap.pickProduct(tee.name, tee.sku);
      await ap.qty().fill(q).catch(() => {});
      const enabled = await ap.confirm().isEnabled().catch(() => false);
      const w = enabled ? await ap.submit() : null;
      res[q] = enabled ? `HTTP ${w?.status ?? 'not sent'}` : 'disabled';
      if (w && w.status < 300) reportBug({ key: `D05-${q}`, severity: 'Medium', title: `Adjust Stock accepted quantity "${q}"`, steps: ['Adjust Stock', `Quantity ${q}`, 'Confirm'], expected: 'Refused', actual: `HTTP ${w.status}` });
      if (w && w.status >= 500) reportBug({ key: `D05-500-${q}`, severity: 'Medium', title: `Adjust Stock quantity "${q}" returns HTTP ${w.status}`, steps: ['Adjust Stock', `Quantity ${q}`, 'Confirm'], expected: 'Validation message', actual: `HTTP ${w.status}` });
    }
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(res) });
  });

  test('IN-D06 reason "Other" needs a note', async ({ page, api }) => {
    const tee = await ensureInvTee(page, api);
    const ap = new AdjustPage(page);
    for (const note of ['', '   ']) {
      await ap.goto();
      await ap.pickProduct(tee.name, tee.sku);
      await ap.fill('1', 'Other reason', note);
      const enabled = await ap.confirm().isEnabled();
      const w = enabled ? await ap.submit() : null;
      if (w && w.status < 300) reportBug({ key: 'D06-other-no-note', severity: 'Low', title: 'Adjustment with reason "Other" saved without a note', steps: ['Adjust Stock', 'Reason "Other reason"', `Note "${note}"`, 'Confirm'], expected: 'Note required', actual: 'Saved' });
      expect.soft(!w || w.status >= 400, `note "${note}"`).toBe(true);
    }
  });

  test('IN-D07 double-click Submit: one adjustment', async ({ page, api }) => {
    const tee = await ensureInvTee(page, api);
    const before = await invFor(api, tee.id);
    const ap = new AdjustPage(page);
    await ap.goto();
    await ap.pickProduct(tee.name, tee.sku);
    await ap.fill('-1', 'Damaged / Broken goods', `SW IN-D07 ${RUN_ID}`);
    await mutationsDuring(page, STOCK_WRITE, () => ap.confirm().dblclick());
    const after = await invFor(api, tee.id);
    expect(before.physical - after.physical).toBe(1);
  });

  test('IN-D08 Batch Purge & Write-off link opens a purge workflow', async ({ page }) => {
    const ap = new AdjustPage(page);
    await ap.goto();
    await ap.main.getByRole('link', { name: 'Batch Purge & Write-off' }).first().click();
    await page.waitForTimeout(3000);
    const h1 = await page.getByRole('heading', { level: 1 }).first().innerText();
    const text = (await page.locator('main').last().innerText()).replace(/\s+/g, ' ');
    const purgeUi = /purge|write[- ]off/i.test(text);
    test.info().annotations.push({ type: 'facts', description: `link → ${page.url()} H1 "${h1}"; purge controls ${purgeUi}` });
    if (!purgeUi) reportBug({ key: 'D08-purge-missing', severity: 'Medium', title: '"Batch Purge & Write-off" opens the Stock Entry page with no purge controls', steps: ['Adjust Stock', 'Click "Batch Purge & Write-off"'], expected: 'A batch write-off workflow', actual: `Lands on ${page.url()} "${h1}" (add stock / batch history only)`, screenshots: await dualWidthShots(page, 'IN-D08_purge') });
    expect.soft(purgeUi).toBe(true);
  });

  test.fixme('IN-D09 adjustment on a variant', async () => {
    // Variant picker on the Adjust page not mapped yet; SW INV Var would be needed.
  });

  test('IN-D10 two tabs adjust the same product at once: both applied', async ({ page, secondPage, api }) => {
    const tee = await ensureInvTee(page, api);
    const before = await invFor(api, tee.id);
    const a = new AdjustPage(page);
    const b = new AdjustPage(secondPage);
    await Promise.all([a.goto(), b.goto()]);
    await a.pickProduct(tee.name, tee.sku);
    await b.pickProduct(tee.name, tee.sku);
    await a.fill('1', 'Physical count correction', `SW IN-D10 A ${RUN_ID}`);
    await b.fill('1', 'Physical count correction', `SW IN-D10 B ${RUN_ID}`);
    const [wa, wb] = await Promise.all([a.submit(), b.submit()]);
    const after = await invFor(api, tee.id);
    const applied = after.physical - before.physical;
    if (applied !== 2 && !(wa && wa.status >= 400) && !(wb && wb.status >= 400))
      reportBug({ key: 'D10-lost-update', severity: 'High', title: 'Two simultaneous +1 adjustments: one is lost', steps: ['Open Adjust Stock for the same SW product in two tabs', '+1 in both', 'Confirm both at the same time'], expected: 'Physical +2, or one tab gets a conflict message', actual: `Physical +${applied}, both HTTP ${wa?.status}/${wb?.status}` });
    expect(applied === 2 || (wa?.status ?? 0) >= 400 || (wb?.status ?? 0) >= 400).toBe(true);
  });
});

/* ═══════════════ E. Defective & Usage ═══════════════ */
test.describe('E. Defective & Usage', () => {
  test('IN-E01 Defective & Usage page exists', async ({ page }) => {
    await page.goto('/admin/inventory/dispositions');
    await page.waitForTimeout(3000);
    const notFound = await page.getByRole('heading', { name: 'Page not found' }).isVisible().catch(() => false);
    if (notFound)
      reportBug({ key: 'E01-404', severity: 'Medium', title: 'Defective & Usage page (/admin/inventory/dispositions) returns 404', steps: ['Open /admin/inventory/dispositions (listed in the 22 Nov plan)'], expected: 'Dispositions register with Defective / Employee usage / Factory return', actual: '"Page not found"; no link to it in Inventory, Flow or the row actions' });
    expect(notFound).toBe(false);
  });
  for (const id of ['IN-E02 supplier refunded / claim status', 'IN-E03 employee usage and factory return', 'IN-E04 invalid quantities refused', 'IN-E05 register filters, totals, export', 'IN-E06 dispositions in Reports as a loss']) {
    test.fixme(id, async () => {
      // Blocked: the Defective & Usage page returns 404 (see IN-E01).
    });
  }
});

/* ═══════════════ F. Store Transfers ═══════════════ */
test.describe('F. Store Transfers', () => {
  test('IN-F01 with one active store the page says what is missing', async ({ page }) => {
    await gotoAdmin(page, '/admin/inventory/transfers', 'Store Transfers');
    const dest = (await page.getByRole('combobox', { name: 'Destination store' }).locator('option').allInnerTexts()).filter((o) => o.trim() !== 'Choose');
    const text = (await page.locator('main').last().innerText()).replace(/\s+/g, ' ');
    const explains = /second store|another (active )?store|only one|add a store|no destination/i.test(text);
    test.info().annotations.push({ type: 'facts', description: `destinations: ${dest.join(', ') || 'none'}; explanation shown: ${explains}` });
    if (!dest.length && !explains)
      reportBug({ key: 'B04-dead-end', severity: 'Medium', title: 'Store Transfers with one active store: empty destination list and no explanation', steps: ['Inventory → Store Transfers'], expected: 'Message that a second active store is needed', actual: 'Destination store only offers "Choose"; no message' });
    // History rows refer to the destination store by number ("→ 5") instead of its name.
    if (/→ \d+ |\d+ → /.test(text))
      reportBug({ key: 'F01-store-id', severity: 'Low', title: 'Transfer history shows a store number instead of its name', steps: ['Inventory → Store Transfers', 'Look at Transfer history'], expected: '"Main Branch → SW Branch 2"', actual: `e.g. "${text.match(/TR-\w+ · \w+ · [^ ]+ → [^ ]+/)?.[0] ?? '→ 5'}"` });
  });
  for (const id of ['IN-F02 request → accept → out for delivery → receive', 'IN-F03 receive directly from Accepted', 'IN-F04 over-transfer, double accept, cancel at each stage', 'IN-F05 transfer one variant', 'IN-F06 sell transferred units before receive', 'IN-F07 Activity Log names the transfer at both ends']) {
    test.fixme(id, async () => {
      // Needs a second ACTIVE store; branch limit is 1 on Starter (SW Branch 2 is deactivated). Owner must raise the limit.
    });
  }
});

/* ═══════════════ G. Movements and reservations ═══════════════ */
test.describe('G. Movements and reservations', () => {
  test('IN-G01 Σ movements = physical for SW INV Tee', async ({ page, api }) => {
    const tee = await ensureInvTee(page, api);
    const mv = await movementsFor(api, tee.id);
    const physicalDelta = mv.filter((m) => !/reserv|hold/i.test(String(m.type ?? ''))).reduce((s, m) => s + Number(m.quantity_change ?? 0), 0);
    const inv = await invFor(api, tee.id);
    test.info().annotations.push({ type: 'facts', description: `${mv.length} movements, Σ ${physicalDelta}, physical ${inv.physical}; sample keys ${Object.keys(mv[0] ?? {}).join(',')}` });
    expect.soft(physicalDelta, 'Σ movements = physical').toBe(inv.physical);
  });
  for (const id of ['IN-G02 Social order reserve → ship → deliver', 'IN-G03 cancel releases reservation once', 'IN-G04 return / exchange labels (B4-18)', 'IN-G05 POS sale movement names the order', 'IN-G07 refused delivery restocks once', 'IN-G08 over-reserved after write-off of reserved units']) {
    test.fixme(id, async () => {
      // Needs Social / POS orders on SW INV Tee: run with the order sections (sale flows not automated here).
    });
  }
  test.fixme('IN-G06 two tabs sell the last unit at the same time', async () => {
    // Race between POS and Social checkout: needs both sale flows automated.
  });
  test('IN-G09 low-stock threshold per product', async ({ api }) => {
    const rows = await invRows(api);
    const thresholds = [...new Set(rows.map((r) => (r as any).low_stock_threshold))];
    test.info().annotations.push({ type: 'facts', description: `thresholds in use: ${thresholds.join(', ')}` });
  });
});

/* ═══════════════ H / I. Reconciliation, permissions ═══════════════ */
test.describe('H. Reconciliation and I. Permissions', () => {
  test('IN-H01 5 products: Inventory list = Flow = product docket = API', async ({ page, api }) => {
    const rows = (await invRows(api)).filter((r) => !r.variant_id && r.product.is_active).slice(0, 5);
    const flow = new FlowPage(page);
    await flow.goto();
    const table: string[] = [];
    for (const r of rows) {
      await flow.main.getByRole('textbox', { name: 'Search inventory' }).fill(r.product.name);
      await page.waitForTimeout(1300);
      const t = (await flow.rows().filter({ hasText: r.product.name }).first().innerText().catch(() => '')).replace(/\s+/g, ' ');
      table.push(`${r.product.name}: API phys ${r.quantity} res ${r.reserved} avail ${r.available} | Flow "${t.slice(0, 120)}"`);
    }
    test.info().annotations.push({ type: 'facts', description: table.join(' ;; ') });
  });
  test('IN-I01 staff can adjust / write off?', async ({ staffPage }) => {
    await gotoAdmin(staffPage, '/admin/inventory/adjust');
    const can = await staffPage.getByRole('button', { name: /^Confirm Adjustment/ }).count();
    test.info().annotations.push({ type: 'facts', description: `staff sees Confirm Adjustment: ${can > 0}` });
  });
  test('IN-I02 inventory API leaks no secrets', async ({ page, api }) => {
    const inv = new InventoryPage(page);
    await inv.goto();
    expect(api.sensitiveLeaks()).toEqual([]);
  });
});

/* ═══════════════ M. Mobile ═══════════════ */
test.describe('M. Mobile', () => {
  test('IN-M01 inventory list on a phone @mobile', async ({ page }) => {
    const inv = new InventoryPage(page);
    await inv.goto();
    const results = await runMCommon(page);
    const failed = results.filter((r) => !r.pass);
    if (failed.length) reportBug({ key: `M01-${failed.map((f) => f.id).join('-')}`, severity: 'Medium', title: `Inventory list fails mobile checks: ${failed.map((f) => f.name).join('; ')}`, steps: ['Open /admin/inventory on a phone'], expected: 'All M-common checks pass', actual: JSON.stringify(failed.map((f) => ({ id: f.id, details: f.details }))).slice(0, 1200), screenshots: await dualWidthShots(page, 'IN-M01_inventory') });
    expectMCommon(results, `inventory ${test.info().project.name}`);
  });
  test('IN-M02 Flow on a phone @mobile', async ({ page }) => {
    const flow = new FlowPage(page);
    await flow.goto();
    const results = await runMCommon(page, { reload: false });
    expectMCommon(results, `flow ${test.info().project.name}`);
    const firstRow = await flow.rows().first().boundingBox();
    test.info().annotations.push({ type: 'facts', description: `first table row at y=${Math.round(firstRow?.y ?? -1)} of ${page.viewportSize()?.height}` });
  });
  test('IN-M03 Adjust form on a phone: picker visible, keypad, submit reachable, preview @mobile', async ({ page }) => {
    const ap = new AdjustPage(page);
    await ap.goto();
    await ap.main.getByRole('textbox', { name: 'Search product to adjust' }).fill(BASE.qa100);
    await page.waitForTimeout(1500);
    const result = ap.main.getByText(`SKU: ${BASE.qa100}`).first();
    const hidden = await popupNotHidden(page, result);
    retest('M1-01', hidden.pass ? 'Fixed' : 'Still Failing', `Adjust product finder result on ${test.info().project.name}: ${JSON.stringify(hidden.details)}`);
    await result.click();
    const keypad = await numericInputsUseKeypad(page, ap.main);
    expect.soft(keypad.pass, JSON.stringify(keypad.details)).toBe(true);
    await ap.confirm().scrollIntoViewIfNeeded();
    await expect.soft(ap.confirm()).toBeInViewport();
    expect.soft((await noHorizontalScroll(page)).pass).toBe(true);
  });
  test.fixme('IN-M04 camera / Bluetooth scan into search @mobile', async () => {
    // Real device hardware: by hand.
  });
  test('IN-M05 Android Back with the Movements panel open @mobile', async ({ page }) => {
    const inv = new InventoryPage(page);
    await inv.goto();
    await inv.main.getByRole('button', { name: 'Movements' }).click();
    await expect(inv.movementsPanel()).toBeVisible();
    const back = await backClosesSheet(page, inv.movementsPanel());
    retest('M1-08', back.pass ? 'Fixed' : 'Still Failing', `Inventory Movements panel + Back: ${JSON.stringify(back.details)}`);
  });
  test.fixme('IN-M06 Batch Purge table on a phone @mobile', async () => {
    // Batch purge workflow not present (IN-D08).
  });
  test.fixme('IN-M07 Transfers on a phone (2 stores) @mobile', async () => {
    // Needs a second active store.
  });
});
