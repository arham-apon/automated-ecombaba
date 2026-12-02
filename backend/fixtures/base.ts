import { test as base, expect, type Page, type BrowserContext, type Response } from '@playwright/test';
import fs from 'node:fs';
import { ApiAudit } from '../helpers/api-audit.ts';

export interface PageHealth {
  consoleErrors: string[];
  serverErrors: { url: string; status: number; method: string }[];
  /** Native confirm/alert/prompt dialogs seen (auto-accepted so flows continue; tests can assert a confirmation happened). */
  dialogs: { type: string; message: string }[];
}

type Fixtures = {
  health: PageHealth;
  api: ApiAudit;
  staffContext: BrowserContext;
  staffPage: Page;
  /** A second tab in the SAME context as `page`, for race tests. */
  secondPage: Page;
};

const STAFF_FILE = 'auth/staff.json';

function watch(page: Page, health: PageHealth) {
  page.on('console', (m) => {
    if (m.type() === 'error') health.consoleErrors.push(m.text().slice(0, 500));
  });
  page.on('pageerror', (e) => health.consoleErrors.push(`uncaught: ${e.message}`.slice(0, 500)));
  page.on('response', (r: Response) => {
    if (r.status() >= 500) health.serverErrors.push({ url: r.url(), status: r.status(), method: r.request().method() });
  });
  page.on('dialog', async (d) => {
    health.dialogs.push({ type: d.type(), message: d.message() });
    // print() never reaches here; prompt() needs a value, so give a labelled SW reason.
    await (d.type() === 'prompt' ? d.accept('SW automated test') : d.accept()).catch(() => {});
  });
}

/**
 * Device policy (README diff rule):
 *  - tests tagged @mobile run only on M1/M2/M3/D3-*
 *  - tests tagged @primary run on D1, D2 and M1 (desktop-vs-mobile diff)
 *  - every other test runs on D1 only (so live SW data is created once)
 */
function deviceAllowed(project: string, tags: string[]): boolean {
  if (tags.includes('@mobile')) return /^M\d|^D3/.test(project);
  if (tags.includes('@primary')) return ['D1', 'D2', 'M1'].includes(project);
  return project === 'D1';
}

export const test = base.extend<Fixtures>({
  health: [
    async ({ page }, use, info) => {
      if (!process.env.ALL_DEVICES && !deviceAllowed(info.project.name, info.tags))
        info.skip(true, `device policy: not run on ${info.project.name}`);
      const health: PageHealth = { consoleErrors: [], serverErrors: [], dialogs: [] };
      watch(page, health);
      await use(health);
      if (health.consoleErrors.length || health.serverErrors.length) {
        await info.attach('page-health.json', {
          body: JSON.stringify(health, null, 2),
          contentType: 'application/json',
        });
        for (const s of health.serverErrors)
          info.annotations.push({ type: 'server-error', description: `${s.method} ${s.status} ${s.url}` });
      }
    },
    { auto: true },
  ],

  api: async ({ page }, use) => {
    const audit = new ApiAudit(page);
    await use(audit);
    audit.dispose();
  },

  staffContext: async ({ browser }, use, info) => {
    if (!fs.existsSync(STAFF_FILE) || process.env.STAFF_AUTH_EXPIRED === 'true') {
      info.skip(true, 'auth/staff.json missing or expired: run `npm run auth:staff`');
    }
    const ctx = await browser.newContext({ storageState: STAFF_FILE, baseURL: info.project.use.baseURL });
    await use(ctx);
    await ctx.close();
  },

  staffPage: async ({ staffContext }, use) => {
    const p = await staffContext.newPage();
    await use(p);
  },

  secondPage: async ({ page, health }, use) => {
    const p = await page.context().newPage();
    watch(p, health);
    await use(p);
    await p.close();
  },
});

export { expect };

/** Mobile = touch-capable narrow projects; used for the Desktop-vs-Mobile diff rule. */
export const isMobileProject = (name: string) => /^M\d/.test(name);
export const isTabletProject = (name: string) => name.startsWith('D3');
