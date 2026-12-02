/**
 * 01 · Products — section wise plan/01_products.md (PR-A01 … PR-M10).
 * Live tenant "Arham Apon". Only `SW PROD … <RUN>` records are created,
 * and every one is archived (products) or deleted (categories) in afterAll.
 */
import { test, expect } from '../fixtures/base.ts';
import type { Page } from '@playwright/test';
import { ProductsPage } from '../pages/ProductsPage.ts';
import { CategoriesPage, BarcodesPage } from '../pages/CatalogPages.ts';
import { RUN_ID, FILES, gotoAdmin, mutation, mutationsDuring, visibleErrors } from '../pages/common.ts';
import { PRODUCT_WRITE } from '../pages/ProductsPage.ts';
import { ApiAudit, parseMoney } from '../helpers/api-audit.ts';
import { reportBug, retest, dataCreated, dualWidthShots } from '../helpers/report.ts';
import { record, find, rename, forget, markSectionRan } from '../helpers/registry.ts';
import { auditCsv, captureDownload } from '../helpers/export-audit.ts';
import {
  runMCommon, expectMCommon, backClosesSheet, numericInputsUseKeypad, noHorizontalScroll,
  rotationKeepsState, tapTargetsNotOccluded, dialogsFit,
} from '../helpers/m-common.ts';

/* ── Baseline (never modified) ───────────────────── */
const BASELINE = {
  variantTee: 'QA Variant Tee',
  simpleImg: 'QA Simple Img',
  simpleImgSku: 'QA-SIMPLE-1',
  testProduct1: 'Test Product-1',
  testProduct1Barcode: '213293259830',
  wholeHigh: 'OV Whole High',
  inactive: 'ZZ Inactive Tee',
  category1: 'category 1',
};

/* ── Run registry (on disk: survives worker restarts; cleaned in globalTeardown) ── */
const SECTION = '01_products';
type Created = { kind: 'product' | 'category'; id?: number; name: string; role?: string };
const P = (label: string, project: string) => `SW PROD ${label} ${RUN_ID}${project === 'D1' ? '' : ' ' + project}`;
const remember = (c: Created) =>
  record({ section: SECTION, kind: c.kind, id: c.id, name: c.name, project: test.info().project.name, meta: c.role ? { role: c.role } : undefined });
const byRole = (role: string) => find(SECTION, 'product', (e) => e.meta?.role === role);
const byName = (kind: Created['kind'], name: string) => find(SECTION, kind, (e) => e.name === name);
const idFrom = (json: any): number | undefined => json?.data?.id ?? json?.data?.product?.id ?? json?.id;

type ApiProduct = {
  id: number; name: string; is_active: boolean; retail_price: string; wholesale_price: string; cost_price: string | null;
  sku: string | null; barcode: string | null; category_id: number; available_stock: number; brand: string | null;
  product_variants?: { id: number; sku: string | null; barcode: string | null; retail_price: string; cost_price: string | null; attribute_values: string[]; available_stock: number }[];
  primary_category?: { name: string };
};

async function findProducts(api: ApiAudit, search: string): Promise<ApiProduct[]> {
  const r = await api.get<{ data: ApiProduct[] }>(`/admin/products?include_inactive=1&page=1&per_page=100&search=${encodeURIComponent(search)}`);
  return (r.json?.data ?? []).filter((p) => p.name.includes(search) || search.length < 3);
}
async function productById(api: ApiAudit, id: number | string): Promise<ApiProduct | undefined> {
  return (await api.get<{ data: ApiProduct }>(`/admin/products/${id}`)).json?.data;
}
async function activeProductsUsage(api: ApiAudit): Promise<number> {
  const r = await api.get<any>('/admin/plan-usage');
  return r.json?.data?.entitlements?.find((e: any) => e.code === 'products.active')?.used;
}

/** Creates a single SW product through the UI and registers it for cleanup. */
async function createSingle(page: Page, api: ApiAudit, p: Parameters<ProductsPage['fillSingle']>[0], role?: string) {
  const pp = new ProductsPage(page);
  await pp.goto();
  await pp.openAdd();
  await pp.fillSingle(p);
  const write = await pp.submit();
  let id = idFrom(write?.json);
  if (write && write.status < 300 && !id) id = (await findProducts(api, p.name))[0]?.id;
  if (write && write.status < 300) remember({ kind: 'product', id, name: p.name, role });
  return { write, id, pp };
}

test.beforeAll(({}, info) => markSectionRan(SECTION, info.project.name));

