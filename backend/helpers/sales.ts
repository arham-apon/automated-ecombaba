/**
 * Shared bits for the real-sale sections (11, 13, 14, 15, 16):
 *  - SALES_ON: real-sale tests run only with RUN_SALE_TESTS=true
 *    ("Include real-sale tests" in the Test Desk).
 *  - ensureSaleProduct(): one SW product per section with stock, created once per run.
 *  - recordOrder(): every SW order goes into the run registry so the clean-up can
 *    cancel it (not delivered) or fully return it (delivered).
 */
import { test, expect, type Page } from '@playwright/test';
import { ProductsPage } from '../pages/ProductsPage.ts';
import { AdjustPage } from '../pages/InventoryPages.ts';
import { RUN_ID, record, find } from './registry.ts';
import { dataCreated } from './report.ts';
import type { ApiAudit } from './api-audit.ts';

export const SALES_ON = process.env.RUN_SALE_TESTS === 'true';
export const SALES_OFF_REASON =
  'Real-sale test: makes a real order / payment / refund on the live shop. Tick "Include real-sale tests" (RUN_SALE_TESTS=true) to run it.';

/** Call at the top of a describe block that makes real orders. */
export function realSalesOnly() {
  test.skip(!SALES_ON, SALES_OFF_REASON);
}

export interface SaleProduct {
  id: number;
  name: string;
  sku: string;
  price: number;
}

/** Creates `SW <label> <RUN>` (category 1, cost = price / 2) and gives it `stock` units, once per run. */
export async function ensureSaleProduct(
  page: Page,
  section: string,
  label: string,
  opts: { price?: number; stock?: number; role?: string } = {},
): Promise<SaleProduct> {
  const role = opts.role ?? 'SALE-PRODUCT';
  const price = opts.price ?? 350;
  const existing = find(section, 'product', (e) => e.meta?.role === role);
  if (existing?.id) return { id: Number(existing.id), name: existing.name, sku: String(existing.meta?.sku), price: Number(existing.meta?.price ?? price) };
  const name = `SW ${label} ${RUN_ID}`;
  const sku = `SW${label.replace(/\W/g, '')}-${RUN_ID}`.toUpperCase();
  const pp = new ProductsPage(page);
  await pp.goto();
  await pp.openAdd();
  await pp.fillSingle({ name, category: 'category 1', retail: String(price), cost: String(Math.round(price / 2)), sku });
  const w = await pp.submit();
  expect(w?.status, `create ${name}: ${JSON.stringify(w?.json)?.slice(0, 200)}`).toBeLessThan(300);
  const id = Number(w?.json?.data?.id);
  record({ section, kind: 'product', id, name, project: test.info().project.name, meta: { role, sku, price } });
  const stock = opts.stock ?? 20;
  if (stock) {
    const ap = new AdjustPage(page);
    await ap.goto();
    await ap.pickProduct(name, sku);
    await ap.fill(String(stock), 'Physical count correction', `SW setup ${RUN_ID}`);
    expect((await ap.submit())?.status, 'seed stock').toBeLessThan(300);
  }
  dataCreated(name, false, `id ${id}, ${stock} units; written off and archived in clean-up`);
  return { id, name, sku, price };
}

export type Channel = 'pos' | 'pos2' | 'social' | 'manual';

/** Remember an SW order for the clean-up (cancel if not delivered, otherwise full return). */
export function recordOrder(section: string, orderNo: string, channel: Channel, extra: Record<string, unknown> = {}) {
  record({ section, kind: 'other', name: orderNo, project: test.info().project.name, meta: { order: true, channel, ...extra } });
  dataCreated(orderNo, false, `${channel} order; cancelled or fully returned in clean-up`);
}

/** Finds an order by its number among the newest orders (the list API ignores ?search=). */
export async function orderByNumber(api: ApiAudit, orderNo: string): Promise<any | undefined> {
  for (let p = 1; p <= 5; p++) {
    const rows = ((await api.get<any>(`/admin/orders?page=${p}&per_page=100`)).json?.data ?? []) as any[];
    const hit = rows.find((o) => o.order_number === orderNo);
    if (hit || rows.length < 100) return hit;
  }
  return undefined;
}

/** Physical / reserved / available for a product, from the product API. */
export async function stockOf(api: ApiAudit, productId: number) {
  const p = (await api.get<any>(`/admin/products/${productId}`)).json?.data;
  const inv = (p?.inventories ?? p?.inventory ?? []) as any[];
  return {
    physical: inv.reduce((s, i) => s + Number(i.quantity ?? 0), 0),
    reserved: inv.reduce((s, i) => s + Number(i.reserved ?? 0), 0),
    available: Number(p?.available_stock ?? 0),
  };
}

export const ORDER_NO = /ORD-[A-Z]-\d{10,}/;
