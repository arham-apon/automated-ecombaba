import { expect, type Locator, type Page } from '@playwright/test';
import { gotoAdmin } from './common.ts';
import { parseMoney } from '../helpers/api-audit.ts';

export const REPORT_SLUGS = [
  'sales', 'orders', 'branches', 'channels', 'promotions', 'products', 'inventory', 'returns',
  'customers', 'profitability', 'geography', 'fulfillment', 'business-health', 'weekly-review', 'forecast',
] as const;
export type ReportSlug = (typeof REPORT_SLUGS)[number];

export class ReportPage {
  readonly main: Locator;
  constructor(readonly page: Page) {
    this.main = page.locator('main').last();
  }

  async goto(slug: string, query = '') {
    await this.page.goto(`/admin/reports/${slug}${query}`, { waitUntil: 'domcontentloaded' });
    await expect(this.main.getByRole('button', { name: 'Switch report' }).or(this.main.getByRole('heading', { level: 1 })).first()).toBeVisible({ timeout: 30_000 });
    await this.page.waitForTimeout(2500);
  }

  async text(): Promise<string> {
    return (await this.main.innerText()).replace(/\s+/g, ' ');
  }

  /** KPI region: "Net Sales ৳4,545 -84.3% Gross Sales ৳4,970 Orders 10 …" → {Net Sales: 4545, …} */
  async kpis(): Promise<Record<string, number>> {
    const region = this.main.getByRole('region', { name: 'Key Performance Indicators' });
    if (!(await region.count())) return {};
    const t = (await region.innerText()).replace(/\s+/g, ' ');
    const out: Record<string, number> = {};
    const re = /([A-Z][A-Za-z.&' ]+?)\s+(৳?-?[\d,]+(?:\.\d+)?%?)(?:\s+[-+]?[\d.]+%)?(?=\s+[A-Z]|$)/g;
    for (const m of t.matchAll(re)) out[m[1].trim()] = parseMoney(m[2]);
    return out;
  }

  /** Reads a table (by header text) into objects keyed by column header. */
  async table(headerHas: string): Promise<Record<string, string>[]> {
    const table = this.main.locator('table').filter({ has: this.page.getByRole('columnheader', { name: headerHas }) }).first();
    if (!(await table.count())) return [];
    return table.evaluate((t) => {
      const heads = [...t.querySelectorAll('thead th, thead [role=columnheader], tr:first-child th')].map((h) => (h.textContent ?? '').trim());
      return [...t.querySelectorAll('tbody tr')].map((tr) => {
        const cells = [...tr.querySelectorAll('td')].map((c) => (c.textContent ?? '').trim());
        return Object.fromEntries(heads.map((h, i) => [h, cells[i] ?? '']));
      });
    });
  }

  exportButton(): Locator {
    return this.main.getByRole('button', { name: 'Export report data' });
  }
}
