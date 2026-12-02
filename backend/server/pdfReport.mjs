/**
 * Builds the per-section PDF for the Test Desk ("Export PDF" button).
 *
 * Part 1 – checks that did not pass: what should happen, what happened instead,
 *          how to recreate it (bug steps, or the steps from the written plan),
 *          proof from the server, screenshots.
 * Part 2 – checks that were skipped: why, and whether a person is needed (and why).
 *
 * Sources: latest/bugs/section_<id>.json (written by the reporter after each run),
 * section wise plan/<id>.md (steps + expected per check ID), tests/<id>.spec.ts
 * (the reason written under each test.fixme / test.skip).
 * The HTML is printed to PDF with the Playwright Chromium that is already installed.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const ID = /^[A-Z][A-Z0-9]{0,3}-[A-Z0-9]{2,5}/;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/** Plan cells use `code` and **bold**; keep them readable in the PDF. */
const md = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');

/* ── Written plan: ID → { steps, expected, bugIf } ─────────────── */
export function readPlan(root, sectionId) {
  const file = path.join(root, 'section wise plan', `${sectionId}.md`);
  const out = new Map();
  if (!fs.existsSync(file)) return out;
  let head = null;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (!line.startsWith('|')) { head = null; continue; }
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    if (cells[0] === 'ID') { head = cells.map((c) => c.toLowerCase()); continue; }
    if (!head || /^-+$/.test(cells[0]) || !ID.test(cells[0])) continue;
    const get = (re) => cells[head.findIndex((h) => re.test(h))] ?? '';
    out.set(cells[0], { steps: get(/^(steps|action)/), expected: get(/^expected/), bugIf: get(/^bug if/), short: get(/^short/) });
  }
  return out;
}

