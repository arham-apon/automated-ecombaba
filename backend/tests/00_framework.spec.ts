import { test, expect } from '../fixtures/base.ts';
import { runMCommon } from '../helpers/m-common.ts';

test('FW-01 admin session opens the dashboard', async ({ page, api }) => {
  await page.goto('/admin');
  await expect(page).not.toHaveURL(/\/login/);
  const r = await api.get('/admin/delivery-charges');
  expect(r.status, 'read-only GET with saved session').toBeLessThan(400);
});

test('FW-02 M-common probes run @mobile', async ({ page }) => {
  await page.goto('/admin');
  const results = await runMCommon(page, { reload: false });
  expect(results.length).toBeGreaterThan(5);
});
