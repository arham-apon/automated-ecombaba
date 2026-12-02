/**
 * Section 02 clean-up: write SW INV stock back to 0 (reason "Data correction",
 * note "SW clean-up") so stock value and alerts are not skewed, then archive.
 */
import type { Page } from '@playwright/test';
import type { Entry } from '../helpers/registry.ts';
import { ApiAudit } from '../helpers/api-audit.ts';
import { AdjustPage } from '../pages/InventoryPages.ts';
import { cleanupProducts } from './products.ts';
import { currentRunId } from '../helpers/registry.ts';

export async function cleanupInventory(page: Page, items: Entry[]): Promise<string[]> {
  const log: string[] = [];
  const api = new ApiAudit(page);
  for (const e of items.filter((x) => x.kind === 'product' && x.id)) {
    const p = (await api.get<any>(`/admin/products/${e.id}`)).json?.data;
    if (!p || !String(p.name).startsWith('SW ')) continue;
    const inv = ((p.inventories ?? p.inventory ?? []) as any[]).reduce((s, i) => s + Number(i.quantity ?? 0), 0);
    if (inv > 0 && e.meta?.sku) {
      try {
        const ap = new AdjustPage(page);
        // Open Adjust Stock pre-filled by id (works for archived products, which the search hides);
        // fall back to searching by name + SKU.
        await ap.goto(`?product_id=${e.id}&shop_id=4`);
        const prefilled = await ap.main.getByRole('button', { name: 'Change product' }).isVisible({ timeout: 4000 }).catch(() => false);
        if (!prefilled) {
          await ap.goto();
          await ap.pickProduct(p.name, String(e.meta.sku));
        }
        await ap.fill(String(-inv), 'Data correction', `SW clean-up ${currentRunId()}`);
        const w = await ap.submit();
        log.push(`stock "${p.name}": −${inv} → ${w && w.status < 300 ? 'written off' : `FAILED (HTTP ${w?.status ?? 'not sent'})`}`);
      } catch (err) {
        log.push(`stock "${p.name}": error ${(err as Error).message.slice(0, 80)}`);
      }
    }
  }
  api.dispose();
  return [...log, ...(await cleanupProducts(page, items, 'SW INV'))];
}
