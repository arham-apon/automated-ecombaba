/**
 * Section 05 clean-up: write off + archive SW AC Tee, then dismiss any
 * still-open alerts that name its SKU (only this run's SW product).
 */
import type { Page } from '@playwright/test';
import type { Entry } from '../helpers/registry.ts';
import { ActionCenterPage } from '../pages/ActionCenterPage.ts';
import { cleanupInventory } from './inventory.ts';

export async function cleanupActionCenter(page: Page, items: Entry[]): Promise<string[]> {
  const log = await cleanupInventory(page, items.filter((i) => i.kind === 'product'));
  const ac = new ActionCenterPage(page);
  for (const e of items.filter((i) => i.kind === 'product' && i.meta?.sku)) {
    const sku = String(e.meta!.sku);
    for (let i = 0; i < 5; i++) {
      await ac.goto();
      const card = ac.cards().filter({ hasText: sku }).first();
      if ((await card.count()) === 0) break;
      const r = await ac.act(card, 'Dismiss');
      log.push(`alert for ${sku}: dismissed (HTTP ${r.write?.status ?? 'not sent'})`);
    }
  }
  return log;
}