/* ═══════════════ A. Products list ═══════════════ */
test.describe('A. Products list', () => {
  test('PR-A01 counts agree across list, Plan & Usage and Barcodes @primary', async ({ page, api }) => {
    const pp = new ProductsPage(page);
    const list = await api.during<any>('/admin/products', () => pp.goto());
    const subtitle = await pp.subtitleCount();
    const footer = await pp.footerTotal();
    const apiTotal = list.json?.meta?.total;
    const usageActive = await activeProductsUsage(api);
    const all = await findProducts(api, '');
    const activeCount = (await api.get<any>('/admin/products?page=1&per_page=1')).json?.meta?.total;
    const bp = new BarcodesPage(page);
    await bp.goto();
    const tiles = await bp.tiles();
    const facts = { subtitle, footer, apiTotalInclInactive: apiTotal, apiActiveOnly: activeCount, planUsageActive: usageActive, barcodesTotalSkus: tiles.total, listedRows: all.length };
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(facts) });
    expect.soft(subtitle, 'subtitle = all products incl. archived').toBe(apiTotal ?? all.length);
    expect.soft(footer, 'footer = subtitle').toBe(subtitle);
    if (usageActive !== activeCount) {
      reportBug({
        key: 'A01-active-count', severity: 'Medium',
        title: 'Plan & Usage "Active products" does not match the number of active products',
        steps: ['Open /admin/products (Active chip / API without include_inactive)', 'Open Plan & Usage → Active Products'],
        expected: 'Same number, or a label explaining what Plan & Usage counts',
        actual: `Active products in catalog ${activeCount}, Plan & Usage used ${usageActive}`,
        apiProof: facts,
      });
    }
    expect.soft(usageActive, 'Plan & Usage active = active catalog').toBe(activeCount);
  });

  test('PR-A02 chips show only matching products', async ({ page }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.chip('Active');
    const active = await pp.rowTexts();
    const archivedInActive = active.filter((t) => /\bArchived\b|\bInactive\b/.test(t));
    expect.soft(archivedInActive, 'Active chip must not list archived/inactive rows').toEqual([]);
    await pp.chip('Low stock');
    const low = await pp.rowTexts();
    const notLow = low.filter((t) => !/Low/.test(t));
    if (notLow.length) test.info().annotations.push({ type: 'facts', description: `Low stock chip rows without "Low": ${notLow.map((t) => t.slice(0, 80)).join(' || ')}` });
    expect.soft(notLow, 'Low stock chip rows all show "Low"').toEqual([]);
    await pp.chip('Out of stock');
    const out = await pp.rowTexts();
    expect.soft(out.filter((t) => !/\bOut\b/.test(t)), 'Out of stock chip rows all show "Out"').toEqual([]);
    test.info().annotations.push({ type: 'facts', description: `Active ${active.length}, Low ${low.length}, Out ${out.length}` });
  });

  test('PR-A03 search: name, SKU, barcode, wildcards, hostile text, spaces', async ({ page, api }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    const total = await pp.footerTotal();
    const check = async (q: string) => { await pp.doSearch(q); return pp.rowTexts(); };

    expect.soft((await check('QA Variant')).some((t) => t.includes(BASELINE.variantTee)), 'partial name').toBe(true);
    expect.soft((await check(BASELINE.simpleImgSku)).some((t) => t.includes(BASELINE.simpleImg)), 'SKU').toBe(true);
    const trimmed = await check('QA Variant Tee');
    const spaced = await check('  QA Variant Tee  ');
    expect.soft(spaced.length, 'leading/trailing spaces ignored').toBe(trimmed.length);

    const byBarcode = await check(BASELINE.testProduct1Barcode);
    if (!byBarcode.some((t) => t.includes(BASELINE.testProduct1))) {
      reportBug({
        key: 'A03-barcode-search', severity: 'Medium', title: 'Products search does not find a product by its barcode',
        steps: ['Open /admin/products', `Search "${BASELINE.testProduct1Barcode}" (barcode of Test Product-1)`],
        expected: 'Test Product-1 is listed', actual: `${byBarcode.length} rows, Test Product-1 not among them`,
      });
    }
    expect.soft(byBarcode.some((t) => t.includes(BASELINE.testProduct1)), 'barcode searchable').toBe(true);

    for (const w of ['%', '_']) {
      const rows = await check(w);
      const server = (await api.get<any>(`/admin/products?include_inactive=1&page=1&per_page=1&search=${encodeURIComponent(w)}`)).json?.meta?.total;
      if (rows.length >= total || server >= total)
        reportBug({
          key: `A03-wildcard-${w}`, severity: 'Low', title: `Products search treats "${w}" as a wildcard and lists every product`,
          steps: ['Open /admin/products', `Search "${w}"`],
          expected: 'Only products whose name / SKU contains the character', actual: `${rows.length} rows on screen; API search total ${server} of ${total}`,
          apiProof: { request: `GET /api/v1/admin/products?search=${encodeURIComponent(w)}`, total: server, allProducts: total },
        });
      expect.soft(rows.length, `"${w}" must be literal, not a wildcard listing everything`).toBeLessThan(total);
    }
    await pp.doSearch('<b>x</b>');
    expect.soft(await pp.main.locator('table b').count(), '<b> rendered as text, not HTML').toBe(0);
    await pp.doSearch('x'.repeat(200));
    await expect(pp.main).toBeVisible();
  });

  test('PR-A04 sortable columns sort numerically', async ({ page }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    const headers = ['Product', 'Price', 'Available Stock', 'Status'];
    const sortable: string[] = [];
    for (const h of headers) {
      const header = pp.main.getByRole('columnheader', { name: h, exact: true });
      const hasControl = (await header.locator('button, [aria-sort]').count()) > 0 || (await header.getAttribute('aria-sort')) !== null;
      if (!hasControl) continue;
      sortable.push(h);
      await header.click();
      await page.waitForTimeout(800);
      if (h === 'Price') {
        const prices = (await pp.rows.locator('td').nth(3).allInnerTexts()).map((t) => parseMoney(t.split(/[–\s]/)[0]));
        const asc = [...prices].sort((a, b) => a - b);
        const desc = [...asc].reverse();
        expect.soft(JSON.stringify(prices) === JSON.stringify(asc) || JSON.stringify(prices) === JSON.stringify(desc), 'numeric price sort').toBe(true);
      }
    }
    test.info().annotations.push({ type: 'facts', description: `sortable columns: ${sortable.join(', ') || 'none'}` });
    test.skip(sortable.length === 0, 'No sortable column headers on the products table (nothing to sort).');
  });

  test('PR-A05 rows per page, pager and search reset to page 1', async ({ page }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    const total = await pp.footerTotal();
    await pp.main.getByRole('combobox', { name: 'Rows:' }).selectOption('20');
    await pp.waitForList();
    expect.soft(await pp.rows.count()).toBe(Math.min(20, total));
    test.skip(total <= 20, `Only ${total} products: one page at 20 rows`);
    const page1 = await pp.rowTexts();
    await pp.main.getByRole('button', { name: 'Next page' }).click();
    await pp.waitForList();
    const page2 = await pp.rowTexts();
    expect.soft(page1.filter((r) => page2.includes(r)), 'no duplicates across pages').toEqual([]);
    expect.soft(page1.length + page2.length, 'no skips').toBe(Math.min(total, 40));
    await pp.doSearch('QA');
    const footer = (await pp.main.getByText(/records · Page/).first().locator('xpath=..').innerText()).replace(/\s+/g, ' ');
    expect.soft(footer, 'search resets to page 1').toMatch(/Page 1 of/);
    expect.soft(await pp.rows.count(), 'search on page 2 is not empty').toBeGreaterThan(0);
  });

  test('PR-A06 density and column choice survive reload', async ({ page }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.main.getByRole('button', { name: 'Choose columns' }).click();
    const box = page.getByRole('checkbox', { name: 'Category / Brand' });
    await box.uncheck();
    await page.keyboard.press('Escape');
    await expect(pp.main.getByRole('columnheader', { name: 'Category / Brand' })).toHaveCount(0);
    await pp.goto();
    const kept = (await pp.main.getByRole('columnheader', { name: 'Category / Brand' }).count()) === 0;
    // restore
    if (kept) {
      await pp.main.getByRole('button', { name: 'Choose columns' }).click();
      await page.getByRole('checkbox', { name: 'Category / Brand' }).check();
      await page.keyboard.press('Escape');
    }
    if (!kept)
      reportBug({
        key: 'A06-columns-not-stored', severity: 'Low', title: 'Products "Choose columns" choice is forgotten after reload',
        steps: ['Products → Choose columns → untick "Category / Brand"', 'Reload'],
        expected: 'Column stays hidden', actual: 'Column is shown again',
      });
    expect.soft(kept, 'column choice stored').toBe(true);
  });

  test('PR-A07 bulk actions apply only to selected SW rows', async ({ page, api, health }) => {
    const name = P('Bulk', 'D1');
    const { id } = await createSingle(page, api, { name, category: BASELINE.category1, retail: '120', cost: '60' });
    test.skip(!id, 'SW product could not be created');
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.doSearch(name);
    await pp.row(name).getByRole('checkbox').check();
    await expect(pp.bulkBar).toContainText('1 selected');
    const actions = await pp.bulkBar.getByRole('button').allInnerTexts();
    test.info().annotations.push({ type: 'facts', description: `bulk actions: ${actions.join(', ')}` });
    const before = (await findProducts(api, '')).filter((p) => p.is_active).length;
    const write = await mutation(page, /\/admin\/products/, () => pp.bulkBar.getByRole('button', { name: 'Archive' }).click());
    await page.waitForTimeout(1500);
    const confirmVisible = await page.getByRole('alertdialog').isVisible().catch(() => false);
    if (confirmVisible) await page.getByRole('alertdialog').getByRole('button', { name: /archive|confirm|yes/i }).first().click();
    await page.waitForTimeout(1500);
    const after = (await findProducts(api, '')).filter((p) => p.is_active).length;
    const mine = await productById(api, id!);
    expect.soft(mine?.is_active, 'selected SW product archived').toBe(false);
    expect.soft(before - after, 'only one product archived').toBe(1);
    const askedFirst = confirmVisible || health.dialogs.length > 0 || write === null;
    if (!askedFirst)
      reportBug({
        key: 'A07-bulk-no-confirm', severity: 'Low', title: 'Bulk "Archive" runs immediately without a confirmation',
        steps: ['Products → tick one SW row', 'Bulk actions → Archive'],
        expected: 'Confirmation before archiving', actual: 'Archived straight away', apiProof: write,
      });
    dataCreated(name, mine?.is_active === false, 'archived by the bulk action');
  });

  test('PR-A08 Export CSV: rows, filters, BOM, Bangla, leading zeros, formula escaping @primary', async ({ page, api }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    const total = await pp.footerTotal();
    const file = await captureDownload(page, () => pp.main.getByRole('button', { name: 'Export CSV' }).click(), `products_all_${test.info().project.name}`);
    const a = auditCsv(file);
    test.info().annotations.push({ type: 'facts', description: `export ${a.rows.length} rows, header: ${a.header.join(' | ')}` });
    if (a.rows.length !== total)
      reportBug({ key: 'A08-export-page-only', severity: 'Medium', title: 'Products Export CSV contains only the current page (30 rows), not every product', steps: ['Products (All, more than 30 products)', 'Export CSV'], expected: `${total} rows`, actual: `${a.rows.length} rows` });
    expect.soft(a.rows.length, 'CSV rows = products listed').toBe(total);
    expect.soft(a.hasBom, 'UTF-8 BOM so Excel shows Bangla').toBe(true);
    expect.soft(a.mojibake, 'no mojibake').toBe(false);
    expect.soft(a.unescapedFormulaCells, 'cells starting with = + - @ are escaped').toEqual([]);
    const all = await findProducts(api, '');
    const zeroCodes = all.flatMap((p) => [p.sku, p.barcode]).filter((c): c is string => !!c && c.startsWith('0'));
    const csvText = a.rows.flat();
    expect.soft(zeroCodes.filter((c) => !csvText.includes(c)), 'leading-zero SKUs/barcodes kept').toEqual([]);
    if (!a.hasBom)
      reportBug({
        key: 'A08-no-bom', severity: 'Low', title: 'Products CSV export has no UTF-8 BOM (Bangla shows as garbage in Excel)',
        steps: ['Products → Export CSV', 'Open the file in Excel'], expected: 'File starts with a UTF-8 BOM', actual: 'No BOM',
      });

    await pp.chip('Active');
    const activeTotal = await pp.footerTotal();
    const f2 = await captureDownload(page, () => pp.main.getByRole('button', { name: 'Export CSV' }).click(), `products_active_${test.info().project.name}`);
    const a2 = auditCsv(f2);
    if (a2.rows.length !== activeTotal)
      reportBug({
        key: 'A08-export-ignores-filter', severity: 'Medium', title: 'Products CSV export ignores the selected chip filter',
        steps: ['Products → chip "Active"', 'Export CSV'],
        expected: `${activeTotal} rows (the filtered list)`, actual: `${a2.rows.length} rows`,
      });
    expect.soft(a2.rows.length, 'export respects the Active chip').toBe(activeTotal);
  });

  test('PR-A09 variant row: price range and stock = sum of variants', async ({ page, api }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.doSearch(BASELINE.variantTee);
    const rowText = (await pp.row(BASELINE.variantTee).innerText()).replace(/\s+/g, ' ');
    const prod = (await findProducts(api, BASELINE.variantTee))[0];
    const full = await productById(api, prod.id);
    const vs = full?.product_variants ?? [];
    const prices = vs.map((v) => Number(v.retail_price));
    const min = Math.min(...prices), max = Math.max(...prices);
    const sum = vs.reduce((s, v) => s + (v.available_stock ?? 0), 0);
    const shownStock = Number((await pp.row(BASELINE.variantTee).locator('td').nth(4).innerText()).match(/\d+/)?.[0]);
    if (min !== max) expect.soft(rowText, 'price range shown').toMatch(new RegExp(`৳${min}\\s*–\\s*৳${max}`));
    expect.soft(rowText, 'no ৳0 for a variant product (T3-05)').not.toMatch(/৳0(\s|$)/);
    expect.soft(shownStock, 'stock = sum of variants').toBe(sum);
    retest('T3-05', /৳0(\s|$)/.test(rowText) ? 'Still Failing' : 'Fixed', `list row: "${rowText.slice(0, 90)}"; exchange list not checked here`);
  });

  test('PR-A10 archived product labelled and excluded from Active', async ({ page }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.doSearch(BASELINE.inactive);
    const row = pp.row(BASELINE.inactive);
    test.skip((await row.count()) === 0, `${BASELINE.inactive} not in the list`);
    await expect.soft(row).toContainText(/Archived|Inactive/);
    await pp.chip('Active');
    expect.soft(await pp.row(BASELINE.inactive).count(), 'not in Active chip').toBe(0);
    test.info().annotations.push({ type: 'facts', description: 'POS / Social / PO finder exclusion is checked in their own sections' });
  });

  test('PR-A11 row → product details → Back keeps filter and search', async ({ page }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.chip('Active');
    await pp.doSearch('QA');
    const urlBefore = page.url();
    await pp.rowAction(BASELINE.variantTee, 'View details');
    await expect(pp.docket).toBeVisible();
    const docketText = (await pp.docket.innerText()).replace(/\s+/g, ' ');
    if (/Simple Product/i.test(docketText) && /variants|Configurable/i.test(docketText))
      reportBug({
        key: 'A11-docket-type', severity: 'Low', title: 'Product Docket header says "Simple Product" for a product with variants',
        steps: ['Products → QA Variant Tee → ⋯ → View details'],
        expected: 'Header shows the same type as the body ("Configurable / 4 variations")',
        actual: 'Header: "Simple Product · Active in catalog"; body: "Configurable (4 variations)"',
        screenshots: await dualWidthShots(page, 'PR-A11_docket_type'),
      });
    const opened = page.url();
    if (opened !== urlBefore) {
      await page.goBack();
      await pp.waitForList();
    } else {
      await pp.closeDocket();
    }
    expect.soft(await pp.search.inputValue(), 'search kept').toBe('QA');
    const chipState = await pp.chips.getByRole('button', { name: 'Active', exact: true }).evaluate((el) =>
      ['aria-pressed', 'aria-selected', 'data-state', 'data-active', 'class'].map((a) => el.getAttribute(a) ?? '').join(' '));
    expect.soft(chipState, 'Active chip still selected').toMatch(/true|active|on|selected/i);
  });
});

