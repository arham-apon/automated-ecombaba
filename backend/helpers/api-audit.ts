/**
 * Read-only server truth for reconciling UI figures.
 * - Passively records every /api/ JSON response the UI triggers.
 * - `get()` issues a READ-ONLY GET with the app's own in-page session
 *   (the token never leaves the page and is never logged).
 */
import type { Page, Response } from '@playwright/test';

export interface Captured {
  url: string;
  path: string;
  method: string;
  status: number;
  json: unknown;
  at: number;
}

const SENSITIVE_KEY =
  /(^|_)(password|passwd|pass_hash|password_hash|secret|api_?key|access_?token|refresh_?token|token|otp|pin|pairing_?code|card_?number|cvv)($|_)/i;
const SESSION_KEY = 'hajjmart-admin-session-v2';

export class ApiAudit {
  readonly captured: Captured[] = [];

  private onResponse = async (r: Response) => {
    const url = r.url();
    if (!url.includes('/api/')) return;
    const ct = r.headers()['content-type'] ?? '';
    let json: unknown = null;
    if (ct.includes('json')) json = await r.json().catch(() => null);
    this.captured.push({
      url,
      path: new URL(url).pathname,
      method: r.request().method(),
      status: r.status(),
      json,
      at: Date.now(),
    });
  };

  constructor(private page: Page) {
    page.on('response', this.onResponse);
  }

  dispose() {
    this.page.off('response', this.onResponse);
  }

  /** Most recent captured response whose path matches. */
  latest(match: string | RegExp, method = 'GET'): Captured | undefined {
    const m = typeof match === 'string' ? (p: string) => p.includes(match) : (p: string) => match.test(p);
    return [...this.captured].reverse().find((c) => c.method === method && m(c.path));
  }

  /** Run a UI action and wait for the matching API response it causes. */
  async during<T = unknown>(
    match: string | RegExp,
    action: () => Promise<unknown>,
    method = 'GET',
  ): Promise<{ status: number; json: T }> {
    const hit = (r: Response) => {
      const p = new URL(r.url()).pathname;
      return r.request().method() === method && (typeof match === 'string' ? p.includes(match) : match.test(p));
    };
    const [resp] = await Promise.all([this.page.waitForResponse(hit, { timeout: 30_000 }), action()]);
    return { status: resp.status(), json: (await resp.json().catch(() => null)) as T };
  }

  /** READ-ONLY GET against /api/v1 using the page's own session. */
  async get<T = unknown>(apiPath: string): Promise<{ status: number; json: T }> {
    if (!apiPath.startsWith('/api/')) apiPath = `/api/v1${apiPath.startsWith('/') ? '' : '/'}${apiPath}`;
    // localStorage is only readable on the app origin (not about:blank or a download page).
    if (!/^https?:/.test(this.page.url())) await this.page.goto('/admin', { waitUntil: 'domcontentloaded' });
    return this.page.evaluate(
      async ({ apiPath, key }) => {
        const raw = localStorage.getItem(key);
        let token: string | undefined;
        if (raw) {
          try {
            const s = JSON.parse(raw);
            const find = (o: any): string | undefined => {
              if (!o || typeof o !== 'object') return;
              for (const k of ['accessToken', 'access_token', 'token']) if (typeof o[k] === 'string') return o[k];
              for (const v of Object.values(o)) {
                const t = find(v);
                if (t) return t;
              }
            };
            token = find(s);
          } catch {
            /* not JSON */
          }
        }
        const r = await fetch(apiPath, {
          method: 'GET',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          credentials: 'include',
        });
        let json: any = null;
        try {
          json = await r.json();
        } catch {
          /* empty body */
        }
        return { status: r.status, json };
      },
      { apiPath, key: SESSION_KEY },
    ) as Promise<{ status: number; json: T }>;
  }

  serverErrors(): Captured[] {
    return this.captured.filter((c) => c.status >= 500);
  }

  /** Field paths in captured JSON whose key looks like a secret or credential. */
  sensitiveLeaks(): { path: string; field: string }[] {
    const out: { path: string; field: string }[] = [];
    const walk = (o: unknown, url: string, trail: string) => {
      if (Array.isArray(o)) return o.slice(0, 50).forEach((v, i) => walk(v, url, `${trail}[${i}]`));
      if (o && typeof o === 'object')
        for (const [k, v] of Object.entries(o)) {
          if (SENSITIVE_KEY.test(k) && v !== null && v !== '' && typeof v !== 'boolean')
            out.push({ path: url, field: `${trail}.${k}` });
          walk(v, url, `${trail}.${k}`);
        }
    };
    for (const c of this.captured) walk(c.json, c.path, '$');
    return out;
  }
}

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';

/** "৳1,23,45,678.90" / "1,234" / "-৳50" / Bangla digits → number. */
export function parseMoney(text: string | null | undefined): number {
  if (!text) return NaN;
  const t = text
    .replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)))
    .replace(/[^\d.\-]/g, '');
  return t ? Number(t) : NaN;
}

/** Deep-search a JSON payload for the first numeric value under one of the keys. */
export function pickNumber(json: unknown, keys: string[]): number | undefined {
  let found: number | undefined;
  const walk = (o: any) => {
    if (found !== undefined || !o || typeof o !== 'object') return;
    for (const k of keys)
      if (k in o && o[k] !== null && !isNaN(Number(o[k]))) {
        found = Number(o[k]);
        return;
      }
    Object.values(o).forEach(walk);
  };
  walk(json);
  return found;
}
