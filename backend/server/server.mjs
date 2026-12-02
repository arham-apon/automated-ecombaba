/**
 * eComBaba Test Desk — local control server for the UI in ../frontend.
 *
 *   npm run ui          → http://localhost:4545
 *
 * What it does (local machine only, binds to 127.0.0.1):
 *  - lists the test sections and every check in them (read from tests/*.spec.ts)
 *  - starts ONE Playwright run at a time and streams its output live (SSE)
 *  - stops a run, and runs the clean-up for an interrupted run
 *  - opens the sign-in window (npm run auth:admin / auth:staff) — the person signs in
 *  - serves results (latest/bugs/section_*.json + clean-up logs), screenshots and exports
 *  - serves the built frontend (../frontend/dist)
 * It never reads, stores or prints passwords or tokens.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.resolve(ROOT, '../frontend/dist');
const PORT = Number(process.env.UI_PORT ?? 4545);
const BUGS = path.join(ROOT, 'latest/bugs');

const SECTIONS = [
  { id: '01_products', title: 'Products', about: 'Adding, editing and finding products, plus categories, barcodes and labels.', changes: 'Creates test products and categories named "SW PROD …" / "SW CAT …", then archives or deletes them.' },
  { id: '02_inventory', title: 'Inventory', about: 'Stock numbers, adjustments, write-offs, transfers and stock history.', changes: 'Creates one "SW INV Tee" product, moves its stock up and down, then writes it back to 0 and archives it.' },
  { id: '03_promotions', title: 'Promotions', about: 'Sales and coupon codes: creating them, switching them on and off, and checking the price in POS.', changes: 'Creates "SW PROMO …" promotions and one test product. Every SW promotion is paused at the end.' },
  { id: '04_delivery_charge', title: 'Delivery charge', about: 'Inside and outside Dhaka delivery fees, and what happens when they change.', changes: 'Changes the live delivery fees for a moment. They are always put back to ৳80 / ৳80 and checked.' },
  { id: '05_action_center', title: 'Action Center', about: 'Stock and order alerts: are they right, do the counts match, do Resolve and Dismiss work?', changes: 'Creates one "SW AC Tee" product to trigger alerts, then cleans it and its alerts up.' },
  { id: '06_offline_operations', title: 'Offline operations', about: 'Offline selling devices, heartbeats and syncing.', changes: 'Read-only, unless you tick "Include offline sale tests".' },
  { id: '07_reports', title: 'Reports', about: 'Every report page: do the numbers add up, do filters and exports work?', changes: 'Read-only. Report schedules are opened but never saved, so nothing is sent.' },
  { id: '08_activity_log', title: 'Activity log', about: 'Is every change written down, at the right time, and easy to find?', changes: 'Read-only. Never signs you out.' },
  { id: '09_customer_insights', title: 'Customer insights', about: 'Customer intelligence numbers, segments, the live view and the order tracer.', changes: 'Read-only. Call / WhatsApp / SMS buttons are only inspected, never pressed.' },
  { id: '11_orders', title: 'Orders', sales: true, about: 'The order list, tab counts, search, the order window, and creating, paying and cancelling orders.', changes: 'Read-only unless you tick "Include real-sale tests". Then it makes "SW ORD …" orders and cancels them all at the end.' },
  { id: '12_customers', title: 'Customers', sales: true, about: 'The customer list, search, money figures per customer, export, and adding customers.', changes: 'Read-only unless you tick "Include real-sale tests". Then it adds "SW CUS …" customers (customers can\'t be deleted, so they stay as test records).' },
  { id: '13_returns_exchanges', title: 'Returns & exchanges', sales: true, about: 'The Returns Ledger, the return and exchange forms, refund amounts and stock.', changes: 'Read-only unless you tick "Include real-sale tests". Then it makes a small SW sale, returns or exchanges it, and returns whatever is left at the end.' },
  { id: '14_pos', title: 'POS', sales: true, about: 'Classic POS: search, cart, discounts, payments, guards and the sale itself.', changes: 'Read-only unless you tick "Include real-sale tests". Then it sells the "SW POS …" product and fully returns every sale at the end.' },
  { id: '15_pos2', title: 'POS 2', sales: true, about: 'The Bangla POS: catalogue, filters, sorting, carts, price modes and the sale.', changes: 'Read-only unless you tick "Include real-sale tests". Then it sells the "SW PS2 …" product and fully returns every sale at the end.' },
  { id: '16_social_orders', title: 'Social orders', sales: true, about: 'New Social Order: product search, delivery details, payment modes, checks and saving.', changes: 'Read-only unless you tick "Include real-sale tests". Then it saves "SW SOC …" orders and cancels them all at the end.' },
  { id: '17_reports_reconciliation', title: 'Reports vs orders', about: 'Do the report numbers match the Orders, Returns and Customers screens?', changes: 'Read-only.' },
  { id: '18_action_center_followups', title: 'Action Center follow-ups', about: 'Order alerts, links, severity labels and the Dashboard count.', changes: 'Read-only.' },
];
const DEVICES = ['D1', 'D2', 'D3-portrait', 'D3-landscape', 'M1', 'M2', 'M3'];

/* ── Checks per section, read from the spec files ───────────── */
const ID_RE = /(?:test(?:\.(fixme|skip))?\(|^\s*['"`])\s*['"`]?((?:PR|IN|PM|DC|AC|OF|RP2|AL|CI)-[A-Z]\d{2}[^'"`]*)['"`]/;
function checksFor(sectionId) {
  const file = path.join(ROOT, 'tests', `${sectionId}.spec.ts`);
  if (!fs.existsSync(file)) return [];
  const out = [];
  const seen = new Set();
  let groupKind = null; // a `for (const id of [...])` block marked fixme
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (/for \(const id of \[/.test(line)) groupKind = 'pending';
    // Test titles start with the plan ID followed by a space ("PR-A01 counts agree …"); screenshot labels like "PR-A11_docket" do not.
    const ids = [...line.matchAll(/(['"`])((?:PR|IN|PM|DC|AC|OF|RP2|AL|CI|OR|CU|RE|PS|P2|SO|S05|B1)-[A-Z0-9]{2,5}(?:\/[A-Z0-9]{2,5})* (?:\\.|(?!\1).)+)\1/g)].map((m) => m[2].replace(/\\(.)/g, '$1'));
    for (const full of ids) {
      const id = full.match(/^\S+/)[0];
      if (seen.has(id)) continue;
      seen.add(id);
      const kind = /test\.fixme\(/.test(line) || (groupKind && !/test\(/.test(line)) ? 'pending' : /test\.skip\(/.test(line) ? 'manual' : 'auto';
      out.push({ id, name: full.replace(/^\S+\s*/, '').replace(/\s*@\w+/g, '').trim(), kind, mobile: /@mobile/.test(full), primary: /@primary/.test(full) });
    }
    if (groupKind && /^\s*\}\s*$/.test(line)) groupKind = null;
  }
  return out;
}
void ID_RE;

/* ── Results ─────────────────────────────────────────────── */
function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}
function resultsFor(sectionId) {
  const json = readJson(path.join(BUGS, `section_${sectionId}.json`));
  const cleanupFile = path.join(BUGS, `section_${sectionId}.cleanup.txt`);
  const cleanup = fs.existsSync(cleanupFile) ? fs.readFileSync(cleanupFile, 'utf8') : '';
  return json ? { ...json, cleanup } : { section: sectionId, empty: true, cleanup };
}
function summaryFor(sectionId) {
  const r = resultsFor(sectionId);
  if (r.empty) return { section: sectionId, empty: true };
  const st = (s) => r.results.filter((x) => x.status === s).length;
  return {
    section: sectionId,
    finishedAt: r.finishedAt,
    runId: r.runId,
    bugs: r.bugs.length,
    serious: r.bugs.filter((b) => b.severity === 'High').length,
    stillBroken: r.retests.filter((x) => x.status === 'Still Failing').length,
    fixed: r.retests.filter((x) => x.status === 'Fixed').length,
    passed: st('passed'),
    failed: st('failed') + st('timedOut') + st('interrupted'),
    toCheck: r.results.filter((x) => x.status !== 'passed' && x.status !== 'skipped' && !x.explained).length,
  };
}

/* ── One job at a time ───────────────────────────────────── */
let job = null; // { id, kind, label, runId, section, args, startedAt, lines, status, exitCode, total, done, child }
const clients = new Set();

function broadcast(event, data) {
  const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) res.write(msg);
}
function publicJob() {
  if (!job) return null;
  const { child, lines, ...rest } = job;
  return { ...rest, lineCount: lines.length };
}
function addLine(text) {
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\u001b\[[0-9;]*[A-Za-z]/g, '').trimEnd();
    if (!line) continue;
    job.lines.push(line);
    if (job.lines.length > 5000) job.lines.shift();
    const total = line.match(/Running (\d+) tests? using/);
    if (total) job.total = Number(total[1]);
    if (/^\s*(ok|✓|x|✘|-)\s+\d+\s+\[/.test(line)) job.done += 1;
    broadcast('line', { line, done: job.done, total: job.total });
  }
}

function startJob({ kind, label, cmd, args, env = {}, section = null, runId = null }) {
  if (job && job.status === 'running') throw new Error('A run is already going. Wait for it to finish, or stop it first.');
  job = { id: Date.now().toString(36), kind, label, runId, section, args, startedAt: new Date().toISOString(), lines: [], status: 'running', exitCode: null, total: 0, done: 0, child: null };
  const child = spawn(cmd, args, { cwd: ROOT, shell: true, env: { ...process.env, FORCE_COLOR: '0', ...env } });
  job.child = child;
  child.stdout.on('data', (d) => addLine(d.toString()));
  child.stderr.on('data', (d) => addLine(d.toString()));
  child.on('exit', (code) => {
    if (!job) return;
    job.status = job.status === 'stopping' ? 'stopped' : code === 0 ? 'finished' : 'finished-with-failures';
    job.exitCode = code;
    job.child = null;
    broadcast('end', publicJob());
  });
  broadcast('start', publicJob());
  return publicJob();
}

function stopJob() {
  if (!job?.child) return false;
  job.status = 'stopping';
  if (process.platform === 'win32') execFile('taskkill', ['/pid', String(job.child.pid), '/T', '/F'], () => {});
  else job.child.kill('SIGTERM');
  return true;
}

/* ── HTTP ────────────────────────────────────────────────── */
const send = (res, code, body, type = 'application/json') => {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(type === 'application/json' ? JSON.stringify(body) : body);
};
const readBody = (req) => new Promise((resolve) => {
  let b = '';
  req.on('data', (c) => (b += c));
  req.on('end', () => { try { resolve(b ? JSON.parse(b) : {}); } catch { resolve({}); } });
});
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.csv': 'text/csv', '.pdf': 'application/pdf', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };

function serveFile(res, base, rel) {
  const file = path.resolve(base, rel);
  if (!file.startsWith(base) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return false;
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
  return true;
}

const newRunId = () => `U${Date.now().toString(36).slice(-5).toUpperCase()}`;

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const p = url.pathname;
  try {
    if (p === '/api/status' && req.method === 'GET') {
      return send(res, 200, {
        admin: fs.existsSync(path.join(ROOT, 'auth/admin.json')),
        staff: fs.existsSync(path.join(ROOT, 'auth/staff.json')),
        adminSavedAt: fs.existsSync(path.join(ROOT, 'auth/admin.json')) ? fs.statSync(path.join(ROOT, 'auth/admin.json')).mtime : null,
        job: publicJob(),
        devices: DEVICES,
      });
    }
    if (p === '/api/sections' && req.method === 'GET') {
      const { readSkipReasons } = await import('./pdfReport.mjs');
      return send(res, 200, SECTIONS.map((s) => {
        const reasons = readSkipReasons(ROOT, s.id);
        return { ...s, checks: checksFor(s.id).map((c) => ({ ...c, reason: reasons.get(c.id) ?? '' })), summary: summaryFor(s.id) };
      }));
    }
    const pdf = p.match(/^\/api\/pdf\/([\w-]+)$/);
    if (pdf && req.method === 'GET') {
      const section = SECTIONS.find((s) => s.id === pdf[1]);
      if (!section) return send(res, 404, { error: 'Unknown section.' });
      if (!fs.existsSync(path.join(BUGS, `section_${section.id}.json`))) return send(res, 404, { error: 'This section has no results yet. Run it first.' });
      const { buildSectionHtml, renderPdf } = await import('./pdfReport.mjs');
      const json = JSON.parse(fs.readFileSync(path.join(BUGS, `section_${section.id}.json`), 'utf8'));
      const buf = await renderPdf(buildSectionHtml(ROOT, section));
      res.writeHead(200, {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="ecombaba_${section.id}_${json.runId || 'report'}.pdf"`,
        'Cache-Control': 'no-store',
      });
      return res.end(buf);
    }
    const m = p.match(/^\/api\/results\/([\w-]+)$/);
    if (m && req.method === 'GET') return send(res, 200, resultsFor(m[1]));

    if (p === '/api/run' && req.method === 'POST') {
      const body = await readBody(req);
      const sections = body.section === 'all' ? SECTIONS.map((s) => s.id) : [body.section].filter((s) => SECTIONS.some((x) => x.id === s));
      if (!sections.length) return send(res, 400, { error: 'Unknown section.' });
      const devices = (body.devices ?? ['D1']).filter((d) => DEVICES.includes(d));
      if (!devices.length) return send(res, 400, { error: 'Pick at least one device.' });
      const runId = newRunId();
      const args = ['playwright', 'test', ...sections.map((s) => `tests/${s}.spec.ts`), ...devices.map((d) => `--project=${d}`), '--reporter=list,html,./reporters/markdown-bug-reporter.ts'];
      if (body.grep) args.push('-g', JSON.stringify(String(body.grep)));
      const env = {
        RUN_ID: runId,
        ...(body.offline ? { RUN_OFFLINE_TESTS: 'true' } : {}),
        ...(body.sales ? { RUN_SALE_TESTS: 'true' } : {}),
        ...(body.allDevices ? { ALL_DEVICES: 'true' } : {}),
      };
      const label = body.grep ? `${body.grep}` : body.section === 'all' ? 'All sections' : SECTIONS.find((s) => s.id === sections[0]).title;
      return send(res, 200, startJob({ kind: 'test', label, cmd: 'npx', args, env, section: body.section, runId }));
    }
    if (p === '/api/stop' && req.method === 'POST') return send(res, 200, { stopped: stopJob(), job: publicJob() });

    if (p === '/api/cleanup' && req.method === 'POST') {
      const body = await readBody(req);
      const runId = String(body.runId ?? job?.runId ?? '').replace(/[^\w-]/g, '');
      if (!runId) return send(res, 400, { error: 'No run to clean up.' });
      return send(res, 200, startJob({ kind: 'cleanup', label: `Clean-up of run ${runId}`, cmd: 'node', args: ['scripts/cleanup.mts', runId], runId }));
    }
    const a = p.match(/^\/api\/signin\/(admin|staff)$/);
    if (a && req.method === 'POST') {
      return send(res, 200, startJob({ kind: 'signin', label: a[1] === 'admin' ? 'Owner sign-in' : 'Staff sign-in', cmd: 'node', args: ['scripts/save-auth.mts', a[1]] }));
    }
    if (p === '/api/events' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
      res.write(`event: hello\ndata: ${JSON.stringify({ job: publicJob(), lines: job?.lines.slice(-400) ?? [] })}\n\n`);
      clients.add(res);
      const ping = setInterval(() => res.write(': ping\n\n'), 20_000);
      req.on('close', () => { clearInterval(ping); clients.delete(res); });
      return;
    }
    if (p.startsWith('/files/')) {
      const rel = decodeURIComponent(p.slice('/files/'.length));
      if (/^latest\/(screenshots|exports)\//.test(rel) && serveFile(res, ROOT, rel)) return;
      return send(res, 404, { error: 'Not found' });
    }
    if (p === '/report' || p.startsWith('/report/')) {
      if (serveFile(res, path.join(ROOT, 'playwright-report'), p === '/report' ? 'index.html' : p.slice('/report/'.length))) return;
      return send(res, 404, 'No HTML report yet.', 'text/plain');
    }
    // Frontend (built) — single page app.
    if (fs.existsSync(DIST)) {
      if (p !== '/' && serveFile(res, DIST, p.slice(1))) return;
      if (serveFile(res, DIST, 'index.html')) return;
    }
    return send(res, 404, 'Frontend not built yet: run  npm run build  in the frontend folder.', 'text/plain');
  } catch (e) {
    return send(res, 409, { error: e.message });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`eComBaba Test Desk → http://localhost:${PORT}`);
});