/* ═══════════════ B. Add product: Single ═══════════════ */
test.describe('B. Add product: Single', () => {
  test('PR-B01 Add Product button, + New menu and ?add=1 open the same form', async ({ page }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.openAdd();
    await expect(pp.field.name()).toHaveValue('');
    await pp.closeDrawer();

    await page.getByRole('button', { name: 'New', exact: true }).click();
    await page.getByRole('menuitem', { name: 'New Product' }).click();
    const viaMenu = await pp.drawer.isVisible({ timeout: 5000 }).catch(() => false) || (await pp.drawer.waitFor({ timeout: 5000 }).then(() => true).catch(() => false));
    expect.soft(viaMenu, '+ New > New Product opens the form').toBe(true);
    await pp.closeDrawer();

    await pp.goto('?add=1');
    const viaQuery = await pp.drawer.waitFor({ timeout: 5000 }).then(() => true).catch(() => false);
    retest('B1-05', viaQuery && viaMenu ? 'Fixed' : 'Still Failing', `menu opens form: ${viaMenu}; ?add=1 opens form: ${viaQuery}`);
    expect.soft(viaQuery, '?add=1 opens the form').toBe(true);
  });

  test('PR-B02 create P1 SW PROD Simple and find it everywhere @primary', async ({ page, api }) => {
    const proj = test.info().project.name;
    const name = P('Simple', proj);
    const usageBefore = await (async () => { await gotoAdmin(page, '/admin'); return activeProductsUsage(api); })();
    const { write, id } = await createSingle(page, api, { name, category: BASELINE.category1, retail: '499', wholesale: '450', cost: '300', brand: 'SW Brand টি' }, `P1-${proj}`);
    expect(write?.status, `create returned ${write?.status}: ${JSON.stringify(write?.json)?.slice(0, 200)}`).toBeLessThan(300);
    const prod = await productById(api, id!);
    expect.soft(prod?.name).toBe(name);
    expect.soft(Number(prod?.retail_price)).toBe(499);
    expect.soft(Number(prod?.wholesale_price)).toBe(450);
    expect.soft(Number(prod?.cost_price)).toBe(300);
    expect.soft(prod?.primary_category?.name).toBe(BASELINE.category1);

    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.doSearch(name);
    await expect.soft(pp.row(name)).toContainText('৳499');
    const rowText = await pp.row(name).innerText();
    if (!rowText.includes('SW Brand'))
      reportBug({
        key: 'B13-brand-hidden', severity: 'Low', title: 'Brand is saved but not shown in the Products "Category / Brand" column',
        steps: ['Add Product with Brand "SW Brand টি"', 'Find it in the Products list'],
        expected: 'Category / Brand shows "category 1 / SW Brand টি"', actual: `Row: "${rowText.replace(/\s+/g, ' ').slice(0, 120)}"; API brand "${prod?.brand}"`,
        apiProof: { id, brand: prod?.brand },
      });
    expect.soft(rowText, 'brand shown in list').toContain('SW Brand');

    const bp = new BarcodesPage(page);
    await bp.goto();
    await bp.search(name);
    expect.soft(await bp.rows().filter({ hasText: name }).count(), 'listed in Barcodes').toBeGreaterThan(0);

    const usageAfter = await activeProductsUsage(api);
    expect.soft(usageAfter - usageBefore, 'Plan & Usage active products +1').toBe(1);

    await gotoAdmin(page, '/admin/activity');
    await page.waitForTimeout(2500);
    const logged = await page.getByText(name).first().isVisible().catch(() => false);
    retest('P5-03', logged ? 'Fixed' : 'Still Failing', `"Created product ${name}" ${logged ? 'shown' : 'not shown'} in Activity Log`);
    dataCreated(name, false, `id ${id}`);
  });

  test('PR-B03 required fields refused next to the field', async ({ page }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    const cases: [string, Parameters<ProductsPage['fillSingle']>[0]][] = [
      ['empty name', { name: '', category: BASELINE.category1, retail: '100' }],
      ['spaces-only name', { name: '   ', category: BASELINE.category1, retail: '100' }],
      ['no category', { name: P('NoCat', 'D1'), retail: '100' }],
      ['retail empty', { name: P('NoRetail', 'D1'), category: BASELINE.category1, retail: '' }],
    ];
    for (const [label, data] of cases) {
      await pp.openAdd();
      await pp.fillSingle(data);
      const write = await pp.submit();
      const saved = !!write && write.status < 300;
      if (saved) {
        remember({ kind: 'product', id: idFrom(write!.json), name: data.name || '(blank)' });
        reportBug({
          key: `B03-${label}`, severity: 'High', title: `Product saved with ${label}`,
          steps: ['Products → Add Product', `Leave ${label}`, 'Create Product'], expected: 'Refused next to the field', actual: `Saved (HTTP ${write!.status})`, apiProof: write!.json,
        });
      }
      expect.soft(saved, `${label} must be refused`).toBe(false);
      await pp.closeDrawer();
    }
  });

  test('PR-B04 retail price validation', async ({ page, api }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    const results: Record<string, string> = {};
    for (const value of ['-1', '0', '499.999', '1e3', '99999999999', '100000000000000000']) {
      await pp.openAdd();
      const name = P(`Price ${value}`, 'D1');
      await pp.fillSingle({ name, category: BASELINE.category1 });
      await pp.field.retail().fill(value).catch(() => {});
      const write = await pp.submit();
      const errs = (await visibleErrors(page)).join(' | ');
      results[value] = write ? `HTTP ${write.status}` : 'blocked in form';
      if (write && write.status < 300) {
        const id = idFrom(write.json);
        remember({ kind: 'product', id, name });
        const stored = id ? (await productById(api, id))?.retail_price : undefined;
        results[value] += ` stored=${stored}`;
        if (value === '-1') reportBug({ key: 'B04-negative', severity: 'High', title: 'Negative retail price accepted', steps: ['Add Product', 'Retail -1', 'Create'], expected: 'Refused', actual: `Saved, stored ${stored}` });
        if (value === '1e3') reportBug({ key: 'B04-1e3', severity: 'Low', title: 'Retail price "1e3" silently stored as 1,000', steps: ['Add Product', 'Retail price 1e3', 'Create'], expected: 'Refused, or shown as 1000 before saving', actual: `Saved, stored ${stored}` });
        if (value === '499.999' && stored && stored !== '500.00' && stored !== '499.99' && stored !== '499.999') results[value] += ' (unexpected rounding)';
      }
      if (write && write.status >= 500) reportBug({ key: `B04-500-${value}`, severity: 'Medium', title: `Retail price ${value} causes HTTP ${write.status}`, steps: ['Add Product', `Retail ${value}`, 'Create'], expected: 'Clear validation message', actual: `HTTP ${write.status}; on screen: ${errs}`, apiProof: write.json });
      if (/SQLSTATE|SQL|Numeric value out of range/i.test(errs)) reportBug({ key: 'B04-sql-text', severity: 'Medium', title: 'Raw SQL error shown for a huge price', steps: ['Add Product', `Retail ${value}`, 'Create'], expected: 'Friendly message', actual: errs });
      if (value === '0') retest('BUG-024', write && write.status < 300 && !/zero|0|free/i.test(errs) ? 'Still Failing' : 'Fixed', `৳0 product: ${results[value]}; message: ${errs || 'none'}`);
      await pp.closeDrawer();
    }
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(results) });
    expect.soft(results['-1'], 'negative refused').not.toMatch(/HTTP 2/);
    expect.soft(results['100000000000000000'], 'huge value refused cleanly').not.toMatch(/HTTP 5/);
  });

  test('PR-B05 wholesale > retail and cost > retail are warned', async ({ page, api }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.openAdd();
    const name = P('WS High', 'D1');
    await pp.fillSingle({ name, category: BASELINE.category1, retail: '100', wholesale: '500', cost: '400' });
    const errs = (await visibleErrors(pp.drawer)).join(' | ');
    const write = await pp.submit();
    const saved = !!write && write.status < 300;
    if (saved) remember({ kind: 'product', id: idFrom(write!.json), name });
    retest('P5-07', saved && !/wholesale|margin|cost/i.test(errs) ? 'Still Failing' : 'Fixed', `WS ৳500 / retail ৳100 / cost ৳400 → ${saved ? 'saved' : 'refused'}; warning: ${errs || 'none'}`);
    await pp.closeDrawer();
  });

  test('PR-B06 duplicate SKU / barcode / SKU-as-barcode refused', async ({ page }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    const cases: [string, Parameters<ProductsPage['fillSingle']>[0], string?][] = [
      ['duplicate SKU', { name: P('DupSku', 'D1'), category: BASELINE.category1, retail: '100', sku: BASELINE.simpleImgSku }],
      ['duplicate barcode', { name: P('DupBc', 'D1'), category: BASELINE.category1, retail: '100', barcode: BASELINE.testProduct1Barcode }],
      ['barcode = another SKU', { name: P('BcIsSku', 'D1'), category: BASELINE.category1, retail: '100', barcode: BASELINE.simpleImgSku }, 'T3-03'],
    ];
    for (const [label, data, known] of cases) {
      await pp.openAdd();
      await pp.fillSingle(data);
      const write = await pp.submit();
      const saved = !!write && write.status < 300;
      const msg = (await visibleErrors(page)).join(' | ');
      if (saved) remember({ kind: 'product', id: idFrom(write!.json), name: data.name });
      if (known) retest(known, saved ? 'Still Failing' : 'Fixed', `${label}: ${saved ? 'saved' : `refused (${msg || write?.status})`}`);
      else {
        if (saved) reportBug({ key: `B06-${label}`, severity: 'High', title: `Product saved with a ${label}`, steps: ['Add Product', label, 'Create'], expected: 'Refused with a clear message', actual: 'Saved: two products scan to the same code', apiProof: write!.json });
        if (write && write.status >= 500) reportBug({ key: `B06-500-${label}`, severity: 'Medium', title: `${label} returns HTTP ${write.status} instead of a message`, steps: ['Add Product', label, 'Create'], expected: 'Clear message', actual: `HTTP ${write.status}` });
        expect.soft(saved, `${label} refused`).toBe(false);
      }
      await pp.closeDrawer();
    }
  });

  test('PR-B07 hostile name (Bangla, quotes, &, <b>, emoji) saved and shown as text', async ({ page, api }) => {
    const name = `SW PROD টি-শার্ট "Pro" & <b>x</b> 👕 ${RUN_ID}`;
    const { write, id } = await createSingle(page, api, { name, category: BASELINE.category1, retail: '1250' });
    expect(write?.status).toBeLessThan(300);
    const stored = (await productById(api, id!))?.name;
    expect.soft(stored, 'stored as typed').toBe(name);
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.doSearch('SW PROD টি-শার্ট');
    expect.soft(await pp.main.locator('table b').count(), 'no HTML rendered').toBe(0);
    await expect.soft(pp.main.getByText(name).first()).toBeVisible();
    const long = P('L'.repeat(240), 'D1').slice(0, 255);
    const r = await createSingle(page, api, { name: long, category: BASELINE.category1, retail: '10' });
    test.info().annotations.push({ type: 'facts', description: `255-char name → ${r.write?.status}` });
    const huge = P('X'.repeat(1000), 'D1');
    await pp.goto();
    await pp.openAdd();
    await pp.fillSingle({ name: huge, category: BASELINE.category1, retail: '10' });
    const w = await pp.submit();
    if (w && w.status < 300) remember({ kind: 'product', id: idFrom(w.json), name: huge });
    if (w && w.status >= 500) reportBug({ key: 'B07-1000', severity: 'Low', title: '1,000-character product name returns HTTP 500', steps: ['Add Product', 'Name of 1,000 characters', 'Create'], expected: 'Length message', actual: `HTTP ${w.status}` });
    await pp.closeDrawer();
    dataCreated(name, false, `id ${id}`);
  });

  test('PR-B08 double / triple click Create makes one product', async ({ page, api }) => {
    const name = P('DoubleClick', 'D1');
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.openAdd();
    await pp.fillSingle({ name, category: BASELINE.category1, retail: '111' });
    const writes = await mutationsDuring(page, /\/admin\/products$/, async () => {
      await pp.submitButton().click({ clickCount: 3, delay: 30 }).catch(() => {});
    });
    const found = await findProducts(api, name);
    found.forEach((p) => remember({ kind: 'product', id: p.id, name: p.name }));
    if (found.length > 1) reportBug({ key: 'B08-duplicates', severity: 'High', title: 'Triple-clicking "Create Product" creates duplicate products', steps: ['Add Product', 'Fill valid data', 'Triple-click Create Product'], expected: 'One product', actual: `${found.length} products, ${writes.length} POSTs`, apiProof: found.map((f) => f.id) });
    expect(found.length).toBe(1);
  });

  test('PR-B09 Close / Escape with typed data: no ghost product, next form empty', async ({ page, api }) => {
    const name = P('Ghost', 'D1');
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.openAdd();
    await pp.fillSingle({ name, category: BASELINE.category1, retail: '77' });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    await pp.closeDrawer();
    await pp.openAdd();
    expect.soft(await pp.field.name().inputValue(), 'next open is empty').toBe('');
    expect.soft(await pp.field.retail().inputValue(), 'old price does not leak').toBe('');
    await pp.closeDrawer();
    expect((await findProducts(api, name)).length, 'no ghost product').toBe(0);
  });

  test('PR-B10 image uploads: valid, fake, SVG with script, PDF', async ({ page }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.openAdd();
    const input = pp.field.fileInput();
    test.skip((await input.count()) === 0, 'No file input in the drawer');
    const count = async () => Number((await pp.drawer.getByText(/Visual Assets & Media \(\d+\)/).innerText()).match(/\((\d+)\)/)![1]);
    // Images are cropped/compressed in the browser first, so wait for the counter to settle.
    const settle = async (prev: number) => { await expect.poll(count, { timeout: 10_000 }).not.toBe(prev).catch(() => {}); await page.waitForTimeout(800); return count(); };
    await input.setInputFiles(FILES.png);
    const afterPng = await settle(0);
    expect.soft(afterPng, 'valid PNG added').toBe(1);
    for (const f of [FILES.fakeJpg, FILES.svgScript, FILES.pdf]) {
      const before = await count();
      await input.setInputFiles(f).catch(() => {});
      const after = await settle(before);
      const msg = (await visibleErrors(page)).join(' | ');
      if (after > before) reportBug({ key: `B10-${f.name}`, severity: f === FILES.svgScript ? 'High' : 'Medium', title: `Invalid image "${f.name}" accepted in product images`, steps: ['Add Product', `Choose Images → ${f.name}`], expected: 'Refused with a message', actual: `Image count ${before} → ${after}` });
      else expect.soft(msg.length, `${f.name}: refusal message shown`).toBeGreaterThan(0);
    }
    expect.soft(await page.evaluate(() => (window as any).__SW_SVG_XSS), 'SVG script never ran').toBeUndefined();
    await pp.closeDrawer();
  });

  test.fixme('PR-B11 reorder / delete images, set main image', async () => {
    // Needs drag-and-drop on uploaded images of a saved product; do by hand (P2).
  });

  test('PR-B12 inactive product (P3) not counted as active', async ({ page, api }) => {
    const name = P('Inactive', 'D1');
    const usageBefore = await (async () => { await gotoAdmin(page, '/admin'); return activeProductsUsage(api); })();
    const { write, id } = await createSingle(page, api, { name, category: BASELINE.category1, retail: '250', active: false });
    expect(write?.status).toBeLessThan(300);
    expect.soft((await productById(api, id!))?.is_active, 'saved inactive').toBe(false);
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.chip('Active');
    await pp.doSearch(name);
    expect.soft(await pp.row(name).count(), 'not in Active chip').toBe(0);
    expect.soft((await activeProductsUsage(api)) - usageBefore, 'not counted in Active products').toBe(0);
    dataCreated(name, false, `id ${id}`);
  });

  test('PR-B13 brand: long text and Bangla saved and shown', async ({ page, api }) => {
    const name = P('Brand', 'D1');
    const brand = 'SW ব্র্যান্ড ' + 'B'.repeat(80);
    const { id } = await createSingle(page, api, { name, category: BASELINE.category1, retail: '130', brand });
    const stored = (await productById(api, id!))?.brand;
    expect.soft(stored).toBe(brand);
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.doSearch(name);
    const rowText = await pp.row(name).innerText();
    if (!rowText.includes('SW ব্র্যান্ড'))
      reportBug({
        key: 'B13-brand-hidden', severity: 'Low', title: 'Brand is saved but not shown in the Products "Category / Brand" column',
        steps: ['Add Product with a Brand', 'Find it in the Products list'], expected: 'Brand shown next to the category', actual: 'Only the category is shown',
        apiProof: { id, brand: stored },
      });
    expect.soft(rowText, 'brand shown').toContain('SW ব্র্যান্ড');
  });
});

