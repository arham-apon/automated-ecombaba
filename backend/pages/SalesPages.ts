/**
 * Page objects for Orders, Customers, Returns, POS, POS 2 and New Social Order.
 * Locators use what a person sees (roles, labels, placeholders, button text).
 */
import { expect, type Locator, type Page } from '@playwright/test';
import { escapeRe, gotoAdmin, mutation, type Mutation } from './common.ts';
import { ORDER_NO } from '../helpers/sales.ts';

const ORDER_WRITE = /\/api\/v1\/admin\/(orders|pos|social|social-commerce|checkout)(\/|$)/;
const RETURN_WRITE = /\/api\/v1\/admin\/.*(return|exchange|refund)/;
const CUSTOMER_WRITE = /\/api\/v1\/admin\/customers(\/|$)/;

/** "All orders 84" / "All (36)" → { 'All orders': 84 } */
function countsFrom(texts: string[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const t of texts) {
    const m = t.replace(/\s+/g, ' ').trim().match(/^(.+?)\s*\(?(\d+)\)?$/);
    if (m) out[m[1].trim()] = Number(m[2]);
  }
  return out;
}

/* ═══════════════ Orders ═══════════════ */
export class OrdersPage {
  readonly main: Locator;
  readonly tabs: Locator;
  readonly search: Locator;
  readonly rows: Locator;
  constructor(readonly page: Page) {
    this.main = page.locator('main').last();
    this.tabs = page.getByRole('navigation', { name: 'Order status filters' });
    this.search = page.getByRole('textbox', { name: 'Search orders' });
    this.rows = page.getByRole('region', { name: 'Orders list' }).locator('tbody tr');
  }
  async goto(query = '') {
    await page_goto(this.page, `/admin/orders${query}`);
    await expect(this.tabs).toBeVisible({ timeout: 30_000 });
    await this.page.waitForTimeout(1200);
  }
  async tabCounts() {
    return countsFrom(await this.tabs.getByRole('button').allInnerTexts());
  }
  async tab(name: string) {
    await this.tabs.getByRole('button', { name: new RegExp(`^${escapeRe(name)} \\d+$`) }).click();
    await this.page.waitForTimeout(1500);
  }
  async doSearch(text: string) {
    await this.search.fill(text);
    await this.page.waitForTimeout(1800);
  }
  /** "1–20 of 84" → 84 */
  async total(): Promise<number> {
    const t = (await this.main.innerText()).replace(/\s+/g, ' ');
    return Number(t.match(/\d+–\d+ of (\d+)/)?.[1] ?? (t.match(/\b0 of 0\b/) ? 0 : NaN));
  }
  rowFor(orderNo: string): Locator {
    return this.page.getByRole('row', { name: new RegExp(`Select order ${escapeRe(orderNo)}`) });
  }
  drawer(orderNo?: string): Locator {
    return orderNo ? this.page.getByRole('dialog', { name: orderNo }) : this.page.getByRole('dialog').filter({ has: this.page.getByRole('region', { name: 'Order command summary' }) });
  }
  async open(orderNo: string): Promise<Locator> {
    await this.doSearch(orderNo);
    await this.page.getByRole('button', { name: `View ${orderNo}` }).first().click();
    const d = this.drawer(orderNo);
    await expect(d).toBeVisible({ timeout: 15_000 });
    await this.page.waitForTimeout(800);
    return d;
  }
  /** Total / Paid / Due from the order window summary. */
  async money(d: Locator): Promise<{ total: number; paid: number; due: number; status: string }> {
    const t = (await d.getByRole('region', { name: 'Order command summary' }).innerText()).replace(/\s+/g, ' ');
    const n = (k: string) => Number((t.match(new RegExp(`${k}\\s*৳([\\d,.]+)`, 'i'))?.[1] ?? 'NaN').replace(/,/g, ''));
    return { total: n('Total'), paid: n('Paid'), due: n('Due'), status: t.match(/\b(pending|confirmed|shipped|delivered|returned|cancelled|partially_returned)\b/i)?.[1]?.toLowerCase() ?? '' };
  }
  /** Cancel from the order window; answers any confirm / reason step. */
  async cancel(orderNo: string, reason = 'SW clean-up'): Promise<Mutation | null> {
    if (!(await this.search.isVisible().catch(() => false))) await this.goto();
    const d = await this.open(orderNo);
    const btn = d.getByRole('button', { name: 'Cancel Order' });
    if (!(await btn.isVisible().catch(() => false))) return null;
    return mutation(this.page, ORDER_WRITE, async () => {
      await btn.click();
      const c = this.page.getByRole('alertdialog').or(this.page.getByRole('dialog').filter({ hasText: /cancel/i })).last();
      if (await c.isVisible({ timeout: 2000 }).catch(() => false)) {
        const box = c.getByRole('textbox').first();
        if (await box.isVisible().catch(() => false)) await box.fill(reason);
        await c.getByRole('button', { name: /cancel order|confirm|yes|cancel it/i }).last().click();
      }
    });
  }
}

