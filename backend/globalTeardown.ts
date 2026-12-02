/**
 * Runs once after every project: cleans SW data recorded in
 * latest/state/run_<RUN_ID>.json, section by section, and writes
 * latest/bugs/section_<nn>_<name>.cleanup.txt for the reporter.
 */
import { chromium, type FullConfig } from '@playwright/test';
import fs from 'node:fs';
import { entries, currentRunId } from './helpers/registry.ts';
import { cleanupProducts } from './cleanup/products.ts';
import { cleanupInventory } from './cleanup/inventory.ts';
import { cleanupPromotions } from './cleanup/promotions.ts';
import { cleanupDeliveryCharge } from './cleanup/deliveryCharge.ts';
import { cleanupActionCenter } from './cleanup/actionCenter.ts';
import { cleanupOrders } from './cleanup/orders.ts';

type Cleaner = (page: import('@playwright/test').Page, items: ReturnType<typeof entries>) => Promise<string[]>;

const CLEANERS: Record<string, Cleaner> = {
  '01_products': cleanupProducts,
  '02_inventory': cleanupInventory,
  '03_promotions': cleanupPromotions,
  '04_delivery_charge': (page) => cleanupDeliveryCharge(page),
  '05_action_center': cleanupActionCenter,
  // Real-sale sections: cancel / fully return SW orders, then write off and archive SW products.
  '11_orders': cleanupOrders,
  '12_customers': cleanupOrders,
  '13_returns_exchanges': cleanupOrders,
  '14_pos': cleanupOrders,
  '15_pos2': cleanupOrders,
  '16_social_orders': cleanupOrders,
};

export default async function globalTeardown(config: FullConfig) {
  if (process.env.SKIP_CLEANUP === 'true') return;
  const all = entries();
  const sections = [...new Set([...all.map((e) => e.section), ...Object.keys(CLEANERS)])];
  const baseURL = (config.projects[0]?.use?.baseURL as string) ?? 'https://app.ecombaba.xyz';
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ storageState: 'auth/admin.json', baseURL, viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.accept().catch(() => {}));
  await page.goto('/admin');
  for (const section of sections) {
    const cleaner = CLEANERS[section];
    if (!cleaner) continue;
    const items = all.filter((e) => e.section === section);
    // Only sweep sections that actually ran in this invocation.
    if (!items.length && !process.env.RAN_SECTIONS?.includes(section)) continue;
    const log = await cleaner(page, items).catch((e) => [`clean-up crashed: ${(e as Error).message}`]);
    fs.mkdirSync('latest/bugs', { recursive: true });
    fs.writeFileSync(`latest/bugs/section_${section}.cleanup.txt`, `RUN ${currentRunId()}\n${log.join('\n')}\n`);
    console.log(`  clean-up ${section}: ${log.length} item(s) → latest/bugs/section_${section}.cleanup.txt`);
  }
  await browser.close();
}