/* ═══════════════ C. With Variations ═══════════════ */
test.describe('C. Add product: With Variations', () => {
  test('PR-C01 S/M/L × Black/White generates 6 rows', async ({ page }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.openAdd();
    await pp.variations();
    await pp.generate('S, M, L', 'Black, White');
    const v = await pp.variantValues();
    expect(v.length).toBe(6);
    const combos = new Set(v.map((r) => `${r.size}/${r.colour}`));
    expect.soft(combos.size, 'combinations unique').toBe(6);
    await pp.closeDrawer();
  });

  test('PR-C02 duplicate and blank values are merged', async ({ page }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.openAdd();
    await pp.variations();
    await pp.generate('S, s,  S , ,', 'Black');
    const n = await pp.variantRows().count();
    if (n > 1) reportBug({ key: 'C02-dupes', severity: 'Medium', title: 'Variation builder keeps duplicate size values (S, s, " S ")', steps: ['Add Product → With Variations', 'Size values "S, s,  S , ,", Color "Black"', 'Generate combinations'], expected: '1 row (values merged, blank ignored)', actual: `${n} rows` });
    expect.soft(n).toBe(1);
    await pp.closeDrawer();
  });

  test('PR-C03 defaults fill only blank fields; exception kept; SKUs unique', async ({ page }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.openAdd();
    await pp.variations();
    await pp.generate('S, M, L', 'Black, White');
    await pp.defaults({ retail: '599', wholesale: '520', cost: '350', skuPrefix: `SWPV${RUN_ID}-` });
    const rows = pp.variantRows();
    const lw = (await pp.variantValues()).findIndex((r) => r.size === 'L' && r.colour === 'White');
    expect(lw).toBeGreaterThanOrEqual(0);
    await pp.variantCell(rows.nth(lw), 'retail').fill('649');
    await pp.defaults({ retail: '620' });
    const v = await pp.variantValues();
    expect.soft(v[lw].retail, 'L/White exception kept').toMatch(/^649/);
    expect.soft(v.filter((_, i) => i !== lw).every((r) => /^599/.test(r.retail)), 'filled rows not overwritten by the second Apply').toBe(true);
    expect.soft(new Set(v.map((r) => r.sku)).size, 'SKUs unique').toBe(v.length);
    await pp.closeDrawer();
  });

  test('PR-C04 a variant with no price is blocked', async ({ page }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.openAdd();
    await pp.fillSingle({ name: P('VarNoPrice', 'D1'), category: BASELINE.category1 });
    await pp.variations();
    await pp.generate('S, M', 'Black');
    await pp.defaults({ retail: '599', cost: '350' });
    await pp.variantCell(pp.variantRows().nth(0), 'retail').fill('');
    const write = await pp.submit();
    if (write && write.status < 300) {
      remember({ kind: 'product', id: idFrom(write.json), name: P('VarNoPrice', 'D1') });
      reportBug({ key: 'C04-zero-variant', severity: 'High', title: 'Variant saved with no retail price (sells at ৳0)', steps: ['Add Product → With Variations', 'Generate 2 rows, defaults 599', 'Clear row 1 retail', 'Create'], expected: 'Blocked, pointing to the row', actual: `Saved (HTTP ${write.status})`, apiProof: write.json });
    }
    expect.soft(!write || write.status >= 400, 'blocked').toBe(true);
    await pp.closeDrawer();
  });

  test('PR-C05 zero variants is blocked', async ({ page }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.openAdd();
    await pp.fillSingle({ name: P('VarNone', 'D1'), category: BASELINE.category1 });
    await pp.variations();
    const write = await pp.submit();
    if (write && write.status < 300) {
      remember({ kind: 'product', id: idFrom(write.json), name: P('VarNone', 'D1') });
      reportBug({ key: 'C05-no-variants', severity: 'High', title: 'Variable product saved with zero variants', steps: ['Add Product → With Variations', 'Do not generate', 'Create'], expected: 'Blocked', actual: 'Saved with no sellable variant' });
    }
    expect.soft(!write || write.status >= 400).toBe(true);
    await pp.closeDrawer();
  });

  test('PR-C06 save P2: 6 variants with own price and own barcode', async ({ page, api }) => {
    const name = P('Variant', 'D1');
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.openAdd();
    await pp.fillSingle({ name, category: BASELINE.category1 });
    await pp.variations();
    await pp.generate('S, M, L', 'Black, White');
    await pp.defaults({ retail: '599', wholesale: '520', cost: '350', skuPrefix: `SWPV${RUN_ID}-` });
    const lw = (await pp.variantValues()).findIndex((r) => r.size === 'L' && r.colour === 'White');
    await pp.variantCell(pp.variantRows().nth(lw), 'retail').fill('649');
    const write = await pp.submit();
    expect(write?.status, JSON.stringify(write?.json)?.slice(0, 300)).toBeLessThan(300);
    let id = idFrom(write?.json) ?? (await findProducts(api, name))[0]?.id;
    remember({ kind: 'product', id, name, role: 'P2' });
    const prod = await productById(api, id!);
    const vs = prod?.product_variants ?? [];
    expect.soft(vs.length).toBe(6);
    const barcodes = vs.map((v) => v.barcode).filter(Boolean);
    expect.soft(new Set(barcodes).size, 'own barcode per variant').toBe(6);
    const lwV = vs.find((v) => v.attribute_values.includes('L') && v.attribute_values.includes('White'));
    expect.soft(Number(lwV?.retail_price), 'L/White ৳649').toBe(649);
    expect.soft(vs.filter((v) => v !== lwV).every((v) => Number(v.retail_price) === 599), 'others ৳599').toBe(true);
    expect.soft(vs.every((v) => (v.available_stock ?? 0) === 0), 'stock 0').toBe(true);
    dataCreated(name, false, `id ${id}`);
  });

  test('PR-C07 36 rows (6×6) and 3 attributes stay fast with unique SKUs', async ({ page }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.openAdd();
    await pp.variations();
    const t0 = Date.now();
    await pp.generate('XS, S, M, L, XL, XXL', 'Black, White, Red, Blue, Green, Grey');
    await expect(pp.variantRows()).toHaveCount(36, { timeout: 10_000 });
    const ms = Date.now() - t0;
    await pp.defaults({ retail: '100', skuPrefix: `SWPV${RUN_ID}-` });
    const skus = (await pp.variantValues()).map((r) => r.sku);
    expect.soft(new Set(skus).size, 'unique SKUs at 36 rows').toBe(36);
    expect.soft(ms, 'generated in < 5 s').toBeLessThan(5_000);
    // A second Generate appends to the existing rows (36 + 8 = 44): recorded, then checked on a fresh form.
    await pp.generate('S, M', 'Black, White', 'Cotton, Silk');
    test.info().annotations.push({ type: 'facts', description: `generate again on 36 rows -> ${await pp.variantRows().count()} rows (appends)` });
    await pp.closeDrawer();
    await pp.goto();
    await pp.openAdd();
    await pp.variations();
    await pp.generate('S, M', 'Black, White', 'Cotton, Silk');
    await expect.soft(pp.variantRows()).toHaveCount(8);
    await pp.closeDrawer();
  });

  test('PR-C08 edit P2: change one variant price', async ({ page, api }) => {
    const p2 = byRole('P2');
    test.skip(!p2?.id, 'P2 not created (PR-C06)');
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.doSearch(p2!.name);
    await pp.rowAction(p2!.name, 'Edit product');
    await expect(pp.drawer).toBeVisible();
    const first = pp.variantRows().nth(0);
    await pp.variantCell(first, 'retail').fill('605');
    const write = await pp.submit();
    expect(write?.status).toBeLessThan(300);
    const vs = (await productById(api, p2!.id!))?.product_variants ?? [];
    expect.soft(vs.some((v) => Number(v.retail_price) === 605), 'one variant ৳605').toBe(true);
    expect.soft(vs.length, 'still 6 variants').toBe(6);
    test.info().annotations.push({ type: 'facts', description: 'Adding XL / removing a sold variant needs a variant with sales: by hand' });
  });

  test('PR-C09 Single ↔ With Variations keeps name and category, no hidden variants', async ({ page }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.openAdd();
    const name = P('Switch', 'D1');
    await pp.fillSingle({ name, category: BASELINE.category1, retail: '90' });
    await pp.variations();
    await pp.generate('S, M', 'Black');
    await pp.drawer.getByRole('button', { name: 'Single Product' }).click();
    expect.soft(await pp.field.name().inputValue()).toBe(name);
    expect.soft(await pp.field.category().locator('option:checked').innerText()).toBe(BASELINE.category1);
    expect.soft(await pp.drawer.getByRole('textbox', { name: 'Size values' }).isVisible().catch(() => false), 'variant builder hidden').toBe(false);
    await pp.closeDrawer();
  });

  test('PR-C10 variant priced below cost shows a warning', async ({ page }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.openAdd();
    await pp.variations();
    await pp.generate('S', 'Black');
    await pp.defaults({ retail: '100', cost: '350' });
    const text = await pp.drawer.innerText();
    test.info().annotations.push({ type: 'facts', description: /below cost|loss|margin|negative/i.test(text) ? 'warning shown' : 'no warning for retail < cost' });
    await pp.closeDrawer();
  });
});

