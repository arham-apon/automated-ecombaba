/**
 * Section 03 clean-up: pause EVERY active "SW PROMO" promotion (not only this
 * run's), then write off and archive the SW PROMO product.
 */
import type { Page } from '@playwright/test';
import type { Entry } from '../helpers/registry.ts';
import { ApiAudit } from '../helpers/api-audit.ts';
import { PromotionsPage } from '../pages/PromotionsPage.ts';
import { cleanupInventory } from './inventory.ts';

export async function cleanupPromotions(page: Page, items: Entry[]): Promise<string[]> {
  const log: string[] = [];
  const api = new ApiAudit(page);
  const all = ((await api.get<any>('/admin/coupons?per_page=200')).json?.data ?? []) as any[];
  const pm = new PromotionsPage(page);
  for (const c of all.filter((x) => String(x.title ?? '').startsWith('SW PROMO') && x.is_active)) {
    try {
      await pm.goto();
      await pm.search(c.code ?? c.title);
      await pm.open(c.title);
      const w = await pm.detailAction('Pause Promotion');
      await pm.closeDetail();
      log.push(`promotion "${c.title}": ${w && w.status < 300 ? 'paused' : `NOT paused (HTTP ${w?.status ?? 'not sent'})`}`);
    } catch (e) {
      log.push(`promotion "${c.title}": error ${(e as Error).message.slice(0, 80)}`);
    }
  }
  const after = ((await api.get<any>('/admin/coupons?per_page=200')).json?.data ?? []) as any[];
  const stillActive = after.filter((x) => String(x.title ?? '').startsWith('SW PROMO') && x.is_active).map((x) => x.title);
  log.push(`SW PROMO still active: ${stillActive.length ? stillActive.join(', ') : 'none'}`);
  log.push(`SW PROMO promotions created this run: ${items.filter((i) => i.kind === 'promotion').length} (paused, kept)`);
  api.dispose();
  return [...log, ...(await cleanupInventory(page, items.filter((i) => i.kind === 'product')))];
}
