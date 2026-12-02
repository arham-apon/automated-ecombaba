/**
 * The README "M-common" mobile checklist (12 checks), as reusable DOM
 * geometry probes. Each probe returns a CheckResult; `runMCommon`
 * runs every static probe for the current page and `expectMCommon`
 * turns failures into soft assertions so one run lists them all.
 */
import { expect, type Locator, type Page } from '@playwright/test';

export interface CheckResult {
  id: `MC-${string}`;
  name: string;
  pass: boolean;
  details: unknown[];
}

const MIN_TAP = 32;
const INTERACTIVE = 'button, a[href], input:not([type=hidden]), select, textarea, [role="button"], [role="tab"], [role="checkbox"], [role="switch"]';

/* 1 ─ No page-level sideways scroll */
export async function noHorizontalScroll(page: Page): Promise<CheckResult> {
  const r = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    offenders: [...document.querySelectorAll<HTMLElement>('body *')]
      .filter((e) => {
        const b = e.getBoundingClientRect();
        return b.width > 0 && b.right > window.innerWidth + 1 && getComputedStyle(e).position !== 'fixed';
      })
      .filter((e) => !e.closest('[style*="overflow"], .overflow-x-auto, .overflow-auto, .overflow-x-scroll'))
      .slice(0, 8)
      .map((e) => `${e.tagName.toLowerCase()}.${String(e.className).slice(0, 60)} right=${Math.round(e.getBoundingClientRect().right)}`),
  }));
  return {
    id: 'MC-01',
    name: 'No page-level horizontal scroll',
    pass: r.scrollWidth <= r.innerWidth,
    details: r.scrollWidth <= r.innerWidth ? [] : [r],
  };
}

/* 2 ─ Tables become cards, or scroll inside a wrapper with a sticky first column */
export async function tablesResponsive(page: Page): Promise<CheckResult> {
  const bad = await page.evaluate(() =>
    [...document.querySelectorAll('table')]
      .filter((t) => t.getBoundingClientRect().width > 0)
      .filter((t) => t.scrollWidth > window.innerWidth)
      .map((t) => {
        const firstCell = t.querySelector('tbody tr > *') as HTMLElement | null;
        const sticky = firstCell ? getComputedStyle(firstCell).position === 'sticky' : false;
        let p: HTMLElement | null = t.parentElement;
        let wrapped = false;
        while (p && p !== document.body) {
          const ox = getComputedStyle(p).overflowX;
          if ((ox === 'auto' || ox === 'scroll') && p.clientWidth <= window.innerWidth) { wrapped = true; break; }
          p = p.parentElement;
        }
        // Action buttons in the last column must be reachable without losing the row name.
        return { width: t.scrollWidth, wrapped, stickyFirstColumn: sticky, head: t.querySelector('th')?.textContent?.trim() ?? '' };
      })
      .filter((t) => !t.wrapped || !t.stickyFirstColumn),
  );
  return { id: 'MC-02', name: 'Tables are cards or have a sticky first column', pass: bad.length === 0, details: bad };
}

/* 3 ─ Tap targets ≥ 32×32 (and inputs not squeezed) */
export async function tapTargetSizes(page: Page, scope?: Locator): Promise<CheckResult> {
  const root = scope ?? page.locator('body');
  const bad = await root.evaluate(
    (el, { sel, min }) =>
      [...el.querySelectorAll<HTMLElement>(sel)]
        .filter((e) => {
          const s = getComputedStyle(e);
          const b = e.getBoundingClientRect();
          return s.visibility !== 'hidden' && s.display !== 'none' && b.width > 0 && b.height > 0;
        })
        // Inline links inside running text are exempt (WCAG 2.5.8 inline exception).
        .filter((e) => !(e.tagName === 'A' && e.closest('p, li') && getComputedStyle(e).display === 'inline'))
        .filter((e) => {
          const b = e.getBoundingClientRect();
          return b.width < min || b.height < min;
        })
        .slice(0, 25)
        .map((e) => {
          const b = e.getBoundingClientRect();
          return {
            tag: e.tagName.toLowerCase(),
            label: (e.getAttribute('aria-label') || e.textContent || (e as HTMLInputElement).placeholder || '').trim().slice(0, 40),
            w: Math.round(b.width),
            h: Math.round(b.height),
          };
        }),
    { sel: INTERACTIVE, min: MIN_TAP },
  );
  return { id: 'MC-03', name: `Controls ≥ ${MIN_TAP}px`, pass: bad.length === 0, details: bad };
}

