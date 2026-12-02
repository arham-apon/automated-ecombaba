import type { Locator, Page, Response } from '@playwright/test';

/** Run id (set once in globalSetup, shared by every worker) so SW records are unique and easy to find. */
export { RUN_ID } from '../helpers/registry.ts';

export const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** App pages poll in the background, so never wait for networkidle: wait for the H1 instead. */
export async function gotoAdmin(page: Page, path: string, h1?: string | RegExp) {
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  if (h1) await page.getByRole('heading', { name: h1, level: 1 }).first().waitFor({ timeout: 30_000 });
  await page.waitForTimeout(800);
}

export interface Mutation {
  status: number;
  method: string;
  path: string;
  json: any;
}

/**
 * Clicks and waits for the first non-GET API call matching `path`.
 * Returns null when nothing was sent (blocked client-side) within `ms`.
 */
export async function mutation(page: Page, path: RegExp, action: () => Promise<unknown>, ms = 12_000): Promise<Mutation | null> {
  const p = page
    .waitForResponse((r: Response) => r.request().method() !== 'GET' && path.test(new URL(r.url()).pathname), { timeout: ms })
    .catch(() => null);
  await action();
  const r = await p;
  if (!r) return null;
  return { status: r.status(), method: r.request().method(), path: new URL(r.url()).pathname, json: await r.json().catch(() => null) };
}

/** Collect every non-GET call to `path` during `action` (double-click tests). */
export async function mutationsDuring(page: Page, path: RegExp, action: () => Promise<unknown>, settleMs = 4_000): Promise<Mutation[]> {
  const seen: Mutation[] = [];
  const on = async (r: Response) => {
    if (r.request().method() !== 'GET' && path.test(new URL(r.url()).pathname))
      seen.push({ status: r.status(), method: r.request().method(), path: new URL(r.url()).pathname, json: await r.json().catch(() => null) });
  };
  page.on('response', on);
  await action();
  await page.waitForTimeout(settleMs);
  page.off('response', on);
  return seen;
}

/** Visible validation text near a form (field errors, toasts, alerts). */
export async function visibleErrors(scope: Locator | Page): Promise<string[]> {
  const loc = scope.locator('[role="alert"], [aria-invalid="true"] ~ *, .text-red-500, .text-red-600, .text-destructive, [data-sonner-toast], [role="status"]');
  const n = await loc.count();
  const out: string[] = [];
  for (let i = 0; i < Math.min(n, 20); i++) {
    const t = (await loc.nth(i).innerText().catch(() => '')).trim();
    if (t) out.push(t.slice(0, 200));
  }
  return out;
}

/** Tiny valid PNG (1×1) and other fixture files for upload tests, built in memory. */
export const FILES = {
  png: {
    name: 'sw-test.png',
    mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'),
  },
  fakeJpg: { name: 'sw-fake.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('this is not an image') },
  svgScript: {
    name: 'sw-script.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><script>window.__SW_SVG_XSS=1</script><rect width="10" height="10"/></svg>'),
  },
  pdf: { name: 'sw-doc.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%SW\n') },
};