async function page_goto(page: Page, path: string) {
  await page.goto(path, { waitUntil: 'domcontentloaded' });
}

/* ═══════════════ Customers ═══════════════ */
export class CustomersPage {
  readonly main: Locator;
  readonly search: Locator;
  readonly rows: Locator;
  readonly newDialog: Locator;
  constructor(readonly page: Page) {
    this.main = page.locator('main').last();
    this.search = page.getByRole('textbox', { name: 'Search phone, name or email' });
    this.rows = this.main.locator('table tbody tr');
    this.newDialog = page.getByRole('dialog', { name: 'New Customer' });
  }
  async goto() {
    await gotoAdmin(this.page, '/admin/customers', 'Customers');
    await expect(this.rows.first()).toBeVisible({ timeout: 20_000 });
    await this.page.waitForTimeout(800);
  }
  async subtitleCount(): Promise<number> {
    return Number((await this.main.getByText(/\d+ customers across/).first().innerText()).match(/(\d+)/)![1]);
  }
  async chipCounts() {
    const chips = this.main.getByRole('button', { name: /^(All|POS|Website|Social|Has due) \(\d+\)$/ });
    return countsFrom(await chips.allInnerTexts());
  }
  async chip(name: string) {
    await this.main.getByRole('button', { name: new RegExp(`^${escapeRe(name)} \\(`) }).click();
    await this.page.waitForTimeout(1500);
  }
  async doSearch(text: string) {
    await this.search.fill(text);
    await this.page.waitForTimeout(1600);
  }
  row(name: string): Locator {
    return this.page.getByRole('row', { name: new RegExp(`^Select ${escapeRe(name)} `) });
  }
  async openDetails(name: string): Promise<Locator> {
    await this.row(name).getByRole('button', { name: 'Actions' }).click();
    await this.row(name).getByRole('button', { name: 'View details' }).click();
    const d = this.page.getByRole('dialog', { name });
    await expect(d).toBeVisible({ timeout: 10_000 });
    return d;
  }
  async openNew() {
    await this.main.getByRole('button', { name: 'New Customer' }).click();
    await expect(this.newDialog).toBeVisible();
  }
  async fillNew(f: { name?: string; phone?: string; email?: string; district?: string }) {
    const d = this.newDialog;
    if (f.name !== undefined) await d.getByRole('textbox', { name: 'Customer full name' }).fill(f.name);
    if (f.phone !== undefined) await d.getByRole('textbox', { name: '01712345678' }).fill(f.phone);
    if (f.email !== undefined) await d.getByRole('textbox', { name: 'customer@example.com' }).fill(f.email);
    if (f.district) await d.getByRole('combobox').first().selectOption({ label: f.district });
  }
  async saveNew(): Promise<Mutation | null> {
    // The save button inside the dialog is labelled "New Customer".
    return mutation(this.page, CUSTOMER_WRITE, () => this.newDialog.getByRole('button', { name: /^(save|create|add|new customer)/i }).last().click());
  }
  async closeNew() {
    if (await this.newDialog.isVisible().catch(() => false)) await this.newDialog.getByRole('button', { name: 'Close' }).first().click();
  }
}

