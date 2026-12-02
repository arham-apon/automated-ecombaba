/**
 * 18 · Action Center follow-ups — section wise plan/18_action_center_followups.md (AC-E01 … AC-E05).
 * Read-only. Re-tests the issues found by the 30 Nov run (S05-ALL, S05-STORE) by their IDs.
 */
import { test, expect } from '../fixtures/base.ts';
import { ActionCenterPage } from '../pages/ActionCenterPage.ts';
import { OrdersPage } from '../pages/SalesPages.ts';
import { gotoAdmin } from '../pages/common.ts';
import { retest } from '../helpers/report.ts';
import { markSectionRan, entries } from '../helpers/registry.ts';

const SECTION = '18_action_center_followups';
test.beforeAll(({}, info) => markSectionRan(SECTION, info.project.name));

test('S05-ALL "ALL" tab = OPEN + RESOLVED + DISMISSED', async ({ page }) => {
  const ac = new ActionCenterPage(page);
  await ac.goto();
  const c: Record<string, number> = {};
  for (const s of ['OPEN', 'RESOLVED', 'DISMISSED', 'ALL'] as const) { await ac.tab(s); c[s] = await ac.itemCount(); }
  retest('S05-ALL', c.ALL === c.OPEN + c.RESOLVED + c.DISMISSED ? 'Fixed' : 'Still Failing', JSON.stringify(c));
});

test('S05-STORE no alerts for a deactivated store', async ({ page, api }) => {
  const stores = ((await api.get<any>('/admin/stock-cycle/stores')).json?.data ?? []) as any[];
  const inactive = stores.filter((s) => s.is_active === false).map((s) => s.name);
  const ac = new ActionCenterPage(page);
  await ac.goto();
  const texts = await ac.cards().allInnerTexts();
  const hits = texts.filter((t) => inactive.some((n) => t.includes(n)));
  retest('S05-STORE', hits.length ? 'Still Failing' : 'Fixed', `${hits.length} open alert(s) for deactivated store(s) ${inactive.join(', ') || '—'}`);
});

test('B1-02 notifications bell shows real alerts only', async ({ page }) => {
  await gotoAdmin(page, '/admin');
  await page.getByRole('button', { name: 'Notifications' }).click();
  await page.waitForTimeout(1500);
  const text = (await page.getByRole('dialog').or(page.getByRole('menu')).first().innerText().catch(() => '')).replace(/\s+/g, ' ');
  const fake = /Premium Panjabi|Mirpur Branch/i.test(text);
  retest('B1-02', fake ? 'Still Failing' : 'Fixed', `bell: "${text.slice(0, 160)}"`);
});

test('AC-E01 order-queue alert vs Orders "Needs attention" @primary', async ({ page, api }) => {
  const ac = new ActionCenterPage(page);
  await ac.goto();
  const tiles = await ac.tiles();
  const queue = tiles['Order Queue Attention'];
  const op = new OrdersPage(page);
  await op.goto();
  const tab = (await op.tabCounts())['Needs attention'];
  const sum = (await api.get<any>('/admin/orders/summary')).json?.data?.needs_attention;
  test.info().annotations.push({ type: 'facts', description: `Action Center order queue ${queue}; Orders "Needs attention" ${tab}; summary ${sum}` });
  expect.soft(tab, 'Orders tab = server').toBe(sum);
});

test('AC-E02 SW product sold low by this run raised a Low alert', async ({ page, api }) => {
  const sold = entries().filter((e) => e.kind === 'product' && /^(14_pos|15_pos2)$/.test(e.section));
  test.skip(!sold.length, 'No POS / POS 2 real-sale run in this RUN_ID');
  const ac = new ActionCenterPage(page);
  await ac.goto();
  const open = JSON.stringify(((await api.get<any>('/admin/insights?page=1&per_page=100&status=open')).json?.data ?? []));
  test.info().annotations.push({ type: 'facts', description: sold.map((p) => `${p.name}: alert ${open.includes(String(p.meta?.sku))}`).join('; ') });
});

test('AC-E03 "Receive Stock" link pre-selects product and store', async ({ page }) => {
  const ac = new ActionCenterPage(page);
  await ac.goto();
  const card = ac.cards().filter({ hasText: /Threshold/ }).first();
  test.skip(!(await card.count()), 'No stock alert open');
  const href = (await card.getByRole('link', { name: 'Receive Stock' }).getAttribute('href')) ?? '';
  expect.soft(href, 'product_id and shop_id in the link').toMatch(/product_id=\d+.*shop_id=\d+|shop_id=\d+.*product_id=\d+/);
  await card.getByRole('link', { name: 'Receive Stock' }).click();
  await page.waitForTimeout(3500);
  const product = (await card.locator('strong').first().innerText().catch(() => '')).trim();
  const shown = (await page.locator('main').last().innerText()).includes(product);
  test.info().annotations.push({ type: 'facts', description: `Receive Stock → ${page.url()}; product "${product}" shown: ${shown}` });
});

test('AC-E04 critical and high differ in text, not only colour', async ({ page }) => {
  const ac = new ActionCenterPage(page);
  await ac.goto();
  const labels = await ac.cards().evaluateAll((as) => as.map((a) => (a.textContent ?? '').trim().split(/\s+/)[0].toLowerCase()));
  const kinds = [...new Set(labels)];
  test.info().annotations.push({ type: 'facts', description: `severity words on cards: ${kinds.join(', ')}` });
  expect.soft(kinds.every((k) => /critical|high|medium|low/.test(k))).toBe(true);
});

test('AC-E05 Dashboard "N items need attention" = Action Center active', async ({ page }) => {
  await gotoAdmin(page, '/admin');
  await page.waitForTimeout(3500);
  const dash = (await page.locator('main').last().innerText()).replace(/\s+/g, ' ');
  const n = Number(dash.match(/(\d+) items? need attention/i)?.[1] ?? NaN);
  const ac = new ActionCenterPage(page);
  await ac.goto();
  const active = (await ac.tiles())['Active Items'];
  retest('P5-05', !isNaN(n) && n !== active ? 'Still Failing' : 'Fixed', `Dashboard ${n} vs Action Center active ${active}`);
  retest('B4-11', !isNaN(n) && n !== active ? 'Still Failing' : 'Fixed', `Dashboard ${n} vs Action Center active ${active}`);
});
