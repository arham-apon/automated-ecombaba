import { expect, type Locator, type Page } from '@playwright/test';
import { escapeRe, gotoAdmin, mutation, type Mutation } from './common.ts';

export const STOCK_WRITE = /\/api\/v1\/admin\/(inventory|stock|stock-cycle|stock-adjustments|adjustments|product-batches|batches|stock-transfers)(\/|$)/;

/** /admin/inventory — stock list. Some inventory pages render two <main>; the page one is last. */
export class InventoryPage {
  readonly main: Locator;
  readonly search: Locator;
  readonly chips: Locator;
  readonly rows: Locator;
  constructor(readonly page: Page) {
    this.main = page.locator('main').last();
    this.search = page.getByRole('textbox', { name: /Search or scan inventory/ });
    this.chips = page.getByRole('tablist', { name: 'Stock health filters' });
    this.rows = this.main.locator('table tbody tr');
  }

  async goto() {
    await gotoAdmin(this.page, '/admin/inventory', 'Inventory');
    await expect(this.rows.first()).toBeVisible({ timeout: 20_000 });
    await this.page.waitForTimeout(500);
  }

  row(name: string): Locator {
    return this.page.getByRole('row', { name: new RegExp(`^Select ${escapeRe(name)} `) });
  }

  /** "All (31)" → {All:31, Low:15, Out:3, Reserved:9} */
  async chipCounts(): Promise<Record<string, number>> {
    const out: Record<string, number> = {};
    for (const t of await this.chips.getByRole('button').allInnerTexts()) {
      const m = t.match(/^(\w+)\s*\((\d+)\)/);
      if (m) out[m[1]] = Number(m[2]);
    }
    return out;
  }

  async chip(name: 'All' | 'Low' | 'Out' | 'Reserved') {
    await this.chips.getByRole('button', { name: new RegExp(`^${name} \\(`) }).click();
    await this.page.waitForTimeout(1200);
  }

  async doSearch(text: string, enter = false) {
    await this.search.fill(text);
    if (enter) await this.search.press('Enter');
    await this.page.waitForTimeout(1300);
  }

  /** Column order: select · product · variation · Available · Physical · Location · Reserved · Status · Actions */
  async rowNumbers(name: string): Promise<{ available: number; physical: number; reserved: number; status: string }> {
    const cells = this.row(name).first().locator('td');
    const n = async (i: number) => Number((await cells.nth(i).innerText()).match(/-?\d+/)?.[0] ?? 0);
    return { available: await n(3), physical: await n(4), reserved: await n(6), status: (await cells.nth(7).innerText()).trim() };
  }

  async openActions(name: string): Promise<Locator> {
    const r = this.row(name).first();
    await r.getByRole('button', { name: 'Actions' }).click();
    await this.page.waitForTimeout(400);
    return r;
  }

  movementsPanel(): Locator {
    return this.page.getByRole('complementary').filter({ has: this.page.getByRole('heading', { name: 'Stock movements' }) });
  }
}

/** /admin/inventory/adjust */
export class AdjustPage {
  readonly main: Locator;
  constructor(readonly page: Page) {
    this.main = page.locator('main').last();
  }

  async goto(query = '') {
    await gotoAdmin(this.page, `/admin/inventory/adjust${query}`, 'Adjust Stock');
  }

  qty(): Locator {
    return this.main.getByRole('spinbutton', { name: /Adjustment Quantity/ });
  }
  reason(): Locator {
    return this.main.getByRole('combobox', { name: 'Reason Code' });
  }
  note(): Locator {
    return this.main.getByRole('textbox', { name: 'Reason Note / Memo' });
  }
  confirm(): Locator {
    // Label changes with the quantity ("Confirm Adjustment (-1 units)", "Confirm Write-off …").
    return this.main.getByRole('button', { name: /^Confirm/ });
  }

  /** Search, then click the result line "SKU: <sku>" (the only unambiguous text in a result). */
  async pickProduct(search: string, sku: string) {
    await this.main.getByRole('textbox', { name: 'Search product to adjust' }).fill(search);
    await this.page.waitForTimeout(1500);
    await this.main.getByText(`SKU: ${sku}`).first().click();
    await expect(this.main.getByRole('button', { name: 'Change product' })).toBeVisible({ timeout: 10_000 });
  }

  /** Reads the Stock Balance Preview numbers. */
  async preview(): Promise<Record<string, number>> {
    const t = (await this.main.innerText()).replace(/\s+/g, ' ');
    const n = (re: RegExp) => Number(t.match(re)?.[1] ?? NaN);
    return {
      physical: n(/Current Physical:\s*(-?\d+)/),
      reserved: n(/Active Reserved:\s*(-?\d+)/),
      available: n(/Current Available:\s*(-?\d+)/),
      projectedPhysical: n(/Projected Physical:\s*(-?\d+)/),
      projectedAvailable: n(/Projected Available:\s*(-?\d+)/),
    };
  }

  async fill(q: string, reasonLabel?: string, note?: string) {
    await this.qty().fill(q);
    if (reasonLabel) await this.reason().selectOption({ label: reasonLabel });
    if (note !== undefined) await this.note().fill(note);
  }

  /** Confirm may open a review step; accept it if it does. */
  async submit(): Promise<Mutation | null> {
    return mutation(this.page, STOCK_WRITE, async () => {
      await this.confirm().click();
      const review = this.page.getByRole('dialog').or(this.page.getByRole('alertdialog')).filter({ hasText: /confirm|adjust/i });
      if (await review.isVisible({ timeout: 1500 }).catch(() => false))
        await review.getByRole('button', { name: /confirm|apply|yes/i }).last().click();
    });
  }
}

export class FlowPage {
  readonly main: Locator;
  constructor(readonly page: Page) {
    this.main = page.locator('main').last();
  }
  async goto() {
    await gotoAdmin(this.page, '/admin/inventory/flow', 'Inventory Flow');
    await expect(this.main.getByRole('region', { name: 'Stock health overview' })).toBeVisible({ timeout: 20_000 });
    await this.page.waitForTimeout(800);
  }
  async kpis(): Promise<Record<string, number>> {
    const t = (await this.main.getByRole('region', { name: 'Stock health overview' }).innerText()).replace(/\s+/g, ' ');
    const n = (re: RegExp) => Number(t.match(re)?.[1]?.replace(/,/g, '') ?? NaN);
    return {
      tracked: n(/Tracked Products\s*([\d,]+)/),
      available: n(/Available Saleable\s*([\d,]+)/),
      reserved: n(/Reserved Committed\s*([\d,]+)/),
      low: n(/Low Stock\s*([\d,]+)/),
      out: n(/Out of Stock\s*([\d,]+)/),
    };
  }
  async alertCounts(): Promise<Record<string, number>> {
    const inbox = this.page.getByRole('complementary', { name: 'Operations Inbox' });
    const out: Record<string, number> = {};
    for (const t of await inbox.getByRole('button').allInnerTexts()) {
      const m = t.trim().match(/^(.+?)\s+(\d+)$/);
      if (m) out[m[1]] = Number(m[2]);
    }
    return out;
  }
  rows(): Locator {
    return this.main.locator('table tbody tr');
  }
}
