/**
 * Tests talk to the markdown reporter through annotations, so the
 * reporter can build latest/bugs/section_<nn>_<name>.md without any
 * shared state.
 */
import { test, type Page } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';

export type Severity = 'High' | 'Medium' | 'Low';
export type RetestStatus = 'Still Failing' | 'Fixed' | 'Blocked';

export interface BugInput {
  /** Stable key so the same bug from several devices is reported once. */
  key: string;
  title: string;
  severity: Severity;
  steps: string[];
  expected: string;
  actual: string;
  apiProof?: unknown;
  screenshots?: string[];
}

export function reportBug(bug: BugInput) {
  test.info().annotations.push({ type: 'bug', description: JSON.stringify(bug) });
}

/** Known bug from the plan's "Known bugs to re-test" list. Never becomes a new S<nn> ID. */
export function retest(id: string, status: RetestStatus, note = '') {
  test.info().annotations.push({ type: 'retest', description: JSON.stringify({ id, status, note }) });
}

export function dataCreated(name: string, cleanedUp: boolean, note = '') {
  test.info().annotations.push({ type: 'data', description: JSON.stringify({ name, cleanedUp, note }) });
}

/** Screenshot saved under latest/screenshots/<section>/, path returned for the bug report. */
export async function shot(page: Page, label: string): Promise<string> {
  const info = test.info();
  const section = path.basename(info.file).replace(/\.spec\.ts$/, '');
  const dir = path.resolve('latest/screenshots', section);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${label}_${info.project.name}.png`.replace(/[^\w.-]+/g, '_'));
  await page.screenshot({ path: file, fullPage: true });
  return path.relative(process.cwd(), file).split(path.sep).join('/');
}

/**
 * Layout bugs need proof at D1 and M1. Re-renders the current URL at
 * both widths in the same context and returns both screenshot paths.
 */
export async function dualWidthShots(page: Page, label: string): Promise<string[]> {
  const original = page.viewportSize();
  const out: string[] = [];
  for (const [name, size] of [['D1', { width: 1440, height: 900 }], ['M1', { width: 375, height: 812 }]] as const) {
    await page.setViewportSize(size);
    await page.waitForTimeout(500);
    const dir = path.resolve('latest/screenshots', path.basename(test.info().file).replace(/\.spec\.ts$/, ''));
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `${label}_${name}.png`.replace(/[^\w.-]+/g, '_'));
    await page.screenshot({ path: file, fullPage: true });
    out.push(path.relative(process.cwd(), file).split(path.sep).join('/'));
  }
  if (original) await page.setViewportSize(original);
  return out;
}