/* ── Spec file: ID → reason written under test.fixme / test.skip ─ */
export function readSkipReasons(root, sectionId) {
  const file = path.join(root, 'tests', `${sectionId}.spec.ts`);
  const out = new Map();
  if (!fs.existsSync(file)) return out;
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  let pending = []; // IDs waiting for their comment
  for (const line of lines) {
    const ids = [...line.matchAll(/(['"`])([A-Z][A-Z0-9]{0,3}-[A-Z0-9]{2,5}(?:\/[A-Z0-9]{2,5})* (?:\\.|(?!\1).)+)\1/g)].map((m) => m[2].match(ID)[0]);
    if (/test\.(fixme|skip)\(|for \(const id of \[/.test(line) || (pending.length && ids.length && !/test\(/.test(line))) {
      pending.push(...ids);
      continue;
    }
    const c = line.match(/^\s*\/\/\s*(.+)$/);
    if (c && pending.length) {
      for (const id of pending) out.set(id, (out.get(id) ? `${out.get(id)} ` : '') + c[1].trim());
      continue;
    }
    if (/^\s*\}\)?;?\s*$/.test(line) && pending.length && pending.every((id) => out.has(id))) pending = [];
    if (/test\(/.test(line)) pending = [];
  }
  return out;
}

/* ── Plain-language helpers ──────────────────────────────────── */
const DEVICE = { D1: 'Desktop', D2: 'Laptop', 'D3-portrait': 'Tablet, upright', 'D3-landscape': 'Tablet, sideways', M1: 'Phone', M2: 'Small phone', M3: 'Large phone' };
const devices = (list) => [...new Set(list)].map((d) => DEVICE[d] ?? d).join(', ');
const SEV = { High: 'Serious', Medium: 'Needs fixing', Low: 'Small thing' };

function plainError(raw = '') {
  const t = raw.replace(/\s+/g, ' ').trim();
  if (!t) return 'It stopped without saying why.';
  if (/Timeout \d+ms exceeded|Test timeout/i.test(t)) {
    const what = t.match(/waiting for .*?name: ['"/]?([^'"/}]+)/)?.[1];
    return `We waited, but ${what ? `"${what.trim()}"` : 'a part of the page'} never showed up or could not be pressed.`;
  }
  if (/toBeTruthy\(\)\s*Received:\s*(undefined|null|false|"")/.test(t)) return 'Something that should have come back was missing (for example no order number after saving).';
  if (/toBeVisible|toBeInViewport/.test(t)) return 'Something that should be on the screen was not visible.';
  const label = t.match(/^(?:Error:\s*)?(.+?)\s{1,3}expect\(/)?.[1];
  const exp = t.match(/Expected:?\s*(?:value:\s*)?(.{1,80}?)\s+Received:?\s*(?:value:\s*)?(.{1,120}?)(?:\s{2}|$| Call log| at )/);
  if (exp) return `${label ? `"${label.trim()}": ` : ''}expected ${exp[1].trim()}, got ${exp[2].trim()}.`;
  const json = t.match(/\{"success":false,"message":"([^"]+)"/)?.[1];
  if (json) return `The server refused it: "${json}"`;
  return t.replace(/^Error:\s*/, '').slice(0, 300);
}

/** Why it was skipped, and whether a person is needed. */
function skipVerdict(reason = '', note = '') {
  const r = `${reason} ${note}`;
  if (/device policy/i.test(r)) return null; // not meant for that screen size: left out of the PDF
  if (/RUN_SALE_TESTS|Real-sale test/i.test(r))
    return { person: 'No (switched off)', why: 'It makes a real sale, order or refund on the live shop, so it only runs when "Include real-sale tests" is ticked.' };
  if (/RUN_OFFLINE_TESTS/i.test(r))
    return { person: 'Owner\'s OK', why: 'It takes the test browser offline and tries a sale, so it only runs when "Include offline sale tests" is ticked.' };
  if (/staff\.json|staff sign-in/i.test(r))
    return { person: 'Yes, once', why: 'It needs a staff account signed in. A person must press "Sign in as staff" and log in once.' };
  if (/--project|covered by|covered in|see 0\d|runs? on/i.test(r))
    return { person: 'No', why: `Checked elsewhere: ${note || reason}` };
  if (/real phone|camera|microphone|android|by hand|real device|hardware|physical|scan/i.test(r))
    return { person: 'Yes', why: note || reason };
  if (/second (active )?store|branch limit|owner|plan limit|baseline data/i.test(r))
    return { person: 'Yes (owner decision)', why: note || reason };
  if (/sale|order|storefront|404|not loading|500|blocked/i.test(r))
    return { person: 'Not now', why: `It depends on something that is not available yet: ${note || reason}` };
  if (/next iteration|not mapped|not automated/i.test(r))
    return { person: 'Not yet', why: `Not automated yet. ${note || reason}` };
  if (reason && !note) return { person: 'No', why: `Nothing to check at that moment: ${reason}` };
  return { person: 'Yes', why: note || reason || 'Needs a person.' };
}

/* ── Build ───────────────────────────────────────────────────── */
export function buildSectionHtml(root, section) {
  const json = JSON.parse(fs.readFileSync(path.join(root, 'latest/bugs', `section_${section.id}.json`), 'utf8'));
  const plan = readPlan(root, section.id);
  const notes = readSkipReasons(root, section.id);
  const planFor = (id) => plan.get(id) ?? plan.get(id.split('/')[0]) ?? {};

  /* Part 1: everything that did not pass, one entry per check. */
  const failed = new Map();
  for (const r of json.results.filter((x) => !['passed', 'skipped'].includes(x.status))) {
    const cur = failed.get(r.id) ?? { id: r.id, title: r.title.split(' › ').pop().replace(/\s*@\w+/g, ''), devices: [], errors: [] };
    cur.devices.push(r.device);
    cur.errors.push(r.error);
    failed.set(r.id, cur);
  }
  // Bugs and still-broken old bugs raised by a check are shown with it; any left over get their own entry.
  const bugsByTest = new Map();
  for (const b of json.bugs) for (const t of b.tests) bugsByTest.set(t, [...(bugsByTest.get(t) ?? []), b]);
  const stillBroken = json.retests.filter((r) => r.status === 'Still Failing');

  const failedHtml = [...failed.values()].map((f, i) => {
    const p = planFor(f.id);
    const bugs = bugsByTest.get(f.id) ?? [];
    const got = bugs.length ? bugs.map((b) => esc(b.actual)).join('<br>') : esc(plainError(f.errors[0]));
    const expected = bugs.length ? bugs.map((b) => esc(b.expected)).join('<br>') : md(p.expected || 'The check passes.');
    const steps = bugs.find((b) => b.steps?.length)?.steps;
    const recreate = steps ? `<ol>${steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>` : `<p>${md(p.steps || 'See the check name above.')}</p>`;
    const verdict = bugs.length ? `Bug ${bugs.map((b) => `${b.id} (${SEV[b.severity] ?? b.severity})`).join(', ')}` : 'Needs a person to confirm: not yet written up as a bug';
    const proof = bugs.find((b) => b.apiProof)?.apiProof;
    return `
      <section class="item">
        <div class="item-head"><span class="num">${i + 1}</span><span class="id">${esc(f.id)}</span><span class="title">${esc(f.title)}</span></div>
        <table>
          <tr><th>Status</th><td>${esc(verdict)}</td></tr>
          <tr><th>Seen on</th><td>${esc(devices(f.devices))}</td></tr>
          <tr><th>Expected</th><td>${expected}</td></tr>
          <tr><th>Got</th><td>${got}</td></tr>
          <tr><th>How to recreate it</th><td>${recreate}</td></tr>
          ${p.bugIf ? `<tr><th>${/^[A-Z][A-Z0-9]{0,4}-\d{2,3}([ ,/;]+[A-Z][A-Z0-9]{0,4}-\d{2,3})*$/.test(p.bugIf.replace(/[()]/g, '').trim()) ? 'Related known bug' : 'The plan calls it a bug if'}</th><td>${md(p.bugIf)}</td></tr>` : ''}
          ${proof ? `<tr><th>Proof from the server</th><td><pre>${esc(JSON.stringify(proof, null, 2).slice(0, 1500))}</pre></td></tr>` : ''}
        </table>
      </section>`;
  }).join('');

  const oldBugsHtml = stillBroken.length ? `
    <h3>Old bugs that are still broken</h3>
    <table class="grid">
      <tr><th>Bug</th><th>What we saw this time</th><th>Seen on</th></tr>
      ${stillBroken.map((r) => `<tr><td><b>${esc(r.id)}</b></td><td>${esc(r.note)}</td><td>${esc(devices(r.devices))}</td></tr>`).join('')}
    </table>` : '';

  /* Part 2: skipped checks (one row per check), with the reason and who must act. */
  const skipped = new Map();
  let policySkips = 0;
  for (const s of json.skipped) {
    const id = s.title.split(' › ').pop().match(ID)?.[0] ?? s.title;
    const v = skipVerdict(s.reason, notes.get(id) ?? '');
    if (!v) { policySkips++; continue; }
    const cur = skipped.get(id) ?? { id, title: s.title.split(' › ').pop().replace(/\s*@\w+/g, ''), devices: [], ...v };
    cur.devices.push(s.device);
    skipped.set(id, cur);
  }
  const skippedHtml = [...skipped.values()].map((s) => {
    const p = planFor(s.id);
    return `<tr>
      <td><b>${esc(s.id)}</b><div class="small">${esc(s.title.replace(ID, '').trim())}</div></td>
      <td>${esc(s.why)}</td>
      <td class="who">${esc(s.person)}</td>
      <td class="small">${md(p.steps ? p.steps.slice(0, 220) : '')}</td>
    </tr>`;
  }).join('');

  const passed = json.results.filter((r) => r.status === 'passed').length;
  const when = new Date(json.finishedAt).toLocaleString('en-GB', { timeZone: 'Asia/Dhaka', dateStyle: 'medium', timeStyle: 'short' });

  return `<!doctype html><html><head><meta charset="utf-8">
  <link href="https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; border-radius: 0; }
    body { font-family: 'Open Sans', Arial, sans-serif; font-size: 10.5pt; color: #111; margin: 0; }
    h1 { font-size: 20pt; margin: 0 0 4px; font-weight: 800; }
    h2 { font-size: 14pt; margin: 22px 0 6px; padding: 6px 10px; background: #e7f5e9; border-top: 1px solid #111; border-bottom: 1px solid #111; }
    h3 { font-size: 11.5pt; margin: 16px 0 6px; }
    .meta { color: #3d4a3f; font-size: 9.5pt; }
    .counts { display: flex; border: 1px solid #111; margin: 12px 0; }
    .counts div { flex: 1; padding: 8px 10px; border-right: 1px solid #111; background: #f4fbf5; }
    .counts div:last-child { border-right: none; }
    .counts b { display: block; font-size: 16pt; }
    .intro { color: #3d4a3f; margin: 4px 0 10px; }
    .item { border: 1px solid #111; margin: 0 0 10px; page-break-inside: avoid; }
    .item-head { display: flex; background: #d3ecd6; border-bottom: 1px solid #111; }
    .item-head span { padding: 6px 10px; border-right: 1px solid #111; }
    .item-head .title { border-right: none; font-weight: 700; flex: 1; }
    .item-head .num { font-weight: 800; }
    .item-head .id { font-weight: 700; white-space: nowrap; }
    table { width: 100%; border-collapse: collapse; }
    .item th, .item td { text-align: left; vertical-align: top; padding: 6px 10px; border-bottom: 1px solid #111; }
    .item tr:last-child th, .item tr:last-child td { border-bottom: none; }
    .item th { width: 150px; background: #f4fbf5; border-right: 1px solid #111; font-weight: 700; }
    .grid { border: 1px solid #111; }
    .grid th, .grid td { text-align: left; vertical-align: top; padding: 6px 8px; border: 1px solid #111; }
    .grid th { background: #e7f5e9; font-size: 9pt; text-transform: uppercase; letter-spacing: .03em; }
    .grid tr { page-break-inside: avoid; }
    .who { font-weight: 700; white-space: nowrap; }
    .small { font-size: 8.5pt; color: #3d4a3f; }
    ol { margin: 0; padding-left: 18px; }
    pre { margin: 0; white-space: pre-wrap; word-break: break-word; font-family: inherit; font-size: 8.5pt; background: #f4fbf5; padding: 6px; }
    code { background: #e7f5e9; padding: 0 3px; font-family: inherit; }
    .none { padding: 10px; border: 1px solid #111; background: #f4fbf5; }
  </style></head><body>
    <h1>eComBaba test report: ${esc(section.title)}</h1>
    <div class="meta">Section ${esc(section.id.slice(0, 2))} · run ${esc(json.runId || '—')} · finished ${esc(when)} (Dhaka time) · https://app.ecombaba.xyz</div>
    <div class="counts">
      <div><b>${failed.size}</b>checks did not pass</div>
      <div><b>${json.bugs.length}</b>new bugs</div>
      <div><b>${stillBroken.length}</b>old bugs still broken</div>
      <div><b>${skipped.size}</b>checks skipped</div>
      <div><b>${passed}</b>checks worked</div>
    </div>

    <h2>Part 1 · Checks that did not pass (${failed.size})</h2>
    <p class="intro">For each one: what should happen, what happened instead, and the steps to see it yourself.</p>
    ${failedHtml || '<div class="none">Every check that ran passed.</div>'}
    ${oldBugsHtml}

    <h2>Part 2 · Checks that were skipped (${skipped.size})</h2>
    <p class="intro">Why each one was not checked, and whether a person has to do something.${policySkips ? ` ${policySkips} more were left out because they are only meant for other screen sizes.` : ''}</p>
    ${skippedHtml ? `<table class="grid"><tr><th style="width:24%">Check</th><th>Why it was skipped</th><th style="width:13%">Needs a person?</th><th style="width:26%">What the check does (from the plan)</th></tr>${skippedHtml}</table>` : '<div class="none">Nothing was skipped.</div>'}
  </body></html>`;
}

export async function renderPdf(html) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'load', timeout: 20_000 }).catch(() => page.setContent(html, { waitUntil: 'domcontentloaded' }));
    return await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '14mm', bottom: '16mm', left: '12mm', right: '12mm' },
      displayHeaderFooter: true,
      headerTemplate: '<span></span>',
      footerTemplate: '<div style="font-size:8px;width:100%;text-align:center;font-family:Arial">Page <span class="pageNumber"></span> of <span class="totalPages"></span></div>',
    });
  } finally {
    await browser.close();
  }
}