/* ═══════════════ D. Edit and product page ═══════════════ */
test.describe('D. Edit product and product page', () => {
  const p1 = () => byRole('P1-D1');

  test('PR-D01 Edit pre-fills every field and selects the category (list, docket, ?edit=)', async ({ page, api }) => {
    const target = p1();
    test.skip(!target?.id, 'P1 not created (PR-B02)');
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.doSearch(target!.name);
    await pp.rowAction(target!.name, 'Edit product');
    expect.soft(await pp.field.name().inputValue()).toBe(target!.name);
    expect.soft(await pp.field.category().locator('option:checked').innerText(), 'list → category selected').toBe(BASELINE.category1);
    expect.soft(Number(await pp.field.retail().inputValue())).toBe(499);
    await pp.closeDrawer();

    await pp.rowAction(target!.name, 'View details');
    await pp.docket.getByRole('button', { name: 'Edit product' }).first().click();
    expect.soft(await pp.field.category().locator('option:checked').innerText(), 'docket → category selected').toBe(BASELINE.category1);
    await pp.closeDrawer();

    await pp.goto(`?edit=${target!.id}`);
    const opened = await pp.drawer.waitFor({ timeout: 6000 }).then(() => true).catch(() => false);
    const cat = opened ? await pp.field.category().locator('option:checked').innerText() : '(form did not open)';
    retest('BUG-009', cat === BASELINE.category1 ? 'Fixed' : 'Still Failing', `?edit=${target!.id}: category "${cat}"`);
    await pp.closeDrawer();
  });

  test('PR-D02 change name and price: list and Barcodes show new values', async ({ page, api }) => {
    const target = p1();
    test.skip(!target?.id, 'P1 not created');
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.doSearch(target!.name);
    await pp.rowAction(target!.name, 'Edit product');
    const newName = `${target!.name} v2`;
    await pp.field.name().fill(newName);
    await pp.field.retail().fill('549');
    const write = await pp.submit();
    expect(write?.status).toBeLessThan(300);
    rename(SECTION, 'product', target!.name, newName);
    target!.name = newName;
    await pp.goto();
    await pp.doSearch(newName);
    await expect.soft(pp.row(newName)).toContainText('৳549');
    const bp = new BarcodesPage(page);
    await bp.goto();
    await bp.search(newName);
    await expect.soft(bp.rows().filter({ hasText: newName }).first()).toContainText('৳549');
  });

  test('PR-D03 edit validation matches add (blank name refused)', async ({ page, api }) => {
    const target = p1();
    test.skip(!target?.id, 'P1 not created');
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.doSearch(target!.name);
    await pp.rowAction(target!.name, 'Edit product');
    await pp.field.name().fill('   ');
    const write = await pp.submit();
    const saved = !!write && write.status < 300;
    if (saved) reportBug({ key: 'D03-blank-name', severity: 'High', title: 'Edit Product saves a blank name', steps: ['Edit a product', 'Name "   "', 'Save Product'], expected: 'Refused like Add', actual: 'Saved' });
    expect.soft(saved).toBe(false);
    await pp.closeDrawer();
    expect((await productById(api, target!.id!))?.name.trim().length).toBeGreaterThan(0);
  });

  test('PR-D04 cost change 300 → 350 is stored', async ({ page, api }) => {
    const target = p1();
    test.skip(!target?.id, 'P1 not created');
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.doSearch(target!.name);
    await pp.rowAction(target!.name, 'Edit product');
    await pp.openAdvanced();
    await pp.field.cost().fill('350');
    expect((await pp.submit())?.status).toBeLessThan(300);
    expect.soft(Number((await productById(api, target!.id!))?.cost_price)).toBe(350);
    test.info().annotations.push({ type: 'facts', description: 'Past-COGS check needs sales of this product: see 07_reports' });
  });

  test('PR-D05 two tabs edit the same product: no lost update', async ({ page, secondPage, api }) => {
    const target = p1();
    test.skip(!target?.id, 'P1 not created');
    const a = new ProductsPage(page);
    const b = new ProductsPage(secondPage);
    await Promise.all([a.goto(), b.goto()]);
    await Promise.all([a.doSearch(target!.name), b.doSearch(target!.name)]);
    await a.rowAction(target!.name, 'Edit product');
    await b.rowAction(target!.name, 'Edit product');
    await a.field.retail().fill('560');
    await b.field.name().fill(`${target!.name} B`);
    const [wa] = await Promise.all([a.submit()]);
    const wb = await b.submit();
    const after = await productById(api, target!.id!);
    const conflictShown = /conflict|changed|outdated|reload|someone/i.test((await visibleErrors(secondPage)).join(' '));
    const lost = Number(after?.retail_price) !== 560 && !conflictShown;
    if (lost)
      reportBug({
        key: 'D05-lost-update', severity: 'High', title: 'Lost update: a stale tab silently overwrites the price saved in another tab',
        steps: ['Open Edit Product for the same SW product in tabs A and B', 'A: retail 560 → Save', 'B (stale): change name → Save'],
        expected: 'Conflict warning in B, or price 560 kept', actual: `Price now ৳${after?.retail_price}; no conflict message`, apiProof: { a: wa?.status, b: wb?.status, after: { name: after?.name, retail_price: after?.retail_price } },
      });
    expect.soft(lost).toBe(false);
    if (after?.name && after.name !== target!.name) rename(SECTION, 'product', target!.name, after.name);
  });

  test.fixme('PR-D06 price change while a POS / Social cart holds the item', async () => {
    // Needs an open POS / Social cart and a sale: covered in POS / Social sections.
  });
  test.fixme('PR-D07 deactivate a product with reserved stock', async () => {
    // Needs confirmed Social orders holding stock of an SW product: by hand.
  });

  test('PR-D08 product docket figures equal the API', async ({ page, api }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.doSearch(BASELINE.simpleImg);
    await pp.rowAction(BASELINE.simpleImg, 'View details');
    await expect(pp.docket).toBeVisible();
    const text = (await pp.docket.innerText()).replace(/\s+/g, ' ');
    const prod = (await findProducts(api, BASELINE.simpleImg))[0];
    const units = Number(text.match(/All Branches (\d+) units/)?.[1]);
    expect.soft(text).toContain(`Retail price ৳${Number(prod.retail_price)}`);
    expect.soft(units, 'docket units = API available stock').toBe(prod.available_stock);
  });

  test.fixme('PR-D09 change category of a product with sales; Reports > Categories', async () => {
    // Needs a product with past sales; not done on baseline data.
  });

  test('PR-D10 delete: allowed only without history; archive otherwise', async ({ page, api }) => {
    const pp = new ProductsPage(page);
    const name = P('DeleteMe', 'D1');
    const { id } = await createSingle(page, api, { name, category: BASELINE.category1, retail: '40' });
    test.skip(!id, 'not created');
    await pp.goto();
    await pp.doSearch(name);
    await pp.row(name).getByRole('button', { name: 'Product actions' }).click();
    const items = (await pp.row(name).locator('button, a').allInnerTexts()).map((s) => s.trim()).filter(Boolean);
    test.info().annotations.push({ type: 'facts', description: `row actions: ${items.join(', ')}` });
    const del = pp.row(name).getByRole('button', { name: 'Delete', exact: true });
    test.skip((await del.count()) === 0, 'No Delete action: archive only');
    const w = await mutation(page, PRODUCT_WRITE, async () => {
      await del.click();
      const c = page.getByRole('alertdialog').or(page.getByRole('dialog'));
      if (await c.isVisible({ timeout: 1500 }).catch(() => false)) await c.getByRole('button', { name: /delete|confirm|yes/i }).last().click();
    });
    const after = await api.get<any>(`/admin/products/${id}`);
    test.info().annotations.push({ type: 'facts', description: `delete product with no history -> HTTP ${w?.status}; GET afterwards ${after.status}` });
    expect.soft(w?.status ?? 0, 'product with no history can be deleted').toBeLessThan(300);
    test.info().annotations.push({ type: 'facts', description: 'Delete of a product WITH sales / stock: not tried on baseline data (needs an SW product with sales)' });
  });

  test('PR-D11 Activity Log has one line for create, price, cost and deactivate', async ({ page }) => {
    const target = p1();
    test.skip(!target?.id, 'P1 not created');
    await gotoAdmin(page, '/admin/activity');
    await page.waitForTimeout(2500);
    const search = page.getByRole('textbox').first();
    await search.fill(RUN_ID).catch(() => {});
    await page.waitForTimeout(1500);
    const lines = await page.getByText(new RegExp(`SW PROD Simple ${RUN_ID}`)).count();
    retest('P5-03', lines > 0 ? 'Fixed' : 'Still Failing', `${lines} activity lines mention P1 after create + 2 edits`);
  });
});

