import { expect, type Locator, type Page } from '@playwright/test';
import { escapeRe, gotoAdmin, mutation, type Mutation } from './common.ts';

export const PRODUCT_WRITE = /\/api\/v1\/admin\/products(\/\d+)?(\/[a-z-]+)?$/;

export interface SingleProduct {
  name: string;
  category?: string;
  retail?: string;
  wholesale?: string;
  cost?: string;
  brand?: string;
  sku?: string;
  barcode?: string;
  active?: boolean;
}

export class ProductsPage {
  readonly main: Locator;
  readonly search: Locator;
  readonly chips: Locator;
  readonly rows: Locator;
  readonly drawer: Locator;
  readonly docket: Locator;
  readonly bulkBar: Locator;

  constructor(readonly page: Page) {
    this.main = page.getByRole('main');
    this.search = page.getByRole('textbox', { name: 'Search products' });
    this.chips = page.getByRole('tablist', { name: 'Product filters' });
    this.rows = this.main.locator('table tbody tr');
    this.drawer = page.getByRole('complementary').filter({ has: page.getByRole('button', { name: 'Close product editor' }) });
    // The docket renders as a side sheet whose role varies; anchor on its title.
    this.docket = page.locator('[role="dialog"], [role="complementary"], aside').filter({ hasText: 'Product Docket' }).last();
    this.bulkBar = page.getByRole('toolbar', { name: 'Bulk actions' });
  }

  async goto(query = '') {
    await gotoAdmin(this.page, `/admin/products${query}`, 'Products');
    await this.waitForList();
  }

  async waitForList() {
    await expect(this.rows.first().or(this.main.getByText(/no products/i))).toBeVisible({ timeout: 20_000 });
    await this.page.waitForTimeout(400);
  }

  row(name: string): Locator {
    return this.page.getByRole('row', { name: new RegExp(`Select ${escapeRe(name)}( |$)`) });
  }

  async subtitleCount(): Promise<number> {
    const t = await this.main.getByText(/\d+ products ·/).first().innerText();
    return Number(t.match(/(\d+) products/)![1]);
  }

  /** "Showing 1–25 of 25 records" → 25 */
  async footerTotal(): Promise<number> {
    const t = await this.main.getByText(/records · Page/).first().locator('xpath=..').innerText();
    return Number(t.replace(/\s+/g, ' ').match(/of (\d+) records/)?.[1] ?? NaN);
  }

  async chip(name: 'All' | 'Active' | 'Low stock' | 'Out of stock') {
    await this.chips.getByRole('button', { name, exact: true }).click();
    await this.waitForList();
  }

  async doSearch(text: string) {
    await this.search.fill(text);
    await this.page.waitForTimeout(1200); // debounce
    await this.waitForList().catch(() => {});
  }

  async rowTexts(): Promise<string[]> {
    return (await this.rows.allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean);
  }

  async rowAction(name: string, action: 'View details' | 'Edit product' | 'Add stock (PO)' | 'Archive' | 'Activate' | 'View storefront') {
    await this.row(name).getByRole('button', { name: 'Product actions' }).click();
    const r = this.row(name);
    await r.getByRole('button', { name: action, exact: true }).or(r.getByRole('link', { name: action, exact: true })).first().click();
  }

  /* ── Add / Edit drawer ─────────────────────────── */

  async closeDocket() {
    await this.docket.getByRole('button', { name: /^Close( details)?$/ }).first().click();
  }

  /** Saving a product navigates to its page, so come back to the list when needed. */
  async openAdd() {
    const add = this.page.getByRole('main').getByRole('button', { name: 'Add Product' });
    if (!(await add.isVisible().catch(() => false))) await this.goto();
    await add.click();
    await expect(this.drawer).toBeVisible();
  }

  async openAdvanced() {
    for (const g of ['Advanced product information', 'Advanced pricing & specifications']) {
      const toggle = this.drawer.getByText(g, { exact: false }).first();
      const probe = g.startsWith('Advanced product') ? this.drawer.getByRole('textbox', { name: 'SKU' }) : this.drawer.getByRole('spinbutton', { name: /Wholesale price/ });
      if (!(await probe.isVisible().catch(() => false))) await toggle.click();
    }
  }

  field = {
    name: () => this.drawer.getByRole('textbox', { name: 'Product name' }),
    category: () => this.drawer.getByRole('combobox', { name: 'Category' }),
    retail: () => this.drawer.getByRole('spinbutton', { name: /Retail price/ }),
    wholesale: () => this.drawer.getByRole('spinbutton', { name: /Wholesale price/ }),
    cost: () => this.drawer.getByRole('spinbutton', { name: /^Cost/ }),
    brand: () => this.drawer.getByRole('textbox', { name: 'Brand' }),
    sku: () => this.drawer.getByRole('textbox', { name: 'SKU' }),
    barcode: () => this.drawer.getByRole('textbox', { name: /^Barcode/ }),
    // Its accessible name flips with the state ("Active in Catalog" <-> inactive), so anchor on the first checkbox.
    active: () => this.drawer.getByRole('checkbox').first(),
    fileInput: () => this.drawer.locator('input[type=file]'),
  };

