/**
 * One Classic-POS sale of an SW product, used by sections 13 and 14.
 * Records the order for the clean-up (full return) and returns its number.
 */
import { expect, type Page } from '@playwright/test';
import { PosPage } from '../pages/SalesPages.ts';
import { recordOrder, type SaleProduct } from './sales.ts';
import { reportBug } from './report.ts';

export interface PosSaleOptions {
  qty?: number;
  cash?: number;
  bkash?: number;
  discount?: number;
  transport?: number;
  customer?: { name?: string; mobile?: string; address?: string; note?: string };
}

export async function posSale(page: Page, section: string, prod: SaleProduct, o: PosSaleOptions = {}) {
  const pos = new PosPage(page);
  await pos.goto();
  await pos.clearCart();
  await pos.add(prod.name, o.qty ?? 1);
  if (o.customer) await pos.customer(o.customer);
  if (o.discount !== undefined) await pos.money('discount').fill(String(o.discount));
  if (o.transport !== undefined) await pos.money('transport').fill(String(o.transport));
  const total = (await pos.totals()).total;
  await pos.money('cash').fill(String(o.cash ?? (o.bkash !== undefined ? 0 : total)));
  if (o.bkash !== undefined) await pos.money('bkash').fill(String(o.bkash));
  const r = await pos.complete();
  if (r.write?.status === 422 && /order date/i.test(JSON.stringify(r.write.json))) {
    const max = await pos.dateBox().getAttribute('max').catch(() => null);
    const shown = await pos.dateBox().inputValue().catch(() => '');
    reportBug({
      key: 'POS-date-today', severity: 'High',
      title: 'Classic POS refuses every sale: "The order date field must be a date before or equal to today"',
      steps: ['Open POS (in the morning, Dhaka time)', 'Add a product, pay the exact amount in Cash', 'Complete Sale'],
      expected: 'Sale saved with today\'s date', actual: `HTTP 422. The Date box shows ${shown} (today in Dhaka) but its own limit is max="${max}", one day behind; POS 2 sells normally at the same time`,
      apiProof: r.write.json,
    });
  }
  expect(r.write?.status ?? 0, `POS sale: ${JSON.stringify(r.write?.json)?.slice(0, 200)}`).toBeLessThan(300);
  expect(r.orderNo, 'order number shown').toBeTruthy();
  recordOrder(section, r.orderNo!, 'pos', { product: prod.name });
  await pos.closeSuccess();
  return { pos, orderNo: r.orderNo!, total, screen: r.screen, write: r.write };
}
