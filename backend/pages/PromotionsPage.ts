import { expect, type Locator, type Page } from '@playwright/test';
import { escapeRe, gotoAdmin, mutation, type Mutation } from './common.ts';

export const COUPON_WRITE = /\/api\/v1\/admin\/(coupons|promotions)(\/\d+)?(\/[a-z-]+)?$/;

export interface PromoInput {
  type: 'Public Sale' | 'Coupon';
  title: string;
  code?: string;
  discountType?: 'Percentage' | 'Fixed amount';
  amount?: string;
  applyTo?: 'All products' | 'Selected products' | 'Selected subcategories';
  start?: string; // yyyy-mm-dd
  end?: string;
  description?: string;
  products?: string[];
}

export class PromotionsPage {
  readonly main: Locator;
  readonly create: Locator;
  readonly detail: Locator;
  constructor(readonly page: Page) {
    this.main = page.locator('main').last();
    this.create = page.getByRole('dialog', { name: /Create promotion|Edit promotion/i });
    this.detail = page.getByRole('dialog').filter({ has: page.getByRole('heading', { name: 'Promotion details' }) });
  }

  async goto() {
    await gotoAdmin(this.page, '/admin/promotions', 'Promotions');
    await this.page.waitForTimeout(1500);
  }

  /** Each promotion is a button card: "<title> <type> · <code> <dates> <value> <scope> <status> <n> used". */
  card(title: string): Locator {
    return this.main.getByRole('button', { name: new RegExp(`^${escapeRe(title)} (Coupon|Public Sale)`) });
  }

  async cardText(title: string): Promise<string> {
    return (await this.card(title).first().innerText()).replace(/\s+/g, ' ');
  }

  async search(text: string) {
    await this.main.getByPlaceholder('Promotion title or coupon code…').fill(text);
    await this.page.waitForTimeout(900);
  }

  async filter(name: 'All promotions' | 'Public Sale' | 'Coupon') {
    await this.main.getByRole('button', { name, exact: true }).click();
    await this.page.waitForTimeout(800);
  }

  async openCreate() {
    await this.main.getByRole('button', { name: 'Create Promotion' }).click();
    await expect(this.create).toBeVisible();
  }

  async fill(p: PromoInput) {
    const d = this.create;
    await d.getByRole('group', { name: 'Promotion type' }).getByRole('button', { name: new RegExp(`^${p.type}`) }).click();
    await d.getByRole('textbox', { name: 'Campaign title' }).fill(p.title);
    const code = d.getByRole('textbox', { name: 'Coupon code' });
    if (p.code !== undefined && (await code.isVisible().catch(() => false))) await code.fill(p.code);
    if (p.discountType) await d.getByRole('combobox', { name: 'Discount type' }).selectOption({ label: p.discountType });
    if (p.amount !== undefined) await d.getByRole('spinbutton', { name: /Discount amount/ }).fill(p.amount);
    if (p.applyTo) await d.getByRole('combobox', { name: 'Apply promotion to' }).selectOption({ label: p.applyTo });
    if (p.products?.length) {
      for (const name of p.products) {
        const finder = d.getByRole('textbox', { name: /product/i }).or(d.getByPlaceholder(/product/i)).first();
        await finder.fill(name);
        await this.page.waitForTimeout(1000);
        await d.getByText(name, { exact: true }).last().click();
      }
    }
    if (p.start !== undefined) await d.getByRole('textbox', { name: /Start date/ }).fill(p.start);
    if (p.end !== undefined) await d.getByRole('textbox', { name: /End date/ }).fill(p.end);
    if (p.description !== undefined) {
      const desc = d.getByRole('textbox', { name: /Description/ });
      if (!(await desc.isVisible().catch(() => false))) await d.getByText('More options').click();
      await desc.fill(p.description);
    }
  }

  submitButton(): Locator {
    return this.create.getByRole('button', { name: /^(Create Promotion|Save( Promotion| changes)?|Update Promotion)$/i });
  }

  async submit(): Promise<Mutation | null> {
    return mutation(this.page, COUPON_WRITE, () => this.submitButton().click());
  }

  async errors(): Promise<string> {
    return (await this.create.locator('[role=alert], .text-red-500, .text-red-600, .text-destructive, [aria-invalid=true] + *').allInnerTexts().catch(() => [])).join(' | ')
      + ' ' + (await this.page.locator('[data-sonner-toast], [role=status]').allInnerTexts().catch(() => [])).join(' | ');
  }

  async closeCreate() {
    if (await this.create.isVisible().catch(() => false)) await this.create.getByRole('button', { name: 'Close' }).first().click();
  }

  async open(title: string) {
    await this.card(title).first().click();
    await expect(this.detail).toBeVisible();
  }

  async detailAction(action: 'Edit Promotion' | 'Activate Promotion' | 'Pause Promotion' | 'Delete Promotion'): Promise<Mutation | null> {
    return mutation(this.page, COUPON_WRITE, async () => {
      await this.detail.getByRole('button', { name: action }).click();
      const confirm = this.page.getByRole('alertdialog');
      if (await confirm.isVisible({ timeout: 1500 }).catch(() => false)) await confirm.getByRole('button', { name: /delete|confirm|yes|pause|activate/i }).last().click();
    });
  }

  async closeDetail() {
    if (await this.detail.isVisible().catch(() => false)) await this.detail.getByRole('button', { name: 'Close' }).first().click();
  }
}