  submitButton(): Locator {
    return this.drawer.getByRole('button', { name: /^(Create Product|Save Product)$/ });
  }

  async fillSingle(p: SingleProduct) {
    await this.openAdvanced();
    await this.field.name().fill(p.name);
    if (p.category) await this.field.category().selectOption({ label: p.category });
    if (p.retail !== undefined) await this.field.retail().fill(p.retail);
    if (p.wholesale !== undefined) await this.field.wholesale().fill(p.wholesale);
    if (p.cost !== undefined) await this.field.cost().fill(p.cost);
    if (p.brand !== undefined) await this.field.brand().fill(p.brand);
    if (p.sku !== undefined) await this.field.sku().fill(p.sku);
    if (p.barcode !== undefined) await this.field.barcode().fill(p.barcode);
    if (p.active === false) {
      // Styled switch: the native box is visually hidden, so click its label.
      await this.field.active().setChecked(false, { force: true }).catch(() => this.field.active().evaluate((el: HTMLInputElement) => el.click()));
      if (await this.field.active().isChecked()) await this.field.active().evaluate((el: HTMLInputElement) => el.click());
    }
  }

  /** Submit and return the write call, or null when the form blocked it client-side. */
  async submit(): Promise<Mutation | null> {
    return mutation(this.page, PRODUCT_WRITE, () => this.submitButton().click());
  }

  async closeDrawer() {
    if (await this.drawer.isVisible().catch(() => false)) {
      await this.drawer.getByRole('button', { name: 'Close product editor' }).click();
      // Unsaved-changes prompts (native) are auto-accepted by the fixture.
      await this.page.waitForTimeout(400);
    }
  }

  /* ── Variation builder ─────────────────────────── */

  async variations() {
    await this.drawer.getByRole('button', { name: 'With Variations' }).click();
    await expect(this.drawer.getByRole('textbox', { name: 'Size values' })).toBeVisible();
  }

  variantRows(): Locator {
    return this.drawer.locator('table tbody tr');
  }

  async generate(sizes: string, colors = '', materials = '') {
    await this.drawer.getByRole('textbox', { name: 'Size values' }).fill(sizes);
    await this.drawer.getByRole('textbox', { name: 'Color values' }).fill(colors);
    await this.drawer.getByRole('textbox', { name: 'Material values' }).fill(materials);
    await this.drawer.getByRole('button', { name: 'Generate combinations' }).click();
    await this.page.waitForTimeout(600);
  }

  async defaults(d: { retail?: string; wholesale?: string; cost?: string; skuPrefix?: string }) {
    if (d.retail !== undefined) await this.drawer.getByRole('spinbutton', { name: 'Retail', exact: true }).fill(d.retail);
    if (d.wholesale !== undefined) await this.drawer.getByRole('spinbutton', { name: 'Wholesale', exact: true }).fill(d.wholesale);
    if (d.cost !== undefined) await this.drawer.getByRole('spinbutton', { name: 'Cost', exact: true }).fill(d.cost);
    if (d.skuPrefix !== undefined) await this.drawer.getByRole('textbox', { name: 'SKU prefix' }).fill(d.skuPrefix);
    await this.drawer.getByRole('button', { name: 'Apply to blank fields' }).click();
    await this.page.waitForTimeout(400);
  }

  /** Column order: # · image · Size · Colour · Material · SKU · Barcode · Retail · Wholesale · Cost · (actions) */
  static COL = { size: 2, colour: 3, material: 4, sku: 5, barcode: 6, retail: 7, wholesale: 8, cost: 9 } as const;

  variantCell(row: Locator, col: keyof typeof ProductsPage.COL): Locator {
    return row.locator('td').nth(ProductsPage.COL[col]).locator('input, select').first();
  }

  async variantValues(): Promise<Record<string, string>[]> {
    const out: Record<string, string>[] = [];
    const n = await this.variantRows().count();
    for (let i = 0; i < n; i++) {
      const r = this.variantRows().nth(i);
      const rec: Record<string, string> = {};
      for (const k of Object.keys(ProductsPage.COL) as (keyof typeof ProductsPage.COL)[]) {
        const c = this.variantCell(r, k);
        rec[k] = (await c.count()) ? await c.inputValue().catch(() => '') : (await r.locator('td').nth(ProductsPage.COL[k]).innerText().catch(() => '')).trim();
      }
      out.push(rec);
    }
    return out;
  }
}