/* ═══════════════ Returns ═══════════════ */
export class ReturnsPage {
  readonly main: Locator;
  readonly search: Locator;
  readonly rows: Locator;
  readonly dialog: Locator;
  constructor(readonly page: Page) {
    this.main = page.locator('main').last();
    this.search = page.getByRole('textbox', { name: 'Request no., order, customer or phone' });
    this.rows = this.main.locator('table tbody tr');
    this.dialog = page.getByRole('dialog', { name: /Record (Return|Exchange)/ });
  }
  async goto() {
    await gotoAdmin(this.page, '/admin/returns', 'Returns Ledger');
    await this.page.waitForTimeout(1500);
  }
  async subtitleCount(): Promise<number> {
    return Number((await this.main.getByText(/\d+ returns and exchanges/).first().innerText()).match(/(\d+)/)![1]);
  }
  async chipCounts() {
    return countsFrom(await this.main.getByRole('button', { name: /^(All|Returns|Exchanges) \(\d+\)$/ }).allInnerTexts());
  }
  async chip(name: 'All' | 'Returns' | 'Exchanges') {
    await this.main.getByRole('button', { name: new RegExp(`^${name} \\(`) }).click();
    await this.page.waitForTimeout(1500);
  }
  async doSearch(text: string) {
    await this.search.fill(text);
    await this.page.waitForTimeout(1600);
  }
  /** Opens New return / New exchange and picks the order. */
  async start(kind: 'return' | 'exchange', orderNo: string) {
    await this.main.getByRole('button', { name: kind === 'return' ? 'New return' : 'New exchange' }).click();
    await expect(this.dialog).toBeVisible();
    await this.dialog.getByRole('textbox').first().fill(orderNo);
    await this.page.waitForTimeout(1500);
    await this.dialog.getByText(orderNo, { exact: true }).first().click();
    await expect(this.dialog.getByRole('button', { name: 'Change order' })).toBeVisible({ timeout: 10_000 });
  }
  /** Each returnable line: name, "N returnable", current qty, and its − / + buttons. */
  line(productName: string): Locator {
    return this.dialog.locator('div, li, tr').filter({ has: this.page.locator('strong', { hasText: new RegExp(`^${escapeRe(productName)}$`) }) }).filter({ has: this.page.getByRole('button', { name: '+' }) }).last();
  }
  async returnable(productName: string): Promise<number> {
    return Number((await this.line(productName).innerText()).match(/(\d+) returnable/)?.[1] ?? NaN);
  }
  async setQty(productName: string, qty: number) {
    const line = this.line(productName);
    const current = () => line.evaluate((el) => Number([...el.querySelectorAll('*')].map((x) => x.textContent?.trim()).find((t) => /^\d+$/.test(t ?? '')) ?? 0));
    for (let i = 0; i < 20 && (await current()) > qty; i++) await line.getByRole('button', { name: '-' }).click();
    for (let i = 0; i < 20 && (await current()) < qty; i++) {
      const plus = line.getByRole('button', { name: '+' });
      if (await plus.isDisabled()) break;
      await plus.click();
    }
    return current();
  }
  async reason(text: string) {
    const box = this.dialog.getByRole('textbox', { name: /Note|Specify reason/ }).first();
    await box.fill(text);
  }
  async payout(method: 'Cash' | 'bKash' | 'Nagad' | 'Bank' | 'Bank Transfer') {
    await this.dialog.getByRole('combobox').last().selectOption({ label: method });
  }
  async payoutOptions(): Promise<string[]> {
    return (await this.dialog.getByRole('combobox').last().locator('option').allInnerTexts()).map((s) => s.trim());
  }
  async complete(): Promise<Mutation | null> {
    return mutation(this.page, RETURN_WRITE, () => this.dialog.getByRole('button', { name: /^Complete (Return|Exchange)$/ }).click(), 15_000);
  }
  async close() {
    if (await this.dialog.isVisible().catch(() => false)) await this.dialog.getByRole('button', { name: 'Close' }).first().click();
  }
}

