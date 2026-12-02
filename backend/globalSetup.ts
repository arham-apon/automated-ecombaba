import { chromium, type FullConfig } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const LOGIN_RE = /\/admin\/login|\/login/;

async function sessionIsValid(baseURL: string, file: string): Promise<boolean> {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ storageState: file });
    const page = await ctx.newPage();
    await page.goto(`${baseURL}/admin`, { waitUntil: 'domcontentloaded' });
    // The app is client-routed: give it time to bounce to login if the session is dead.
    await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => {});
    await page.waitForTimeout(1_500);
    return !LOGIN_RE.test(new URL(page.url()).pathname);
  } finally {
    await browser.close();
  }
}

export default async function globalSetup(config: FullConfig) {
  // One run id for every worker (env set here is inherited by workers and teardown).
  process.env.RUN_ID = (process.env.RUN_ID ?? Date.now().toString(36).slice(-5)).toUpperCase();
  console.log(`  RUN_ID ${process.env.RUN_ID}: SW records are named "SW … ${process.env.RUN_ID}"`);
  const baseURL = (config.projects[0]?.use?.baseURL as string) ?? 'https://app.ecombaba.xyz';
  const admin = path.resolve('auth/admin.json');

  const fail = (why: string) => {
    throw new Error(
      `\n\n  ✖ ${why}\n\n  Run this, sign in as the owner in the window that opens, then re-run the tests:\n\n      npm run auth:admin\n`,
    );
  };

  if (!fs.existsSync(admin)) fail('auth/admin.json is missing.');
  if (!(await sessionIsValid(baseURL, admin))) fail('auth/admin.json has expired (/admin redirects to login).');

  const staff = path.resolve('auth/staff.json');
  if (!fs.existsSync(staff)) {
    console.warn('  ! auth/staff.json missing: permission tests will be skipped (npm run auth:staff).');
  } else if (!(await sessionIsValid(baseURL, staff))) {
    console.warn('  ! auth/staff.json expired: permission tests will be skipped (npm run auth:staff).');
    process.env.STAFF_AUTH_EXPIRED = 'true';
  }

  for (const d of ['latest/exports', 'latest/bugs', 'latest/screenshots']) fs.mkdirSync(d, { recursive: true });
}
