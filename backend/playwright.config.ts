import { defineConfig, devices } from '@playwright/test';

export const BASE_URL = process.env.BASE_URL ?? 'https://app.ecombaba.xyz';

const mobile = (w: number, h: number) => ({
  ...devices['Pixel 7'],
  viewport: { width: w, height: h },
  screen: { width: w, height: h },
  isMobile: true,
  hasTouch: true,
});

export default defineConfig({
  testDir: './tests',
  globalSetup: './globalSetup.ts',
  globalTeardown: './globalTeardown.ts',
  // Live shared tenant: run serially so SW data and settings never collide.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  outputDir: 'test-results',
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['./reporters/markdown-bug-reporter.ts'],
  ],
  use: {
    baseURL: BASE_URL,
    storageState: 'auth/admin.json',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    acceptDownloads: true,
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    locale: 'en-US',
    timezoneId: 'Asia/Dhaka',
  },
  projects: [
    { name: 'D1', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'D2', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 } } },
    { name: 'D3-portrait', use: { ...devices['Desktop Chrome'], viewport: { width: 768, height: 1024 }, hasTouch: true } },
    { name: 'D3-landscape', use: { ...devices['Desktop Chrome'], viewport: { width: 1024, height: 768 }, hasTouch: true } },
    { name: 'M1', use: mobile(375, 812) },
    { name: 'M2', use: mobile(320, 640) },
    { name: 'M3', use: mobile(430, 932) },
  ],
});
