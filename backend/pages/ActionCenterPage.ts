import { expect, type Locator, type Page } from '@playwright/test';
import { escapeRe, gotoAdmin, mutation, type Mutation } from './common.ts';

export const INSIGHT_WRITE = /\/api\/v1\/admin\/insights(\/|$)/;

export class ActionCenterPage {
  readonly main: Locator;
  constructor(readonly page: Page) {
    this.main = page.locator('main').last();
  }

  async goto(status: 'OPEN' | 'RESOLVED' | 'DISMISSED' | 'ALL' = 'OPEN') {
    await gotoAdmin(this.page, '/admin/action-center', 'Action Center');
    await expect(this.main.getByText(/\d+ items?/).first()).toBeVisible({ timeout: 20_000 });
    if (status !== 'OPEN') await this.tab(status);
    await this.page.waitForTimeout(600);
  }

  async tiles(): Promise<Record<string, number>> {
    const out: Record<string, number> = {};
    const arts = this.main.locator('article').filter({ has: this.page.locator('p') }).filter({ hasNot: this.page.getByRole('heading', { level: 3 }) });
    for (const t of await arts.allInnerTexts()) {
      const m = t.replace(/\s+/g, ' ').trim().match(/^(.+?) (\d+)$/);
      // Labels are uppercased by CSS; normalise to Title Case keys used by the tests.
      if (m) out[m[1].toLowerCase().replace(/(^|[\s&])\w/g, (c) => c.toUpperCase())] = Number(m[2]);
    }
    return out;
  }

  async tab(name: 'OPEN' | 'RESOLVED' | 'DISMISSED' | 'ALL') {
    await this.main.getByRole('button', { name, exact: true }).click();
    await this.page.waitForTimeout(1200);
  }

  async severity(label: 'All Severities' | 'Critical' | 'High' | 'Medium' | 'Low') {
    await this.main.getByRole('combobox').first().selectOption({ label });
    await this.page.waitForTimeout(1200);
  }

  async itemCount(): Promise<number> {
    return Number((await this.main.getByText(/^\d+ items?$/).first().innerText()).match(/\d+/)![0]);
  }

  cards(): Locator {
    return this.main.locator('article').filter({ has: this.page.getByRole('heading', { level: 3 }) });
  }

  card(text: string | RegExp): Locator {
    return this.cards().filter({ has: this.page.getByRole('heading', { level: 3, name: typeof text === 'string' ? new RegExp(escapeRe(text)) : text }) });
  }

  async act(card: Locator, action: 'Resolve' | 'Dismiss'): Promise<{ write: Mutation | null; confirmed: boolean }> {
    let confirmed = false;
    const write = await mutation(this.page, INSIGHT_WRITE, async () => {
      await card.getByRole('button', { name: action }).click();
      const c = this.page.getByRole('alertdialog').or(this.page.getByRole('dialog'));
      if (await c.isVisible({ timeout: 1500 }).catch(() => false)) {
        confirmed = true;
        await c.getByRole('button', { name: new RegExp(action, 'i') }).last().click();
      }
    });
    return { write, confirmed };
  }
}