/* 4 ─ Dialogs / sheets fit, scroll inside, primary button reachable */
export async function dialogsFit(page: Page): Promise<CheckResult> {
  const bad = await page.evaluate(() => {
    const vw = window.innerWidth, vh = window.innerHeight;
    return [...document.querySelectorAll<HTMLElement>('[role="dialog"], [role="alertdialog"], dialog[open], [data-state="open"][aria-modal="true"]')]
      .filter((d) => d.getBoundingClientRect().height > 0)
      .map((d) => {
        const b = d.getBoundingClientRect();
        const fits = b.left >= -1 && b.top >= -1 && b.right <= vw + 1 && b.bottom <= vh + 1;
        const scrollsInside = d.scrollHeight <= d.clientHeight + 1 ||
          [d, ...d.querySelectorAll<HTMLElement>('*')].some((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight);
        const buttons = [...d.querySelectorAll<HTMLElement>('button')].filter((x) => x.offsetParent);
        const primary = buttons.find((x) => /^(save|create|submit|confirm|apply|add|update|done|ok)\b/i.test(x.textContent?.trim() ?? '')) ?? buttons.at(-1);
        let primaryReachable = true;
        if (primary) {
          const pb = primary.getBoundingClientRect();
          const cx = pb.left + pb.width / 2, cy = pb.top + pb.height / 2;
          const inView = cy > 0 && cy < vh && cx > 0 && cx < vw;
          const hit = inView ? document.elementFromPoint(cx, cy) : null;
          // Reachable = visible now, or the dialog can scroll it into view and nothing fixed covers it.
          primaryReachable = inView ? !!hit && (hit === primary || primary.contains(hit)) : scrollsInside;
        }
        return { title: d.querySelector('h1,h2,h3,[id*="title"]')?.textContent?.trim()?.slice(0, 50) ?? '', fits, scrollsInside, primaryReachable, primary: primary?.textContent?.trim() };
      })
      .filter((x) => !x.fits || !x.scrollsInside || !x.primaryReachable);
  });
  return { id: 'MC-04', name: 'Dialogs fit, scroll inside, primary action reachable', pass: bad.length === 0, details: bad };
}

/** MC-04b ─ Android Back closes the open sheet, not the page (M1-08). Call with a dialog open. */
export async function backClosesSheet(page: Page, dialog: Locator): Promise<CheckResult> {
  const before = new URL(page.url()).pathname;
  await page.goBack({ waitUntil: 'commit' }).catch(() => {});
  await page.waitForTimeout(800);
  const after = new URL(page.url()).pathname;
  const closed = !(await dialog.isVisible().catch(() => false));
  const pass = closed && after === before;
  return { id: 'MC-04b', name: 'Back closes the sheet, stays on the page', pass, details: pass ? [] : [{ before, after, dialogClosed: closed }] };
}

/* 5 ─ Dropdown / result list / date picker not hidden under another section */
export async function popupNotHidden(page: Page, popup: Locator): Promise<CheckResult> {
  const r = await popup.evaluate((el) => {
    const b = el.getBoundingClientRect();
    const pts = [[b.left + 8, b.top + 8], [b.left + b.width / 2, b.top + b.height / 2], [b.right - 8, b.bottom - 8]];
    return pts
      .filter(([x, y]) => x > 0 && y > 0 && x < innerWidth && y < innerHeight)
      .map(([x, y]) => {
        const hit = document.elementFromPoint(x, y);
        return { x: Math.round(x), y: Math.round(y), ok: !!hit && (hit === el || el.contains(hit)), hit: hit?.tagName };
      });
  });
  const bad = r.filter((p) => !p.ok);
  return { id: 'MC-05', name: 'Popup is on top (not hidden under other sections)', pass: r.length > 0 && bad.length === 0, details: bad.length ? bad : r.length ? [] : ['popup off-screen'] };
}

/* 6 ─ Every tab / chip option reachable without a hidden swipe */
export async function chipsReachable(page: Page): Promise<CheckResult> {
  const bad = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('[role="tablist"], [role="radiogroup"], [data-chips], .chips')]
      .filter((s) => s.getBoundingClientRect().width > 0)
      .flatMap((strip) => {
        const sb = strip.getBoundingClientRect();
        const scrollable = strip.scrollWidth > strip.clientWidth + 1;
        const hasAffordance = scrollable && (/(auto|scroll)/.test(getComputedStyle(strip).overflowX)) &&
          // A visible cue: a partially cut-off last item or an arrow/fade element.
          ([...strip.children].some((c) => { const b = (c as HTMLElement).getBoundingClientRect(); return b.left < sb.right && b.right > sb.right; }) ||
            !!strip.parentElement?.querySelector('[aria-label*="scroll" i], [class*="fade"], [class*="arrow"]'));
        return [...strip.querySelectorAll<HTMLElement>('[role="tab"], [role="radio"], button')]
          .filter((t) => { const b = t.getBoundingClientRect(); return b.width > 0 && (b.right > innerWidth || b.left < 0); })
          .filter(() => !hasAffordance)
          .map((t) => ({ option: t.textContent?.trim()?.slice(0, 30), right: Math.round(t.getBoundingClientRect().right) }));
      }),
  );
  return { id: 'MC-06', name: 'All tabs/chips reachable by tap', pass: bad.length === 0, details: bad };
}