/* ═══════════════ E. Categories ═══════════════ */
test.describe('E. Categories', () => {
  const A = `SW CAT A ${RUN_ID}`;
  const A1 = `SW CAT A1 ${RUN_ID}`;

  test('PR-E01 add SW CAT A and child A1; search finds both', async ({ page }) => {
    const cp = new CategoriesPage(page);
    await cp.goto();
    await cp.openAdd();
    await cp.fill({ name: A, description: 'SW automated' });
    const w1 = await cp.save();
    expect(w1?.status).toBeLessThan(300);
    remember({ kind: 'category', id: idFrom(w1?.json), name: A });
    await cp.goto();
    await cp.openAdd();
    await cp.fill({ name: A1, parent: A });
    const w2 = await cp.save();
    expect(w2?.status).toBeLessThan(300);
    remember({ kind: 'category', id: idFrom(w2?.json), name: A1 });
    await cp.goto();
    await cp.search(`SW CAT A`);
    await expect.soft(cp.card(A)).toBeVisible();
    await expect.soft(cp.card(A1)).toContainText(A);
  });

  test('PR-E02 duplicate category name gives a clear message', async ({ page }) => {
    const cp = new CategoriesPage(page);
    await cp.goto();
    test.skip((await cp.card(A).count()) === 0, 'SW CAT A not created');
    for (const dup of [A, A.toLowerCase(), `${A} `]) {
      await cp.openAdd();
      await cp.fill({ name: dup });
      const w = await cp.save();
      if (w && w.status < 300) {
        remember({ kind: 'category', id: idFrom(w.json), name: dup.trim() === A ? `${dup}` : dup });
        reportBug({ key: `E02-dup-${dup === A ? 'same' : dup.endsWith(' ') ? 'space' : 'case'}`, severity: 'Medium', title: `Duplicate category name accepted ("${dup}")`, steps: ['Categories → Add Category', `Name "${dup}" (exists as "${A}")`, 'Save'], expected: 'Refused with a message', actual: 'Saved a second category' });
      }
      if (dup === A) retest('T3-06', w && w.status >= 500 ? 'Still Failing' : 'Fixed', `duplicate name → HTTP ${w?.status ?? 'not sent'}`);
      await cp.close();
      await cp.goto();
    }
  });

  test('PR-E03 empty / spaces / 200 chars / <b> / Bangla', async ({ page }) => {
    const cp = new CategoriesPage(page);
    await cp.goto();
    for (const [label, name] of [['empty', ''], ['spaces', '   ']] as const) {
      await cp.openAdd();
      await cp.fill({ name });
      const w = await cp.save();
      if (w && w.status < 300) {
        remember({ kind: 'category', id: idFrom(w.json), name: '(blank)' });
        reportBug({ key: `E03-${label}`, severity: 'Medium', title: `Category saved with a ${label} name`, steps: ['Add Category', `Name ${label}`, 'Save'], expected: 'Refused', actual: 'Saved' });
      }
      await cp.close();
    }
    const hostile = `SW CAT <b>x</b> বাংলা ${RUN_ID}`;
    await cp.openAdd();
    await cp.fill({ name: hostile });
    const w = await cp.save();
    if (w && w.status < 300) remember({ kind: 'category', id: idFrom(w.json), name: hostile });
    await cp.goto();
    await cp.search(RUN_ID);
    expect.soft(await cp.main.locator('article b').count(), '<b> shown as text').toBe(0);
    await cp.openAdd();
    await cp.fill({ name: `SW CAT ${'Z'.repeat(200)}` });
    const w200 = await cp.save();
    if (w200 && w200.status < 300) remember({ kind: 'category', id: idFrom(w200.json), name: `SW CAT ${'Z'.repeat(200)}` });
    if (w200 && w200.status >= 500) reportBug({ key: 'E03-200', severity: 'Low', title: '200-character category name returns HTTP 500', steps: ['Add Category', '200-character name', 'Save'], expected: 'Length message', actual: `HTTP ${w200.status}` });
    await cp.close();
  });

  test('PR-E04 a category cannot be its own parent or loop', async ({ page }) => {
    const cp = new CategoriesPage(page);
    await cp.goto();
    test.skip((await cp.card(A).count()) === 0 || (await cp.card(A1).count()) === 0, 'SW CAT A / A1 not created');
    await cp.openEdit(A);
    const options = await cp.parentOptions();
    expect.soft(options.includes(A), 'self not offered as parent').toBe(false);
    if (options.includes(A1)) {
      await cp.fill({ parent: A1 });
      const w = await cp.save();
      if (w && w.status < 300) reportBug({ key: 'E04-loop', severity: 'High', title: 'Category loop allowed (parent becomes child of its own child)', steps: [`Edit "${A}"`, `Parent = "${A1}" (its child)`, 'Save'], expected: 'Refused', actual: 'Saved', apiProof: w.json });
      expect.soft(!w || w.status >= 400, 'loop refused').toBe(true);
    }
    await cp.close();
  });

  test('PR-E05 rename a category with products: product list follows', async ({ page, api }) => {
    const cp = new CategoriesPage(page);
    await cp.goto();
    test.skip((await cp.card(A1).count()) === 0, 'SW CAT A1 not created');
    const prodName = P('InCat', 'D1');
    await createSingle(page, api, { name: prodName, category: A1, retail: '50' });
    await cp.goto();
    await cp.openEdit(A1);
    const renamed = `${A1} R`;
    await cp.fill({ name: renamed });
    expect((await cp.save())?.status).toBeLessThan(300);
    rename(SECTION, 'category', A1, renamed);
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.doSearch(prodName);
    await expect.soft(pp.row(prodName)).toContainText(renamed);
  });

  test('PR-E06 delete: with products and parent with children are protected', async ({ page }) => {
    const cp = new CategoriesPage(page);
    await cp.goto();
    const child = byName('category', `${A1} R`) ?? byName('category', A1);
    test.skip(!child, 'SW CAT A1 not created');
    const wProducts = await cp.remove(child!.name);
    expect.soft(!wProducts || wProducts.status >= 400, 'category with products protected').toBe(true);
    await cp.goto();
    const wParent = await cp.remove(A);
    if (wParent && wParent.status < 300) {
      reportBug({ key: 'E06-parent-deleted', severity: 'High', title: 'Parent category with children deleted', steps: [`Delete "${A}" which has child "${child!.name}"`], expected: 'Blocked or children re-parented', actual: 'Deleted' });
      forget(SECTION, 'category', A);
    }
    expect.soft(!wParent || wParent.status >= 400).toBe(true);
  });

  test.fixme('PR-E07 inactive category: are its products sellable?', async () => {
    // Needs a POS / Social finder check: by hand.
  });
  test.skip('PR-E08 rename "caategory 4" to "category 4"', async () => {
    // Baseline data: renaming needs the owner's OK. Not automated.
  });

  test('PR-E09 Barcodes "Categories" tile vs category list', async ({ page }) => {
    const cp = new CategoriesPage(page);
    await cp.goto();
    const n = (await cp.names()).filter((x) => !x.includes(RUN_ID)).length;
    const bp = new BarcodesPage(page);
    await bp.goto();
    const tile = (await bp.tiles()).categories;
    test.info().annotations.push({ type: 'facts', description: `list ${n} categories, tile "Categories / Product Families" ${tile}` });
    expect.soft(tile === n || tile < n, 'tile ≤ list (labelled as families used by products)').toBe(true);
  });
});