/* ═══════════════ Classic POS ═══════════════ */
export class PosPage {
  readonly main: Locator;
  readonly search: Locator;
  constructor(readonly page: Page) {
    this.main = page.locator('main').last();
    this.search = page.getByRole('textbox', { name: /Search products by name, SKU/ });
  }
  async goto() {
    await page_goto(this.page, '/admin/pos');
    await expect(this.page.getByRole('region', { name: 'Products' })).toBeVisible({ timeout: 30_000 });
    await this.page.waitForTimeout(1200);
    await this.autoPrintOff();
  }
  async autoPrintOff() {
    const box = this.page.getByRole('checkbox', { name: /auto-?print/i });
    if ((await box.count()) && (await box.first().isChecked().catch(() => false))) await box.first().uncheck({ force: true }).catch(() => {});
  }
  tile(name: string): Locator {
    return this.page.getByRole('region', { name: 'Products' }).getByRole('button', { name: new RegExp(`^Add ${escapeRe(name)}(,|$)`) });
  }
  async find(text: string) {
    await this.search.fill(text);
    await this.page.waitForTimeout(1500);
  }
  async availableCount(): Promise<number> {
    return Number((await this.page.getByRole('region', { name: 'Products' }).getByText(/\d+ available/).first().innerText()).match(/(\d+)/)![1]);
  }
  async add(name: string, times = 1) {
    await this.find(name);
    for (let i = 0; i < times; i++) {
      await this.tile(name).first().click();
      await this.page.waitForTimeout(400);
    }
  }
  cartRows(): Locator {
    return this.main.locator('table').filter({ has: this.page.getByRole('columnheader', { name: 'Item Description' }) }).locator('tbody tr');
  }
  /** Order Discount · Transport · Cash · Card · bKash · Nagad (page order). */
  money(field: 'discount' | 'transport' | 'cash' | 'card' | 'bkash' | 'nagad'): Locator {
    const idx = { discount: 0, transport: 1, cash: 2, card: 3, bkash: 4, nagad: 5 }[field];
    return this.main.getByRole('spinbutton').nth(idx);
  }
  async totals(): Promise<Record<string, number>> {
    const t = (await this.main.innerText()).replace(/\s+/g, ' ');
    const n = (re: RegExp) => Number((t.match(re)?.[1] ?? 'NaN').replace(/,/g, ''));
    return { subtotal: n(/Sub Total ৳([\d,.]+)/), total: n(/\bTotal ৳([\d,.]+)/), paid: n(/Total Paid ৳([\d,.]+)/), due: n(/Due ৳([\d,.]+)/), change: n(/Change(?: Due)? ৳([\d,.]+)/i) };
  }
  dateBox(): Locator {
    return this.main.locator('input[type=date]').first();
  }
  async customer(f: { name?: string; mobile?: string; address?: string; note?: string }) {
    if (f.name !== undefined) await this.main.getByRole('textbox', { name: 'Customer Name' }).fill(f.name);
    if (f.mobile !== undefined) await this.main.getByRole('textbox', { name: 'Mobile No' }).fill(f.mobile);
    if (f.address !== undefined) await this.main.getByRole('textbox', { name: 'Address' }).fill(f.address);
    if (f.note !== undefined) await this.main.getByRole('textbox', { name: 'Optional note for this offline sale' }).fill(f.note);
  }
  completeButton(): Locator {
    return this.main.getByRole('button', { name: 'Complete Sale' });
  }
  /** Presses Complete Sale; returns the order number from the save response or the success window. */
  async complete(): Promise<{ write: Mutation | null; orderNo?: string; screen: string }> {
    const write = await mutation(this.page, ORDER_WRITE, () => this.completeButton().click(), 20_000);
    await this.page.waitForTimeout(1500);
    const screen = (await this.page.locator('body').innerText()).replace(/\s+/g, ' ');
    const fromJson = JSON.stringify(write?.json ?? '').match(ORDER_NO)?.[0];
    return { write, orderNo: fromJson ?? screen.match(ORDER_NO)?.[0], screen };
  }
  async closeSuccess() {
    const btn = this.page.getByRole('button', { name: /new sale|close|done|start new/i }).last();
    if (await btn.isVisible({ timeout: 2000 }).catch(() => false)) await btn.click();
    await this.page.keyboard.press('Escape').catch(() => {});
  }
  async clearCart() {
    const b = this.main.getByRole('button', { name: 'Clear Cart' });
    if (await b.isVisible().catch(() => false)) await b.click();
  }
}