/* 7 ─ Numeric fields open the number keypad */
export async function numericInputsUseKeypad(page: Page, scope?: Locator): Promise<CheckResult> {
  const root = scope ?? page.locator('body');
  const bad = await root.evaluate((el) =>
    [...el.querySelectorAll<HTMLInputElement>('input')]
      .filter((i) => i.offsetParent && i.type !== 'hidden')
      .filter((i) => {
        const hint = `${i.name} ${i.id} ${i.placeholder} ${i.getAttribute('aria-label') ?? ''} ${i.labels?.[0]?.textContent ?? ''}`;
        return /(price|qty|quantity|amount|cost|stock|charge|discount|percent|%|min|max|limit|weight|count|৳|\bunits?\b)/i.test(hint);
      })
      .filter((i) => i.type !== 'number' && !['numeric', 'decimal', 'tel'].includes(i.inputMode))
      .map((i) => ({ field: (i.labels?.[0]?.textContent || i.placeholder || i.name || i.id).trim().slice(0, 40), type: i.type, inputmode: i.inputMode })),
  );
  return { id: 'MC-07', name: 'Numeric inputs use inputmode/number', pass: bad.length === 0, details: bad };
}

/* 8 ─ Bottom nav / fixed bars do not cover content or the last button */
export async function bottomNavNotCovering(page: Page): Promise<CheckResult> {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(400);
  const bad = await page.evaluate(() => {
    const vh = innerHeight;
    const fixed = [...document.querySelectorAll<HTMLElement>('body *')].filter((e) => {
      const s = getComputedStyle(e);
      const b = e.getBoundingClientRect();
      return (s.position === 'fixed' || s.position === 'sticky') && b.bottom >= vh - 2 && b.height > 0 && b.height < vh / 2 && b.width > innerWidth / 2;
    });
    if (!fixed.length) return [];
    const top = Math.min(...fixed.map((f) => f.getBoundingClientRect().top));
    const controls = [...document.querySelectorAll<HTMLElement>('main button, main a[href], main input, [role="main"] button')]
      .filter((c) => c.offsetParent && !fixed.some((f) => f.contains(c)));
    return controls
      .filter((c) => { const b = c.getBoundingClientRect(); return b.bottom > top + 1 && b.top < vh; })
      .slice(-5)
      .map((c) => ({ control: c.textContent?.trim()?.slice(0, 30) || c.tagName, bottom: Math.round(c.getBoundingClientRect().bottom), barTop: Math.round(top) }));
  });
  await page.evaluate(() => window.scrollTo(0, 0));
  return { id: 'MC-08', name: 'Bottom nav does not cover content', pass: bad.length === 0, details: bad };
}

/* 9 ─ Long names, Bangla and big numbers do not overflow or clip */
export const STRESS_STRINGS = {
  long: 'SW Very Long Product Name That Keeps Going And Going Past The Edge 1234567890',
  bangla: 'টি-শার্ট পুরুষদের সুতি',
  bigMoney: '৳1,23,45,678.90',
};

export async function textNotClipped(page: Page, scope?: Locator): Promise<CheckResult> {
  const root = scope ?? page.locator('body');
  const bad = await root.evaluate((el) =>
    [...el.querySelectorAll<HTMLElement>('td, th, h1, h2, h3, p, span, label, button, a, div')]
      .filter((e) => e.children.length === 0 && (e.textContent?.trim().length ?? 0) > 0 && e.offsetParent)
      .filter((e) => {
        const s = getComputedStyle(e);
        const clipsX = e.scrollWidth > e.clientWidth + 1 && /(hidden|clip)/.test(s.overflowX) && s.textOverflow !== 'ellipsis';
        const clipsY = e.scrollHeight > e.clientHeight + 2 && /(hidden|clip)/.test(s.overflowY) && !s.webkitLineClamp?.match(/\d/);
        const b = e.getBoundingClientRect();
        const offscreen = b.right > innerWidth + 1;
        return clipsX || clipsY || offscreen;
      })
      .slice(0, 15)
      .map((e) => ({ text: e.textContent!.trim().slice(0, 40), w: e.clientWidth, sw: e.scrollWidth })),
  );
  return { id: 'MC-09', name: 'Long / Bangla / big-number text not clipped', pass: bad.length === 0, details: bad };
}

