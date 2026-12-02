/**
 * Saves downloads into latest/exports/ and checks them:
 * UTF-8 BOM, Bangla intact, leading zeros kept, formula injection escaped.
 */
import type { Download, Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

export const EXPORT_DIR = path.resolve('latest/exports');

export async function captureDownload(page: Page, trigger: () => Promise<unknown>, prefix: string): Promise<string> {
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 60_000 }), trigger()]);
  return saveDownload(dl, prefix);
}

export async function saveDownload(dl: Download, prefix: string): Promise<string> {
  fs.mkdirSync(EXPORT_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const name = `${prefix}_${stamp}_${dl.suggestedFilename()}`.replace(/[^\w.\-]+/g, '_');
  const file = path.join(EXPORT_DIR, name);
  await dl.saveAs(file);
  return file;
}

/** Minimal RFC-4180 parser (quotes, escaped quotes, CRLF). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c !== ''));
}

export interface CsvAudit {
  file: string;
  hasBom: boolean;
  header: string[];
  rows: string[][];
  /** Bangla (U+0980–U+09FF) present in the decoded text. */
  banglaIntact: boolean;
  /** Typical UTF-8-read-as-Latin-1 artefacts or replacement chars. */
  mojibake: boolean;
  /** Cells starting with = + - @ TAB CR (not a plain negative number) and not escaped with a leading '. */
  unescapedFormulaCells: { row: number; col: string; value: string }[];
}

export function auditCsv(file: string): CsvAudit {
  const buf = fs.readFileSync(file);
  const hasBom = buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf;
  const text = buf.toString('utf8').replace(/^﻿/, '');
  const [header = [], ...rows] = parseCsv(text);
  const unescapedFormulaCells: CsvAudit['unescapedFormulaCells'] = [];
  rows.forEach((r, i) =>
    r.forEach((v, j) => {
      const risky = /^[=+@\t\r]/.test(v) || (v.startsWith('-') && !/^-\d[\d,.]*$/.test(v));
      if (risky) unescapedFormulaCells.push({ row: i + 2, col: header[j] ?? String(j), value: v.slice(0, 60) });
    }),
  );
  return {
    file,
    hasBom,
    header,
    rows,
    banglaIntact: /[ঀ-৿]/.test(text),
    mojibake: /Ã|à¦|�/.test(text),
    unescapedFormulaCells,
  };
}

/** Values (e.g. SKU "0012…", phone "017…") that do NOT appear verbatim in the matching column. */
export function missingLeadingZeros(audit: CsvAudit, column: RegExp, expected: string[]): string[] {
  const idx = audit.header.findIndex((h) => column.test(h));
  if (idx < 0) return expected;
  const values = new Set(audit.rows.map((r) => (r[idx] ?? '').trim()));
  return expected.filter((e) => !values.has(e));
}

export function isPdf(file: string): boolean {
  const head = Buffer.alloc(5);
  const fd = fs.openSync(file, 'r');
  fs.readSync(fd, head, 0, 5, 0);
  fs.closeSync(fd);
  return head.toString('latin1') === '%PDF-';
}