/* ═══════════════ F. Barcodes ═══════════════ */
test.describe('F. Barcodes and labels', () => {
  const target = () => byRole('P1-D1');

  test('PR-F01 Assigned ≤ Total SKUs; List / Matrix switch', async ({ page }) => {
    const bp = new BarcodesPage(page);
    await bp.goto();
    const t = await bp.tiles();
    expect.soft(t.assigned, 'Assigned ≤ Total').toBeLessThanOrEqual(t.total);
    expect.soft(t.assigned + t.missing, 'Assigned + Missing = Total').toBe(t.total);
    await bp.main.getByRole('button', { name: 'Size × Color Matrix view' }).click();
    await page.waitForTimeout(800);
    await bp.main.getByRole('button', { name: 'List view' }).click();
    await expect(bp.rows().first()).toBeVisible();
  });

  test('PR-F02 barcode edit: leading zeros kept, invalid refused', async ({ page, api }) => {
    const t = target();
    test.skip(!t?.id, 'SW PROD Simple not created');
    const bp = new BarcodesPage(page);
    const results: Record<string, string> = {};
    for (const value of ['0012345678905', '8901234567890', 'ABC123', ' 12 34 ', '1'.repeat(40), '１２３４５６', '🙂']) {
      await bp.goto();
      await bp.search(t!.name);
      await bp.openEdit(t!.name);
      const { write } = await bp.saveBarcode(value);
      const stored = (await productById(api, t!.id!))?.barcode;
      results[JSON.stringify(value)] = `${write ? write.status : 'blocked'} → ${stored}`;
      if (value === '0012345678905' && write && write.status < 300) {
        expect.soft(stored, 'leading zeros kept').toBe('0012345678905');
      }
      if (value === ' 12 34 ' && stored && /\s/.test(stored)) reportBug({ key: 'F02-whitespace', severity: 'Low', title: 'Barcode saved with spaces', steps: ['Barcodes → Edit', 'Value " 12 34 "', 'Save'], expected: 'Trimmed or refused', actual: `Stored "${stored}"` });
      if (['🙂', '１２３４５６'].includes(value) && stored === value) reportBug({ key: `F02-${value}`, severity: 'Low', title: `Barcode accepts "${value}"`, steps: ['Barcodes → Edit', `Value "${value}"`, 'Save'], expected: 'Refused (not scannable)', actual: 'Saved' });
      await bp.closeDialog();
    }
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(results) });
  });

  test('PR-F03 duplicate barcode / another product\'s SKU refused', async ({ page, api }) => {
    const t = target();
    test.skip(!t?.id, 'SW PROD Simple not created');
    const bp = new BarcodesPage(page);
    for (const [label, value, known] of [['another product barcode', BASELINE.testProduct1Barcode, ''], ['another product SKU', BASELINE.simpleImgSku, 'T3-03']] as const) {
      await bp.goto();
      await bp.search(t!.name);
      await bp.openEdit(t!.name);
      const { write } = await bp.saveBarcode(value);
      const stored = (await productById(api, t!.id!))?.barcode;
      const saved = stored === value;
      if (known) retest(known, saved ? 'Still Failing' : 'Fixed', `barcode = ${value} → ${saved ? 'saved' : 'refused'}`);
      else {
        if (saved) reportBug({ key: 'F03-dup-barcode', severity: 'High', title: 'Barcodes page saves a barcode already used by another product', steps: ['Barcodes → Edit SW product', `Barcode ${value} (Test Product-1)`, 'Save'], expected: 'Refused', actual: 'Saved: one scan, two products', apiProof: write?.json });
        expect.soft(saved).toBe(false);
      }
      await bp.closeDialog();
    }
  });

  test('PR-F04 Auto Generate gives a unique, valid code', async ({ page, api }) => {
    const t = target();
    test.skip(!t?.id, 'SW PROD Simple not created');
    const bp = new BarcodesPage(page);
    await bp.goto();
    await bp.search(t!.name);
    await bp.openEdit(t!.name);
    await bp.dialog.getByRole('button', { name: 'Auto Generate' }).click();
    const code = await bp.barcodeInput().inputValue();
    expect.soft(code, 'digits only').toMatch(/^\d{8,14}$/);
    const ean13ok = code.length !== 13 || (() => {
      const d = code.split('').map(Number);
      const sum = d.slice(0, 12).reduce((s, n, i) => s + n * (i % 2 ? 3 : 1), 0);
      return (10 - (sum % 10)) % 10 === d[12];
    })();
    test.info().annotations.push({ type: 'facts', description: `auto code ${code} (EAN-13 checksum ${ean13ok ? 'ok' : 'not EAN-13'})` });
    const { write } = await bp.saveBarcode(code);
    expect.soft(write?.status ?? 0).toBeLessThan(300);
    const dupes = (await findProducts(api, '')).filter((p) => p.barcode === code);
    expect.soft(dupes.length, 'unique').toBe(1);
  });

  test('PR-F05 label preview matches stored data; SKU can be included', async ({ page }) => {
    const t = target();
    test.skip(!t?.id, 'SW PROD Simple not created');
    const bp = new BarcodesPage(page);
    await bp.goto();
    await bp.search(t!.name);
    await page.evaluate(() => { (window as any).__printed = 0; window.print = () => { (window as any).__printed++; }; });
    await bp.main.getByRole('button', { name: `Print label for ${t!.name}` }).first().click();
    const dlg = page.getByRole('dialog', { name: 'Print Label' }).or(page.getByRole('dialog').filter({ hasText: 'Print Label' }));
    await expect(dlg).toBeVisible();
    const preview = (await dlg.innerText()).replace(/\s+/g, ' ');
    expect.soft(preview).toContain(t!.name.slice(0, 20));
    expect.soft(preview).toMatch(/MRP: ৳\d+/);
    const skuBox = dlg.getByRole('checkbox', { name: 'SKU' });
    retest('T3-10', (await skuBox.count()) > 0 ? 'Fixed' : 'Still Failing', `SKU option on label: ${(await skuBox.count()) > 0}`);
    await dlg.getByRole('button', { name: 'Cancel' }).click();
    test.info().annotations.push({ type: 'facts', description: 'Physical scan of the printed label: by hand' });
  });

  test('PR-F06 copies and sticker size presets exist', async ({ page }) => {
    const bp = new BarcodesPage(page);
    await bp.goto();
    await bp.main.getByRole('button', { name: /^Print label for / }).first().click();
    const dlg = page.getByRole('dialog').filter({ hasText: 'Print Label' });
    await dlg.getByRole('spinbutton').fill('3');
    await expect.soft(dlg.getByRole('button', { name: /Print 3 Labels?/ })).toBeVisible();
    const sizes = await dlg.getByRole('combobox').locator('option').allInnerTexts();
    expect.soft(sizes.length).toBeGreaterThanOrEqual(2);
    await dlg.getByRole('button', { name: 'Cancel' }).click();
  });

  test('PR-F07 search and Missing / Assigned chips', async ({ page }) => {
    const bp = new BarcodesPage(page);
    await bp.goto();
    await bp.search(BASELINE.testProduct1Barcode);
    await expect.soft(bp.rows().filter({ hasText: BASELINE.testProduct1 }).first()).toBeVisible();
    await bp.search(BASELINE.simpleImgSku);
    await expect.soft(bp.rows().filter({ hasText: BASELINE.simpleImg }).first()).toBeVisible();
    await bp.search('');
    const t = await bp.tiles();
    await bp.main.getByRole('tab', { name: /^Missing Barcode/ }).click();
    await page.waitForTimeout(800);
    const missingRows = t.missing === 0 ? 0 : await bp.rows().count();
    expect.soft(missingRows, 'Missing chip rows = tile').toBe(Math.min(t.missing, 15));
  });

  test('PR-F08 new barcode is searchable on Products', async ({ page, api }) => {
    const t = target();
    test.skip(!t?.id, 'SW PROD Simple not created');
    const code = (await productById(api, t!.id!))?.barcode;
    test.skip(!code, 'no barcode stored');
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.doSearch(code!);
    const found = await pp.row(t!.name).count();
    if (!found) reportBug({ key: 'A03-barcode-search', severity: 'Medium', title: 'Products search does not find a product by its barcode', steps: ['Products', `Search the barcode ${code}`], expected: 'The product is listed', actual: 'Not found' });
    expect.soft(found).toBeGreaterThan(0);
    test.info().annotations.push({ type: 'facts', description: 'POS scan of old vs new code: by hand / POS section' });
  });
});

