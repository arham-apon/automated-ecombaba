import { expect, type Locator, type Page } from '@playwright/test';
import { escapeRe, gotoAdmin, mutation, type Mutation } from './common.ts';

export const CATEGORY_WRITE = /\/api\/v1\/admin\/categories(\/\d+)?$/;
export const BARCODE_WRITE = /\/api\/v1\/admin\/(products|barcodes|product-variants|variants)(\/\d+)?(\/[a-z-]+)?$/;

export class CategoriesPage {
  readonly main: Locator;
  readonly dialog: Locator;
  constructor(readonly page: Page) {
    this.main = page.getByRole('main');
    this.dialog = page.getByRole('dialog', { name: /Category/ });
  }

  async goto() {
    await gotoAdmin(this.page, '/admin/products/categories', 'Categories');
    await expect(this.main.locator('article').first()).toBeVisible({ timeout: 20_000 });
  }

  card(name: string): Locator {
    return this.main.locator('article').filter({ has: this.page.locator('strong', { hasText: new RegExp(`^${escapeRe(name)}$`) }) });
  }

  async names(): Promise<string[]> {
    return (await this.main.locator('article strong').allInnerTexts()).map((s) => s.trim());
  }

  async search(text: string) {
    await this.main.getByPlaceholder('Search categories').fill(text);
    await this.page.waitForTimeout(700);
  }

  async openAdd() {
    await this.main.getByRole('button', { name: 'Add Category' }).click();
    await expect(this.dialog).toBeVisible();
  }

  async openEdit(name: string) {
    await this.card(name).getByRole('button', { name: 'Edit Category' }).click();
    await expect(this.dialog).toBeVisible();
  }

  async fill(f: { name?: string; parent?: string; description?: string; active?: boolean }) {
    if (f.name !== undefined) await this.dialog.getByRole('textbox', { name: 'Category name' }).fill(f.name);
    if (f.parent !== undefined) await this.dialog.getByRole('combobox', { name: 'Parent category' }).selectOption({ label: f.parent });
    if (f.description !== undefined) await this.dialog.getByRole('textbox', { name: 'Description' }).fill(f.description);
    if (f.active !== undefined) await this.dialog.getByRole('checkbox', { name: 'Active' }).setChecked(f.active);
  }

  async save(): Promise<Mutation | null> {
    return mutation(this.page, CATEGORY_WRITE, () => this.dialog.getByRole('button', { name: /^Save/ }).click());
  }

  async parentOptions(): Promise<string[]> {
    return (await this.dialog.getByRole('combobox', { name: 'Parent category' }).locator('option').allInnerTexts()).map((s) => s.trim());
  }

  async close() {
    if (await this.dialog.isVisible().catch(() => false)) {
      await this.dialog.getByRole('button', { name: 'Close' }).first().click().catch(() => this.page.keyboard.press('Escape'));
    }
  }

  async remove(name: string): Promise<Mutation | null> {
    await this.card(name).getByRole('button', { name: 'Delete Category' }).click();
    const confirm = this.page.getByRole('alertdialog');
    await expect(confirm).toBeVisible();
    return mutation(this.page, CATEGORY_WRITE, () => confirm.getByRole('button', { name: new RegExp(`^Delete Category`) }).click());
  }
}

export class BarcodesPage {
  readonly main: Locator;
  readonly dialog: Locator;
  constructor(readonly page: Page) {
    this.main = page.getByRole('main');
    this.dialog = page.getByRole('dialog');
  }

  async goto() {
    await gotoAdmin(this.page, '/admin/barcodes', 'Barcodes');
    await expect(this.main.getByRole('region', { name: 'Barcode Statistics' })).toBeVisible({ timeout: 20_000 });
    await this.page.waitForTimeout(800);
  }

  /** Reads the stat tiles: "Total SKUs Active 41" etc. */
  async tiles(): Promise<{ total: number; assigned: number; missing: number; categories: number }> {
    const t = (await this.main.getByRole('region', { name: 'Barcode Statistics' }).innerText()).replace(/\s+/g, ' ');
    const num = (re: RegExp) => Number(t.match(re)?.[1] ?? NaN);
    return {
      total: num(/Total SKUs\D*?(\d+)/),
      assigned: num(/Barcodes Assigned\D*?\d+%\D*?(\d+)|Barcodes Assigned\D*?(\d+)/),
      missing: num(/Missing Barcode\D*?(\d+)/),
      categories: num(/Categories\D*?(\d+)/),
    };
  }

  async search(text: string) {
    await this.main.getByRole('textbox', { name: 'Search products or barcodes' }).fill(text);
    await this.page.waitForTimeout(1000);
  }

  rows(): Locator {
    return this.main.getByRole('region', { name: 'Barcode directory' }).locator('tbody tr');
  }

  async openEdit(productName: string) {
    await this.main.getByRole('button', { name: `Edit barcode for ${productName}` }).first().click();
    await expect(this.dialog.filter({ hasText: 'Edit Barcode' })).toBeVisible();
  }

  barcodeInput(): Locator {
    return this.dialog.getByRole('textbox', { name: /barcode/i });
  }

  async saveBarcode(value: string): Promise<{ write: Mutation | null; errors: string }> {
    await this.barcodeInput().fill(value);
    const write = await mutation(this.page, BARCODE_WRITE, () => this.dialog.getByRole('button', { name: 'Save Barcode' }).click(), 8_000);
    await this.page.waitForTimeout(600);
    const errors = (await this.page.locator('[role=alert], [data-sonner-toast], [role=status]').allInnerTexts().catch(() => [])).join(' | ');
    return { write, errors };
  }

  async closeDialog() {
    const d = this.page.getByRole('dialog').filter({ hasText: /Edit Barcode|Print Label/ });
    if (await d.isVisible().catch(() => false)) await d.getByRole('button', { name: /Cancel|Close dialog/ }).first().click({ timeout: 5000 }).catch(() => this.page.keyboard.press('Escape'));
  }
}
