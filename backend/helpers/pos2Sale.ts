/**
 * One POS 2 sale of an SW product (cash, exact amount), used by section 13 to
 * create orders to return or exchange. Records the order for the clean-up.
 */
import { expect, type Page } from '@playwright/test';
import { Pos2Page } from '../pages/SalesPages.ts';
import { recordOrder, type SaleProduct } from './sales.ts';

export async function pos2Sale(page: Page, section: string, prod: SaleProduct, qty = 1) {
  const p2 = new Pos2Page(page);
  await p2.goto();
  await p2.newCart();
  await p2.find(prod.name);
  await p2.add(prod.name, qty);
  const r = await p2.pay();
  expect(r.write?.status ?? 0, `POS 2 sale: ${JSON.stringify(r.write?.json)?.slice(0, 200)}`).toBeLessThan(300);
  expect(r.orderNo, 'order number').toBeTruthy();
  recordOrder(section, r.orderNo!, 'pos2', { product: prod.name });
  return { orderNo: r.orderNo!, total: await Promise.resolve(prod.price * qty) };
}
