/**
 * Restores Delivery Charge to Inside 80 / Outside 80 through the UI and
 * verifies it with GET /api/v1/admin/delivery-charges. Used by the 04 spec's
 * afterAll and again by globalTeardown as a safety net.
 */
import type { Page } from '@playwright/test';
import { ApiAudit } from '../helpers/api-audit.ts';
import { DeliveryChargePage } from '../pages/DeliveryChargePage.ts';

export const BASELINE_DC = { inside: 80, outside: 80 };

export async function readDc(api: ApiAudit): Promise<{ inside: number; outside: number }> {
  const j = (await api.get<any>('/admin/delivery-charges')).json;
  const d = j?.data ?? j;
  return { inside: Number(d?.inside_dhaka), outside: Number(d?.outside_dhaka) };
}

export async function restoreDeliveryCharge(page: Page): Promise<string[]> {
  const api = new ApiAudit(page);
  const dc = new DeliveryChargePage(page);
  await dc.goto();
  let now = await readDc(api);
  const log = [`before restore: ${now.inside} / ${now.outside}`];
  if (now.inside !== BASELINE_DC.inside || now.outside !== BASELINE_DC.outside) {
    await dc.set(String(BASELINE_DC.inside), String(BASELINE_DC.outside));
    const w = await dc.submit();
    log.push(`save → HTTP ${w?.status ?? 'not sent'}`);
    now = await readDc(api);
  }
  const ok = now.inside === BASELINE_DC.inside && now.outside === BASELINE_DC.outside;
  log.push(`after (GET /api/v1/admin/delivery-charges): ${now.inside} / ${now.outside} → ${ok ? 'restored 80 / 80' : 'NOT RESTORED: fix by hand'}`);
  api.dispose();
  return log;
}

export async function cleanupDeliveryCharge(page: Page): Promise<string[]> {
  return restoreDeliveryCharge(page);
}