/** Puts the stress strings into a text element on the page and re-checks clipping (no data saved). */
export async function injectStressText(page: Page, target: Locator): Promise<CheckResult> {
  await target.evaluate((el, s) => { el.textContent = `${s.long} ${s.bangla} ${s.bigMoney}`; }, STRESS_STRINGS);
  return { ...(await textNotClipped(page, target.locator('xpath=..'))), id: 'MC-09' };
}

/* 10 ─ Rotation keeps state */
export async function rotationKeepsState(page: Page, readState: () => Promise<unknown> = async () => page.url()): Promise<CheckResult> {
  const vp = page.viewportSize();
  if (!vp) return { id: 'MC-10', name: 'Rotation keeps state', pass: true, details: ['no viewport'] };
  const before = await readState();
  await page.setViewportSize({ width: vp.height, height: vp.width });
  await page.waitForTimeout(700);
  const rotated = await readState();
  await page.setViewportSize(vp);
  await page.waitForTimeout(500);
  const back = await readState();
  const same = JSON.stringify(before) === JSON.stringify(rotated) && JSON.stringify(before) === JSON.stringify(back);
  return { id: 'MC-10', name: 'Rotation keeps state', pass: same, details: same ? [] : [{ before, rotated, back }] };
}

/* 11 ─ Reload keeps filters (URL state) */
export async function reloadKeepsFilters(page: Page, readFilters?: () => Promise<unknown>): Promise<CheckResult> {
  const read = readFilters ?? (async () => new URL(page.url()).search);
  const before = await read();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForLoadState('networkidle').catch(() => {});
  const after = await read();
  const pass = JSON.stringify(before) === JSON.stringify(after);
  return { id: 'MC-11', name: 'Reload keeps filters', pass, details: pass ? [] : [{ before, after }] };
}

/* 12 ─ Tap targets not duplicated or overlapping (elementFromPoint hits the control) */
export async function tapTargetsNotOccluded(page: Page, scope?: Locator): Promise<CheckResult> {
  const root = scope ?? page.locator('body');
  const bad = await root.evaluate((el, sel) =>
    [...el.querySelectorAll<HTMLElement>(sel)]
      .filter((e) => {
        const b = e.getBoundingClientRect();
        return b.width > 0 && b.height > 0 && b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth && getComputedStyle(e).visibility !== 'hidden';
      })
      .map((e) => {
        const b = e.getBoundingClientRect();
        const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
        const ok = !!hit && (hit === e || e.contains(hit) || hit.contains(e));
        return { ok, control: (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 30), coveredBy: ok ? '' : `${hit?.tagName.toLowerCase()}.${String(hit?.className ?? '').slice(0, 40)}` };
      })
      .filter((x) => !x.ok)
      .slice(0, 20),
    INTERACTIVE,
  );
  return { id: 'MC-12', name: 'Tap targets hit the intended control', pass: bad.length === 0, details: bad };
}

/* ── Runner ───────────────────────────────────────────── */

/** Runs the static checks (1,2,3,4,6,7,8,9,12) plus reload (11). Rotation (10) is opt-in. */
export async function runMCommon(page: Page, opts: { rotation?: boolean; reload?: boolean } = {}): Promise<CheckResult[]> {
  await page.waitForLoadState('networkidle').catch(() => {});
  const results = [
    await noHorizontalScroll(page),
    await tablesResponsive(page),
    await tapTargetSizes(page),
    await dialogsFit(page),
    await chipsReachable(page),
    await numericInputsUseKeypad(page),
    await textNotClipped(page),
    await tapTargetsNotOccluded(page),
    await bottomNavNotCovering(page),
  ];
  if (opts.rotation) results.push(await rotationKeepsState(page));
  if (opts.reload !== false) results.push(await reloadKeepsFilters(page));
  return results;
}

/** Soft-asserts every check so a single run lists every failure. */
export function expectMCommon(results: CheckResult[], where: string) {
  for (const r of results) {
    expect.soft(r.pass, `${r.id} ${r.name} @ ${where}\n${JSON.stringify(r.details, null, 2)}`).toBe(true);
  }
}