/* ═══════════════ POS 2 ═══════════════ */
export class Pos2Page {
  readonly main: Locator;
  readonly search: Locator;
  constructor(readonly page: Page) {
    this.main = page.locator('main').last();
    this.search = page.getByRole('textbox', { name: 'পণ্যের নাম, SKU বা বারকোড লিখুন' });
  }
  async goto() {
    await page_goto(this.page, '/admin/pos2');
    await expect(this.search).toBeVisible({ timeout: 30_000 });
    await this.page.waitForTimeout(1500);
  }
  cards(): Locator {
    return this.main.locator('article').filter({ has: this.page.getByRole('heading', { level: 3 }) });
  }
  card(name: string): Locator {
    return this.cards().filter({ has: this.page.getByRole('heading', { level: 3, name, exact: true }) });
  }
  async counter(): Promise<number> {
    return Number(((await this.main.getByText(/টি পণ্য/).first().innerText()).match(/[\d০-৯]+/)?.[0] ?? 'NaN').replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d))));
  }
  async find(text: string) {
    await this.search.fill(text);
    await this.page.waitForTimeout(1500);
  }
  async add(name: string, times = 1) {
    for (let i = 0; i < times; i++) {
      await this.card(name).getByRole('button', { name: 'কার্টে যোগ করুন' }).click();
      await this.page.waitForTimeout(500);
    }
  }
  /** Card price and stock, e.g. "SKU: X স্টক 8 ৳350". */
  async cardInfo(name: string): Promise<{ price: number; stock: number }> {
    const t = (await this.card(name).innerText()).replace(/\s+/g, ' ');
    const bn = (s?: string) => Number((s ?? 'NaN').replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d))).replace(/,/g, ''));
    return { price: bn(t.match(/৳([\d০-৯,.]+)/)?.[1]), stock: bn(t.match(/স্টক ([\d০-৯]+)/)?.[1]) };
  }
  payButton(): Locator {
    return this.page.getByRole('button', { name: /^ক্যাশ ৳/ });
  }
  async payTotal(): Promise<number> {
    const t = await this.payButton().innerText().catch(() => '');
    return Number((t.match(/৳([\d,.]+)/)?.[1] ?? 'NaN').replace(/,/g, ''));
  }
  async pay(): Promise<{ write: Mutation | null; orderNo?: string; screen: string }> {
    const write = await mutation(this.page, ORDER_WRITE, () => this.payButton().click(), 20_000);
    await this.page.waitForTimeout(1500);
    const screen = (await this.page.locator('body').innerText()).replace(/\s+/g, ' ');
    return { write, orderNo: JSON.stringify(write?.json ?? '').match(ORDER_NO)?.[0] ?? screen.match(ORDER_NO)?.[0], screen };
  }
  async newCart() {
    await this.page.getByRole('button', { name: '+', exact: true }).first().click();
    await this.page.waitForTimeout(600);
  }
  cartTabs(): Locator {
    return this.page.getByRole('button', { name: /^[\d০-৯]+ · / });
  }
  async mode(name: 'খুচরা' | 'পাইকারি') {
    await this.page.getByRole('button', { name, exact: true }).click();
    await this.page.waitForTimeout(800);
  }
  async emptyCarts() {
    // Remove every line: minus buttons until the pay button disappears.
    for (let i = 0; i < 30; i++) {
      const minus = this.page.getByRole('button', { name: /কমান|minus|−|-/i }).first();
      if (!(await this.payButton().isVisible().catch(() => false))) break;
      if (!(await minus.isVisible().catch(() => false))) break;
      await minus.click().catch(() => {});
      await this.page.waitForTimeout(200);
    }
  }
}

