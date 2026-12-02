/**
 * Opens a headed Chromium window so the OWNER signs in by hand.
 * Nothing here reads, types, prints or stores a password. When the
 * browser lands on /admin (not /admin/login) the session (cookies +
 * localStorage) is written to auth/<role>.json, which is git-ignored.
 *
 *   npm run auth:admin   |   npm run auth:staff
 */
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = process.env.BASE_URL ?? 'https://app.ecombaba.xyz';
const role = process.argv[2];
if (role !== 'admin' && role !== 'staff') {
  console.error('Usage: node scripts/save-auth.mts <admin|staff>');
  process.exit(1);
}
const out = path.resolve('auth', `${role}.json`);
const TIMEOUT_MS = 10 * 60_000;

const isSignedInAdmin = (u: string) => {
  const p = new URL(u).pathname;
  return p.startsWith('/admin') && !p.startsWith('/admin/login');
};

async function main() {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(`${BASE_URL}/admin/login`);

  console.log(`\n[auth:${role}] A browser window is open.`);
  console.log(`[auth:${role}] Sign in as the ${role === 'admin' ? 'business OWNER (Utsho, Arham Apon)' : 'STAFF test user'} yourself.`);
  console.log(`[auth:${role}] Waiting up to 10 minutes for the admin dashboard...\n`);

  try {
    await page.waitForURL((u) => isSignedInAdmin(u.toString()), { timeout: TIMEOUT_MS });
    // Let the app finish writing its session to localStorage.
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.waitForTimeout(2_000);
    if (!isSignedInAdmin(page.url())) throw new Error('Left /admin before the session was saved.');
    fs.mkdirSync(path.dirname(out), { recursive: true });
    await context.storageState({ path: out });
    console.log(`[auth:${role}] Saved session to ${path.relative(process.cwd(), out)} (git-ignored). You can close nothing - the window closes now.`);
  } catch (e) {
    console.error(`[auth:${role}] Not saved: ${(e as Error).message}`);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

main();