/* ═══════════════ G. Other modules ═══════════════ */
test.describe('G. Product ↔ other modules', () => {
  test.fixme('PR-G01 receive 10 → sell 2 → return 1 → stock and COGS everywhere', async () => {
    // Cross-module money flow (Inventory receive, POS sale, Return, Finance): runs in 02_inventory / 07_reports.
  });
  test.fixme('PR-G02 P1 in a promotion: POS price shown and charged', async () => {
    // Covered by 03_promotions.
  });
  test.fixme('PR-G03 P2 L/White sold via Social and shipped', async () => {
    // Needs a Social order + shipping: by hand.
  });

  test('PR-G04 Plan & Usage products.active: archive −1, reactivate +1', async ({ page, api }) => {
    const name = P('Usage', 'D1');
    const { id } = await createSingle(page, api, { name, category: BASELINE.category1, retail: '60' });
    test.skip(!id, 'not created');
    const base = await activeProductsUsage(api);
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.doSearch(name);
    await pp.rowAction(name, 'Archive');
    await page.getByRole('alertdialog').getByRole('button', { name: /archive|confirm|yes/i }).first().click({ timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(1500);
    const afterArchive = await activeProductsUsage(api);
    expect.soft(afterArchive - base, 'archive −1').toBe(-1);
    await pp.goto();
    await pp.doSearch(name);
    await pp.row(name).getByRole('checkbox').check();
    await pp.bulkBar.getByRole('button', { name: 'Activate' }).click();
    await page.waitForTimeout(1500);
    expect.soft((await activeProductsUsage(api)) - afterArchive, 'reactivate +1').toBe(1);
  });

  test.skip('PR-G05 plan limit message before the form is filled', async () => {
    // Needs the owner to lower the product limit on a test tenant.
  });
});

/* ═══════════════ H. Permissions and security ═══════════════ */
test.describe('H. Permissions and security', () => {
  test('PR-H01 staff role on Products', async ({ staffPage }) => {
    const pp = new ProductsPage(staffPage);
    await pp.goto();
    const canAdd = await staffPage.getByRole('button', { name: 'Add Product' }).isVisible().catch(() => false);
    const showsCost = /Cost/.test(await staffPage.getByRole('main').innerText());
    test.info().annotations.push({ type: 'facts', description: `staff: Add Product ${canAdd}, cost visible ${showsCost}` });
  });

  test('PR-H02 product API responses leak no secrets', async ({ page, api }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    await api.get('/admin/products/185');
    const leaks = api.sensitiveLeaks();
    if (leaks.length) reportBug({ key: 'H02-leak', severity: 'High', title: 'Product API returns credential-like fields', steps: ['GET /api/v1/admin/products'], expected: 'No secrets', actual: JSON.stringify(leaks.slice(0, 5)) });
    expect(leaks).toEqual([]);
    const internal = ['source_url', 'scraped_at', 'discovery_sources', 'tenant_id'].filter((k) => JSON.stringify(api.latest('/admin/products')?.json ?? '').includes(`"${k}"`));
    test.info().annotations.push({ type: 'facts', description: `internal fields present: ${internal.join(', ') || 'none'} (compare B4-07)` });
  });

  test('PR-H03 unknown product ids show a friendly not-found page @primary', async ({ page }) => {
    for (const id of ['999999', 'abc']) {
      await page.goto(`/admin/products/${id}`);
      await page.waitForTimeout(2500);
      const body = await page.getByRole('main').innerText().catch(() => '');
      expect.soft(/not found|does not exist/i.test(body), `/admin/products/${id} friendly`).toBe(true);
      expect.soft(/Go to Admin Login/i.test(body), `/admin/products/${id} not a login prompt`).toBe(false);
    }
  });
});

/* ═══════════════ M. Mobile (M1/M2/M3, D3) ═══════════════ */
test.describe('M. Mobile', () => {
  test('PR-M01 products list on a phone: M-common + row actions reachable @mobile', async ({ page }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    const results = await runMCommon(page, { reload: true });
    const failed = results.filter((r) => !r.pass);
    if (failed.length) {
      const shots = await dualWidthShots(page, 'PR-M01_products_list');
      reportBug({ key: `M01-${failed.map((f) => f.id).join('-')}`, severity: 'Medium', title: `Products list fails mobile checks: ${failed.map((f) => f.name).join('; ')}`, steps: ['Open /admin/products on a phone'], expected: 'All M-common checks pass', actual: JSON.stringify(failed.map((f) => ({ id: f.id, details: f.details })).slice(0, 4)).slice(0, 1200), screenshots: shots });
    }
    expectMCommon(results, `products list ${test.info().project.name}`);
    const action = pp.rows.first().getByRole('button', { name: 'Product actions' });
    const box = await action.boundingBox();
    const vw = page.viewportSize()!.width;
    expect.soft(box && box.x + box.width <= vw, 'row actions on screen without sideways scroll').toBe(true);
  });

  test('PR-M02 Add Product drawer fits; Create reachable; numeric keypad @mobile', async ({ page }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.openAdd();
    await pp.openAdvanced();
    const fits = await noHorizontalScroll(page);
    expect.soft(fits.pass, JSON.stringify(fits.details)).toBe(true);
    const keypad = await numericInputsUseKeypad(page, pp.drawer);
    expect.soft(keypad.pass, JSON.stringify(keypad.details)).toBe(true);
    await pp.submitButton().scrollIntoViewIfNeeded();
    const occl = await tapTargetsNotOccluded(page, pp.drawer);
    expect.soft(occl.pass, JSON.stringify(occl.details)).toBe(true);
    const btn = await pp.submitButton().boundingBox();
    expect.soft(btn && btn.y + btn.height <= page.viewportSize()!.height, 'Create button on screen').toBe(true);
    if (!fits.pass || !occl.pass) {
      reportBug({ key: 'M02-drawer', severity: 'Medium', title: 'Add Product drawer does not fit / Create button covered on a phone', steps: ['Products → Add Product on a phone', 'Open Advanced sections', 'Scroll to Create'], expected: 'Drawer fits; Create tappable', actual: JSON.stringify({ fits: fits.details, occl: occl.details }).slice(0, 800), screenshots: await dualWidthShots(page, 'PR-M02_add_drawer') });
    }
    const back = await backClosesSheet(page, pp.drawer);
    if (!back.pass) reportBug({ key: 'M1-08-products', severity: 'Medium', title: 'Android Back leaves the page instead of closing the Add Product drawer', steps: ['Add Product on a phone', 'Press Back'], expected: 'Drawer closes', actual: JSON.stringify(back.details) });
    expect.soft(back.pass).toBe(true);
  });

  test('PR-M03 variant grid on a phone @mobile', async ({ page }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.openAdd();
    await pp.variations();
    await pp.generate('S, M, L', 'Black, White');
    const lastCost = pp.variantCell(pp.variantRows().nth(0), 'cost');
    await lastCost.scrollIntoViewIfNeeded();
    await lastCost.fill('123');
    expect.soft(await lastCost.inputValue(), 'typed into the intended cell').toBe('123');
    const page_ = await noHorizontalScroll(page);
    expect.soft(page_.pass, 'grid scrolls inside, not the page').toBe(true);
    await expect.soft(pp.drawer.getByRole('button', { name: 'Apply to blank fields' })).toBeVisible();
    await pp.closeDrawer();
  });

  test.fixme('PR-M04 image upload from camera / gallery @mobile', async () => {
    // Real Android file chooser and camera: by hand.
  });

  test('PR-M05 Edit Product on a phone selects the category @mobile', async ({ page }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.doSearch(BASELINE.simpleImg);
    await pp.rowAction(BASELINE.simpleImg, 'Edit product');
    const cat = await pp.field.category().locator('option:checked').innerText();
    expect.soft(cat, 'category selected').not.toBe('Choose category');
    await pp.closeDrawer();
  });

  test('PR-M06 Categories dialogs fit; Back closes them @mobile', async ({ page }) => {
    const cp = new CategoriesPage(page);
    await cp.goto();
    await cp.openAdd();
    const fit = await dialogsFit(page);
    expect.soft(fit.pass, JSON.stringify(fit.details)).toBe(true);
    const back = await backClosesSheet(page, cp.dialog);
    retest('M1-08', back.pass ? 'Fixed' : 'Still Failing', `Categories Add dialog + Back: ${JSON.stringify(back.details)}`);
    await cp.goto();
    await cp.main.locator('article').first().getByRole('button', { name: 'Delete Category' }).click();
    const confirm = page.getByRole('alertdialog');
    await expect(confirm).toBeVisible();
    expect.soft((await dialogsFit(page)).pass, 'delete confirm fits').toBe(true);
    await confirm.getByRole('button', { name: 'Keep Category' }).click();
  });

  test('PR-M07 Barcodes on a phone: Matrix width, numeric keypad, Print reachable @mobile', async ({ page }) => {
    const bp = new BarcodesPage(page);
    await bp.goto();
    await bp.main.getByRole('button', { name: 'Size × Color Matrix view' }).click();
    await page.waitForTimeout(800);
    const m = await noHorizontalScroll(page);
    if (!m.pass) reportBug({ key: 'M07-matrix', severity: 'Medium', title: 'Barcodes Matrix view is wider than the phone screen', steps: ['Barcodes on a phone', 'Size × Color Matrix'], expected: 'Fits or scrolls inside', actual: JSON.stringify(m.details).slice(0, 500), screenshots: await dualWidthShots(page, 'PR-M07_matrix') });
    expect.soft(m.pass).toBe(true);
    await bp.main.getByRole('button', { name: 'List view' }).click();
    await bp.main.getByRole('button', { name: /^Edit barcode for / }).first().click();
    const mode = await bp.barcodeInput().evaluate((i: HTMLInputElement) => i.inputMode || i.type);
    expect.soft(['numeric', 'decimal', 'tel', 'number'], 'barcode field opens the number keypad').toContain(mode);
    await bp.closeDialog();
    const print = bp.main.getByRole('button', { name: /^Print label for / }).first();
    await print.scrollIntoViewIfNeeded();
    await expect.soft(print).toBeInViewport();
  });

  test('PR-M08 search runs from the keyboard "Go" key @mobile', async ({ page }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.search.fill(BASELINE.variantTee);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1200);
    await expect.soft(pp.row(BASELINE.variantTee)).toBeVisible();
  });

  test('PR-M09 rotation keeps search state @mobile', async ({ page }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    await pp.doSearch('QA');
    const r = await rotationKeepsState(page, async () => ({ url: page.url(), search: await pp.search.inputValue() }));
    expect.soft(r.pass, JSON.stringify(r.details)).toBe(true);
  });

  test('PR-M10 Export CSV downloads a .csv on Android Chrome @mobile', async ({ page }) => {
    const pp = new ProductsPage(page);
    await pp.goto();
    const file = await captureDownload(page, () => pp.main.getByRole('button', { name: 'Export CSV' }).click(), `products_mobile_${test.info().project.name}`);
    expect(file).toMatch(/\.csv$/i);
    expect(auditCsv(file).rows.length).toBeGreaterThan(0);
  });
});

/* Clean-up of every SW record lives in cleanup/products.ts and runs once in globalTeardown. */
