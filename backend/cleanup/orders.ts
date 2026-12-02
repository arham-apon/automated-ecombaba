/**
 * Clean-up for the real-sale sections (11, 13, 14, 15, 16).
 * 1. Every SW order of the run:
 *      not delivered (pending / confirmed)   → Cancel Order (reason "SW clean-up")
 *      delivered (POS / POS 2 sales)         → New return of every returnable unit (Cash, "SW clean-up")
 *      already cancelled / fully returned    → nothing to do
 * 2. Then the section's SW products: stock written back to 0 and archived.
 * Customers, returns and exchanges cannot be deleted; they are listed as kept.
 */
import type { Page } from '@playwright/test';
import type { Entry } from '../helpers/registry.ts';
import { ApiAudit } from '../helpers/api-audit.ts';
import { OrdersPage, ReturnsPage } from '../pages/SalesPages.ts';
import { cleanupInventory } from './inventory.ts';
import { orderByNumber } from '../helpers/sales.ts';
import { currentRunId } from '../helpers/registry.ts';

export async function cleanupOrders(page: Page, items: Entry[]): Promise<string[]> {
  const log: string[] = [];
  const api = new ApiAudit(page);
  const orders = items.filter((e) => e.meta?.order === true);
  for (const e of orders) {
    const no = e.name;
    try {
      const o = await orderByNumber(api, no);
      if (!o) { log.push(`order ${no}: not found`); continue; }
      const status = String(o.status);
      if (/cancel/.test(status) || status === 'returned') { log.push(`order ${no}: already ${status}`); continue; }
      if (/pending|confirmed|processing|on_hold/.test(status)) {
        const w = await new OrdersPage(page).cancel(no, `SW clean-up ${currentRunId()}`);
        log.push(`order ${no} (${status}): ${w && w.status < 300 ? 'cancelled' : `NOT cancelled (HTTP ${w?.status ?? 'no Cancel button'})`}`);
        continue;
      }
      // delivered / partially returned → return every returnable unit
      const rp = new ReturnsPage(page);
      await rp.goto();
      await rp.start('return', no);
      const lines = await rp.dialog.locator('strong').allInnerTexts();
      let any = false;
      for (const name of lines) {
        const n = await rp.returnable(name).catch(() => NaN);
        if (n > 0) { await rp.setQty(name, n); any = true; }
      }
      if (!any) { await rp.close(); log.push(`order ${no}: nothing left to return`); continue; }
      await rp.reason(`SW clean-up ${currentRunId()}`);
      await rp.payout('Cash').catch(() => {});
      const w = await rp.complete();
      log.push(`order ${no} (${status}): ${w && w.status < 300 ? 'fully returned (Cash refund recorded)' : `return FAILED (HTTP ${w?.status ?? 'not sent'})`}`);
    } catch (err) {
      log.push(`order ${no}: clean-up error ${(err as Error).message.slice(0, 100)}`);
    }
  }
  const customers = items.filter((e) => e.kind === 'customer');
  if (customers.length) log.push(`customers kept (cannot be deleted): ${customers.map((c) => c.name).join(', ')}`);
  api.dispose();
  return [...log, ...(await cleanupInventory(page, items.filter((e) => e.kind === 'product')))];
}
