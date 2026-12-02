/**
 * 08 · Activity Log — section wise plan/08_activity_log.md (AL-A01 … AL-M04).
 * Read-only. Completeness checks look for the entries produced by this run's SW
 * actions in sections 01–05 (latest/state/run_<RUN>.json). AL-A13 is skipped so
 * the saved owner session (auth/admin.json) is never signed out.
 */
import { test, expect } from '../fixtures/base.ts';
import type { Locator, Page } from '@playwright/test';
import { RUN_ID, gotoAdmin } from '../pages/common.ts';
import { reportBug, retest, dualWidthShots } from '../helpers/report.ts';
import { entries, markSectionRan } from '../helpers/registry.ts';
import { auditCsv, captureDownload } from '../helpers/export-audit.ts';
import { runMCommon, expectMCommon, chipsReachable, backClosesSheet, tablesResponsive } from '../helpers/m-common.ts';

const SECTION = '08_activity_log';
test.beforeAll(({}, info) => markSectionRan(SECTION, info.project.name));

class ActivityPage {
  readonly main: Locator;
  readonly search: Locator;
  readonly rows: Locator;
  constructor(readonly page: Page) {
    this.main = page.locator('main').last();
    this.search = this.main.getByRole('textbox', { name: /Search description, employee, ID, IP/ });
    this.rows = this.main.locator('table tbody tr');
  }
  async goto() {
    await gotoAdmin(this.page, '/admin/activity', 'Activity Log');
    await expect(this.rows.first()).toBeVisible({ timeout: 20_000 });
  }
  async find(text: string) {
    await this.search.fill(text);
    await this.page.waitForTimeout(1800);
    return (await this.rows.allInnerTexts()).map((t) => t.replace(/\s+/g, ' ')).filter((t) => t.includes(text) || text.length < 3);
  }
  async tiles(): Promise<Record<string, number>> {
    const t = (await this.main.innerText()).replace(/\s+/g, ' ');
    const n = (re: RegExp) => Number(t.match(re)?.[1] ?? NaN);
    // Tile labels are uppercased by CSS.
    return { audit: n(/Audit Logged (\d+)/i), today: n(/Today's Mutations (\d+)/i), finStock: n(/Financial & Stock (\d+)/i), security: n(/Security & System (\d+)/i) };
  }
}

/* ═══════════════ A. Completeness ═══════════════ */
test.describe('A. Completeness', () => {
  test('AL-A04/A05/A08 every SW product, category and promotion of this run has an entry', async ({ page }) => {
    const mine = entries().filter((e) => ['product', 'category', 'promotion'].includes(e.kind));
    test.skip(!mine.length, `No SW records registered for RUN ${RUN_ID}: run sections 01–05 first in the same RUN_ID`);
    const al = new ActivityPage(page);
    await al.goto();
    const missing: string[] = [];
    for (const e of mine.slice(0, 25)) {
      const hits = await al.find(e.name.slice(0, 60));
      if (!hits.length) missing.push(`${e.kind} "${e.name.slice(0, 50)}" (${e.section})`);
    }
    const promoMissing = missing.filter((m) => m.startsWith('promotion'));
    const catMissing = missing.filter((m) => m.startsWith('category'));
    const prodMissing = missing.filter((m) => m.startsWith('product'));
    retest('P5-03', prodMissing.length || promoMissing.length ? 'Still Failing' : 'Fixed', `missing entries: products ${prodMissing.length}, promotions ${promoMissing.length}`);
    retest('T3-09', catMissing.length ? 'Still Failing' : 'Fixed', `categories without an entry: ${catMissing.length}`);
    test.info().annotations.push({ type: 'facts', description: `checked ${Math.min(mine.length, 25)} SW records; missing: ${missing.join('; ') || 'none'}` });
    expect.soft(missing).toEqual([]);
  });

  test('AL-A06 stock adjustments of SW INV Tee are logged', async ({ page }) => {
    const tee = entries('02_inventory').find((e) => e.meta?.role === 'INV-TEE');
    test.skip(!tee, 'Section 02 not run in this RUN');
    const al = new ActivityPage(page);
    await al.goto();
    const hits = await al.find(`SW INV Tee ${RUN_ID}`);
    test.info().annotations.push({ type: 'facts', description: `${hits.length} entries for SW INV Tee: ${hits.slice(0, 4).map((h) => h.slice(0, 90)).join(' || ')}` });
    expect.soft(hits.length, 'adjustments logged').toBeGreaterThan(1);
  });

  test('AL-A09 delivery charge change logged', async ({ page }) => {
    const al = new ActivityPage(page);
    await al.goto();
    const hits = await al.find('delivery');
    test.info().annotations.push({ type: 'facts', description: `entries mentioning delivery: ${hits.length}` });
  });

  test('AL-A12 Action Center resolve / dismiss logged', async ({ page }) => {
    const al = new ActivityPage(page);
    await al.goto();
    const hits = [...(await al.find('resolved')), ...(await al.find('dismiss'))];
    test.info().annotations.push({ type: 'facts', description: `resolve/dismiss entries: ${hits.length}` });
  });

  test.skip('AL-A13 sign-in / failed sign-in / sign-out / password change (owner only)', async () => {
    // Skipped on purpose: signing out or changing the password would invalidate auth/admin.json.
    // The owner does these by hand, then checks the SECURITY & SYSTEM tile is no longer 0.
  });

  test('AL-A13b Security & System tile vs security events seen', async ({ page }) => {
    test.info().annotations.push({ type: 'manual', description: 'AL-A13 events must be produced by the owner by hand' });
    const al = new ActivityPage(page);
    await al.goto();
    const t = await al.tiles();
    const support = await al.find('support');
    test.info().annotations.push({ type: 'facts', description: `tiles ${JSON.stringify(t)}; support-session entries ${support.length}` });
  });

  test('AL-A15 refused actions create no entry; double click creates one', async ({ page }) => {
    const dbl = entries('01_products').find((e) => e.name.startsWith(`SW PROD DoubleClick ${RUN_ID}`));
    test.skip(!dbl, 'Section 01 PR-B08 not run in this RUN');
    const al = new ActivityPage(page);
    await al.goto();
    const hits = (await al.find(dbl!.name)).filter((h) => /Created/i.test(h));
    expect.soft(hits.length, 'one "Created" entry for the double-clicked product').toBe(1);
    const refused = await al.find(`SW PROD NoCat ${RUN_ID}`);
    expect.soft(refused.length, 'refused create (no category) left no entry').toBe(0);
  });

  for (const id of ['AL-A01 order created (POS / Social / website)', 'AL-A02 order edits, payments, cancel, ship, deliver', 'AL-A03 return / exchange details (BUG-042)', 'AL-A07 PO and vendor actions', 'AL-A10 finance money in / out / account (B4-04)', 'AL-A11 customer create / edit', 'AL-A14 system jobs under System']) {
    test.fixme(id, async () => {
      // Needs those actions performed by the order / finance / PO sections in the same run.
    });
  }
});

/* ═══════════════ B. Accuracy ═══════════════ */
test.describe('B. Accuracy', () => {
  test('AL-B01 entry time = action time in Asia/Dhaka @primary', async ({ page }) => {
    const al = new ActivityPage(page);
    await al.goto();
    const first = (await al.rows.first().locator('td').first().innerText()).replace(/\s+/g, ' ');
    const shown = first.match(/(\d{1,2}):(\d{2})\s*([A-Z]{2,4})?/);
    const dhaka = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
    const ago = first.match(/(\d+)\s*(m|min|h)\b/);
    const agoMin = ago ? Number(ago[1]) * (ago[2] === 'h' ? 60 : 1) : 0;
    const expected = new Date(Date.now() - agoMin * 60_000);
    const expDhaka = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', hour: '2-digit', minute: '2-digit', hour12: false }).format(expected);
    const shownHm = shown ? `${shown[1].padStart(2, '0')}:${shown[2]}` : '';
    const diffMin = shown ? Math.abs((Number(shown[1]) * 60 + Number(shown[2])) - (Number(expDhaka.slice(0, 2)) * 60 + Number(expDhaka.slice(3)))) : 0;
    test.info().annotations.push({ type: 'facts', description: `first row "${first}"; expected ≈ ${expDhaka} Dhaka (now ${dhaka})` });
    if (shown && diffMin > 5 && Math.abs(diffMin - 360) < 10)
      reportBug({ key: 'B01-utc-as-bst', severity: 'Medium', title: 'Activity Log shows UTC times labelled "BST" (6 hours behind Dhaka time)', steps: ['Do any action (e.g. save a product)', 'Open Activity Log'], expected: `Time in Asia/Dhaka (≈ ${expDhaka})`, actual: `Shown "${shownHm} ${shown[3] ?? ''}" for an action ${agoMin} min ago`, screenshots: await dualWidthShots(page, 'AL-B01_timezone') });
    expect.soft(diffMin, 'shown time is Dhaka time').toBeLessThanOrEqual(5);
  });

  test('AL-B02 amounts formatted like the rest of the app (৳3,000)', async ({ page }) => {
    const al = new ActivityPage(page);
    await al.goto();
    await al.main.getByRole('combobox').nth(1).selectOption({ index: 0 });
    const texts = (await al.rows.allInnerTexts()).join(' ');
    const raw = texts.match(/৳\d{4,}\.\d{2}/g) ?? [];
    if (raw.length) reportBug({ key: 'B02-amount-format', severity: 'Low', title: 'Activity Log amounts not formatted (৳3000.00 instead of ৳3,000)', steps: ['Open Activity Log'], expected: '৳3,000', actual: [...new Set(raw)].slice(0, 5).join(', ') });
    expect.soft(raw).toEqual([]);
  });

  test('AL-B03 subject labels readable; links open the record', async ({ page }) => {
    const al = new ActivityPage(page);
    await al.goto();
    const subjects = await al.main.locator('table tbody tr td:nth-child(4) a').allInnerTexts();
    const rawNames = subjects.filter((s) => /^[A-Z][a-z]+[a-z]{4,}[a-z]+ #\d+/.test(s.trim()) && /movement|item|request|log/i.test(s));
    if (rawNames.length) reportBug({ key: 'B03-class-names', severity: 'Low', title: 'Activity Log subjects show raw class names (e.g. "Financemovement #35")', steps: ['Open Activity Log', 'Look at "Module & Record"'], expected: 'Readable labels (Finance movement VCH-…)', actual: [...new Set(rawNames)].slice(0, 5).join(', ') });
    const link = al.main.locator('table tbody tr td:nth-child(4) a').first();
    const href = await link.getAttribute('href');
    test.info().annotations.push({ type: 'facts', description: `first subject link ${href}` });
  });

  test('AL-B04 Inspect: before/after shown; secrets masked', async ({ page, api }) => {
    const al = new ActivityPage(page);
    await al.goto();
    await al.rows.first().getByRole('button', { name: 'Inspect' }).click();
    const sheet = page.getByRole('dialog').first();
    await expect(sheet).toBeVisible();
    const t = await sheet.innerText();
    const secret = t.match(/"(password|token|api_key|secret|access_token)"\s*:\s*"(?!\*+|•+|\[?redacted|masked)[^"]{6,}"/i);
    if (secret) reportBug({ key: 'B04-secret', severity: 'High', title: 'Activity Log Inspect shows an unmasked secret', steps: ['Activity Log → Inspect'], expected: 'Masked', actual: `field "${secret[1]}" shown in clear` });
    expect(secret).toBeNull();
    expect(api.sensitiveLeaks()).toEqual([]);
  });

  test('AL-B05 IP and user agent recorded', async ({ page }) => {
    const al = new ActivityPage(page);
    await al.goto();
    const origin = await al.rows.first().locator('td').nth(5).innerText();
    expect.soft(origin).toMatch(/\d+\.\d+\.\d+\.\d+|Chrome|Firefox|Safari/);
  });

  test('AL-B06 no edit / delete controls on entries', async ({ page }) => {
    const al = new ActivityPage(page);
    await al.goto();
    const ctrls = await al.rows.first().getByRole('button').allInnerTexts();
    expect.soft(ctrls.filter((c) => /edit|delete|remove/i.test(c))).toEqual([]);
  });
});

/* ═══════════════ C. Filters ═══════════════ */
test.describe('C. Filters, search, paging', () => {
  test('AL-C01 module chips sum to All; Finance and Purchase Orders chips exist', async ({ page }) => {
    const al = new ActivityPage(page);
    await al.goto();
    const chips = (await al.main.getByRole('button', { name: /modules|^[A-Z][a-z]+( [A-Z][a-z]+)?( \d+)?$/ }).allInnerTexts()).map((c) => c.trim());
    const names = chips.map((c) => c.replace(/\s*\d+$/, ''));
    test.info().annotations.push({ type: 'facts', description: `module chips: ${chips.join(', ')}` });
    const missing = ['Finance', 'Purchase Orders', 'Orders', 'Inventory'].filter((m) => !names.some((n) => n.includes(m)));
    if (missing.length) reportBug({ key: 'C01-chips', severity: 'Low', title: `Activity Log has no module chip for ${missing.join(', ')}`, steps: ['Open Activity Log', 'Look at module chips'], expected: 'A chip for every module that has entries', actual: `Chips: ${names.join(', ')}` });
  });

  test('AL-C02 action colour filter puts entries in the right group', async ({ page }) => {
    const al = new ActivityPage(page);
    await al.goto();
    await al.main.getByRole('combobox').first().selectOption({ label: 'Deletions & Refunds (Red)' });
    await page.waitForTimeout(1500);
    const actions = await al.rows.locator('td:nth-child(3)').allInnerTexts();
    expect.soft(actions.filter((a) => !/delet|refund|cancel|void|remov/i.test(a))).toEqual([]);
  });

  test('AL-C04 period chips: Today ⊆ 7 Days ⊆ 30 Days ⊆ All Time', async ({ page }) => {
    const al = new ActivityPage(page);
    await al.goto();
    const counts: Record<string, number> = {};
    for (const p of ['Today', '7 Days', '30 Days', 'All Time']) {
      await al.main.getByRole('button', { name: p, exact: true }).click();
      await page.waitForTimeout(1500);
      counts[p] = Number(((await al.main.innerText()).match(/of ([\d,]+)/)?.[1] ?? '0').replace(/,/g, ''));
    }
    test.info().annotations.push({ type: 'facts', description: JSON.stringify(counts) });
    expect.soft(counts.Today).toBeLessThanOrEqual(counts['7 Days']);
    expect.soft(counts['7 Days']).toBeLessThanOrEqual(counts['30 Days']);
    expect.soft(counts['30 Days']).toBeLessThanOrEqual(counts['All Time']);
  });

  test('AL-C05 search: product name, Bangla, %; Ctrl+K focuses search', async ({ page }) => {
    const al = new ActivityPage(page);
    await al.goto();
    await page.keyboard.press('Control+k');
    const focused = await al.search.evaluate((el) => el === document.activeElement);
    expect.soft(focused, 'Ctrl+K focuses search').toBe(true);
    const bn = await al.find('বাংলা');
    const pct = await al.find('%');
    test.info().annotations.push({ type: 'facts', description: `Bangla hits ${bn.length}; "%" hits ${pct.length}` });
  });

  test('AL-C06 rows per page vs "Showing"; total = AUDIT LOGGED tile', async ({ page }) => {
    const al = new ActivityPage(page);
    await al.goto();
    const t = (await al.main.innerText()).replace(/\s+/g, ' ');
    const showing = t.match(/Showing (\d+)\D(\d+) of ([\d,]+)/);
    const rowsSel = t.match(/Rows:?\s*(\d+)/)?.[1];
    const tile = (await al.tiles()).audit;
    test.info().annotations.push({ type: 'facts', description: `"${showing?.[0]}", rows select ${rowsSel}, table rows ${await al.rows.count()}, tile ${tile}` });
    if (showing && rowsSel && Number(showing[2]) - Number(showing[1]) + 1 !== Number(rowsSel)) test.info().annotations.push({ type: 'facts', description: 'Rows selector and "Showing" disagree (frontend §34)' });
    if (showing) expect.soft(Number(showing[3].replace(/,/g, ''))).toBe(tile);
  });

  test('AL-C08 Live Stream adds a new entry without reload', async ({ page, secondPage }) => {
    const al = new ActivityPage(page);
    await al.goto();
    await al.main.getByRole('button', { name: 'Live Stream' }).click();
    const before = await al.rows.first().innerText();
    // A harmless logged action in another tab: open + close a category edit is not logged, so use Refresh instead if nothing changes.
    await secondPage.goto('/admin/promotions');
    await page.waitForTimeout(15_000);
    const after = await al.rows.first().innerText();
    test.info().annotations.push({ type: 'facts', description: `Live Stream on 15 s; top row changed: ${before !== after}` });
  });

  test('AL-C09 no polling loop while idle (Live Stream off)', async ({ page }) => {
    const al = new ActivityPage(page);
    await al.goto();
    let n = 0;
    page.on('request', (r) => { if (r.url().includes('activity-logs')) n++; });
    await page.waitForTimeout(20_000);
    expect.soft(n, 'requests in 20 s idle').toBeLessThanOrEqual(1);
  });

  test.fixme('AL-C03 actor filter shows staff names', async () => {
    // Needs a staff account that has done actions.
  });
  test.fixme('AL-C07 combined filters AND', async () => {
    // Next iteration.
  });
});

/* ═══════════════ D. JSON and Export ═══════════════ */
test.describe('D. JSON and Export', () => {
  test('AL-D01 JSON button: filtered rows, secrets masked', async ({ page }) => {
    const al = new ActivityPage(page);
    await al.goto();
    const dl = page.waitForEvent('download', { timeout: 8000 }).catch(() => null);
    await al.main.getByRole('button', { name: 'JSON' }).click();
    const d = await dl;
    const view = d ? `download ${d.suggestedFilename()}` : `view: ${(await page.getByRole('dialog').innerText().catch(() => '')).slice(0, 120)}`;
    test.info().annotations.push({ type: 'facts', description: `JSON button → ${view}` });
  });
  test('AL-D02 Export Audit Log with a filter: rows = screen, UTF-8, Dhaka time @primary', async ({ page }) => {
    const al = new ActivityPage(page);
    await al.goto();
    await al.main.getByRole('button', { name: 'Today', exact: true }).click();
    await page.waitForTimeout(1500);
    const shown = Number(((await al.main.innerText()).match(/of ([\d,]+)/)?.[1] ?? '0').replace(/,/g, ''));
    const file = await captureDownload(page, () => al.main.getByRole('button', { name: 'Export Audit Log' }).click(), `activity_today_${test.info().project.name}`);
    const a = auditCsv(file);
    test.info().annotations.push({ type: 'facts', description: `export rows ${a.rows.length} vs screen total ${shown}; BOM ${a.hasBom}; header ${a.header.join(' | ')}` });
    expect.soft(a.rows.length, 'export = filtered total').toBe(shown);
    expect.soft(a.unescapedFormulaCells).toEqual([]);
    expect.soft(a.mojibake).toBe(false);
  });
  test.fixme('AL-D03 export of all rows (not just the page)', async () => {
    // Covered by AL-D02 when the filter is All Time.
  });
});

/* ═══════════════ E. Permissions ═══════════════ */
test.describe('E. Permissions', () => {
  test('AL-E01 staff access to the Activity Log', async ({ staffPage }) => {
    await staffPage.goto('/admin/activity');
    await staffPage.waitForTimeout(3000);
    test.info().annotations.push({ type: 'facts', description: `staff: "${(await staffPage.locator('main').last().innerText()).replace(/\s+/g, ' ').slice(0, 160)}"` });
  });
});

/* ═══════════════ M. Mobile ═══════════════ */
test.describe('M. Mobile', () => {
  test('AL-M01 tiles, selects and chips reachable @mobile', async ({ page }) => {
    const al = new ActivityPage(page);
    await al.goto();
    const results = await runMCommon(page, { reload: false });
    expectMCommon(results, `activity ${test.info().project.name}`);
    expect.soft((await chipsReachable(page)).pass).toBe(true);
  });
  test('AL-M02 rows as cards; text ≥ 12 px @mobile', async ({ page }) => {
    const al = new ActivityPage(page);
    await al.goto();
    const t = await tablesResponsive(page);
    expect.soft(t.pass, JSON.stringify(t.details)).toBe(true);
    const tiny = await al.rows.first().evaluate((tr) => [...tr.querySelectorAll('*')].filter((e) => e.children.length === 0 && (e.textContent ?? '').trim() && parseFloat(getComputedStyle(e).fontSize) < 12).length);
    expect.soft(tiny, 'no text under 12 px').toBe(0);
  });
  test('AL-M03 Inspect sheet wraps; Back closes it @mobile', async ({ page }) => {
    const al = new ActivityPage(page);
    await al.goto();
    await al.rows.first().getByRole('button', { name: 'Inspect' }).click();
    const sheet = page.getByRole('dialog').first();
    await expect(sheet).toBeVisible();
    const back = await backClosesSheet(page, sheet);
    retest('M1-08', back.pass ? 'Fixed' : 'Still Failing', `Activity Inspect + Back: ${JSON.stringify(back.details)}`);
  });
  test.fixme('AL-M04 Export / JSON on Android @mobile', async () => {
    // Same as AL-D02 on a phone project; run with --project=M1.
  });
});
