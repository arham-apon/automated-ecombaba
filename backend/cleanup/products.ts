/**
 * Section 01 clean-up: archive every SW product created in this run
 * (archive is the app's only removal for products) and delete SW
 * categories, children first. Categories that still hold archived
 * SW products are protected by the app and are reported as kept.
 */
import type { Page } from '@playwright/test';
import type { Entry } from '../helpers/registry.ts';
import { ApiAudit } from '../helpers/api-audit.ts';
import { ProductsPage } from '../pages/ProductsPage.ts';
import { CategoriesPage } from '../pages/CatalogPages.ts';
import { currentRunId } from '../helpers/registry.ts';

export async function cleanupProducts(page: Page, items: Entry[], sweepPrefix = 'SW PROD'): Promise<string[]> {
  const log: string[] = [];
  const api = new ApiAudit(page);
  const pp = new ProductsPage(page);
  const cp = new CategoriesPage(page);

  // Sweep: anything named with this RUN_ID counts, even if a test died before registering it.
  const all = ((await api.get<any>('/admin/products?include_inactive=1&page=1&per_page=200')).json?.data ?? []) as any[];
  const ids = new Set<number>(items.filter((e) => e.kind === 'product' && typeof e.id === 'number').map((e) => e.id as number));
  for (const p of all) if (String(p.name).startsWith(sweepPrefix) && String(p.name).includes(currentRunId())) ids.add(p.id);

  for (const id of ids) {
    const p = (await api.get<any>(`/admin/products/${id}`)).json?.data;
    if (!p) { log.push(`product #${id}: not found`); continue; }
    if (!String(p.name).startsWith('SW ')) { log.push(`product #${id} "${p.name}": skipped (not SW data)`); continue; }
    if (p.is_active) {
      try {
        await pp.goto();
        await pp.doSearch(p.name);
        await pp.row(p.name).getByRole('checkbox').check();
        await pp.bulkBar.getByRole('button', { name: 'Archive' }).click();
        await page.waitForTimeout(1500);
      } catch (e) {
        log.push(`product #${id} "${p.name}": archive error ${(e as Error).message.slice(0, 80)}`);
        continue;
      }
    }
    const after = (await api.get<any>(`/admin/products/${id}`)).json?.data;
    log.push(`product #${id} "${String(p.name).slice(0, 60)}": ${after?.is_active === false ? 'archived' : 'STILL ACTIVE'}`);
  }

  const cats = items.filter((e) => e.kind === 'category').reverse();
  for (const c of cats) {
    try {
      await cp.goto();
      if ((await cp.card(c.name).count()) === 0) { log.push(`category "${c.name}": already gone`); continue; }
      const w = await cp.remove(c.name);
      log.push(`category "${c.name}": ${w && w.status < 300 ? 'deleted' : `kept (HTTP ${w?.status ?? 'not sent'}: still holds archived SW products)`}`);
    } catch (e) {
      log.push(`category "${c.name}": error ${(e as Error).message.slice(0, 80)}`);
    }
  }
  api.dispose();
  return log;
}