/* ═══════════════ New Social Order ═══════════════ */
export class SocialOrderPage {
  readonly main: Locator;
  readonly search: Locator;
  constructor(readonly page: Page) {
    this.main = page.locator('main').last();
    this.search = page.getByRole('textbox', { name: 'Search products by SKU or Name...' });
  }
  async goto() {
    await gotoAdmin(this.page, '/admin/social-commerce', 'New social order');
    await this.page.waitForTimeout(1500);
  }
  results(): Locator {
    return this.page.getByRole('region', { name: 'Search results' });
  }
  async find(text: string) {
    await this.search.fill(text);
    await this.page.waitForTimeout(2000);
  }
  async add(name: string, times = 1) {
    await this.find(name);
    for (let i = 0; i < times; i++) {
      await this.results().getByRole('button', { name: `Add ${name}` }).first().click();
      await this.page.waitForTimeout(500);
    }
  }
  /** Order summary spinbuttons in page order: Transport cost, Special discount. */
  transport(): Locator {
    return this.main.getByRole('spinbutton').nth(0);
  }
  special(): Locator {
    return this.main.getByRole('spinbutton').nth(1);
  }
  async delivery(f: { phone?: string; name?: string; district?: string; address?: string; email?: string }) {
    // Two phone inputs exist; the first is a hidden copy, so use the visible one.
    if (f.phone !== undefined) await this.main.getByPlaceholder('01XXXXXXXXX').filter({ visible: true }).first().fill(f.phone);
    if (f.name !== undefined) await this.main.getByRole('textbox', { name: 'Customer name *' }).fill(f.name);
    if (f.district) await this.main.getByRole('combobox', { name: 'District *' }).selectOption({ label: f.district });
    if (f.address !== undefined) await this.main.getByRole('textbox', { name: 'Street address *' }).fill(f.address);
    if (f.email !== undefined) await this.main.getByRole('textbox', { name: /Email address/ }).fill(f.email);
  }
  async mode(m: 'পূর্ণ COD' | 'পূর্ণ অগ্রিম' | 'আংশিক অগ্রিম') {
    await this.main.getByRole('group', { name: 'পেমেন্ট পদ্ধতি' }).getByRole('button', { name: new RegExp(`^${m}`) }).click();
    await this.page.waitForTimeout(600);
  }
  confirmButton(): Locator {
    return this.main.getByRole('button', { name: /^Confirm & Save Order/ });
  }
  async total(): Promise<number> {
    return Number(((await this.confirmButton().innerText()).match(/৳([\d,.]+)/)?.[1] ?? 'NaN').replace(/,/g, ''));
  }
  async save(): Promise<{ write: Mutation | null; orderNo?: string; screen: string }> {
    const write = await mutation(this.page, ORDER_WRITE, () => this.confirmButton().click(), 20_000);
    await this.page.waitForTimeout(2000);
    const screen = (await this.page.locator('body').innerText()).replace(/\s+/g, ' ');
    return { write, orderNo: JSON.stringify(write?.json ?? '').match(ORDER_NO)?.[0] ?? screen.match(ORDER_NO)?.[0], screen };
  }
  async errors(): Promise<string> {
    return (await this.page.locator('[role=alert], [data-sonner-toast], [role=status], .text-red-500, .text-red-600, .text-destructive').allInnerTexts().catch(() => [])).join(' | ');
  }
}
