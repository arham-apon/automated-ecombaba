/**
 * Writes latest/bugs/section_<nn>_<name>.md for every spec file that ran.
 * Input comes from test annotations (see helpers/report.ts):
 *   bug     → New Bugs, numbered S<nn>-01… (deduped by `key` across devices)
 *   retest  → Re-test Table, keyed by the ORIGINAL known-bug ID
 *   data    → Data Created
 * Plus: passed tests, failed tests without a bug annotation (to triage),
 * skipped tests with their reason, and 5xx responses seen.
 */
import type { FullResult, Reporter, TestCase, TestResult } from '@playwright/test/reporter';
import fs from 'node:fs';
import path from 'node:path';

interface Bug {
  key: string;
  title: string;
  severity: 'High' | 'Medium' | 'Low';
  steps: string[];
  expected: string;
  actual: string;
  apiProof?: unknown;
  screenshots?: string[];
}
interface Retest { id: string; status: 'Still Failing' | 'Fixed' | 'Blocked'; note: string }
interface Data { name: string; cleanedUp: boolean; note: string }

interface Section {
  file: string;
  bugs: Map<string, Bug & { tests: Set<string>; devices: Set<string> }>;
  retests: Map<string, Retest & { devices: Set<string> }>;
  data: Map<string, Data>;
  passed: string[];
  failed: { title: string; device: string; error: string; explained: boolean }[];
  facts: { title: string; device: string; text: string }[];
  skipped: { title: string; device: string; reason: string }[];
  serverErrors: Set<string>;
  results: { id: string; title: string; device: string; status: string; error: string; explained: boolean; ms: number }[];
}

const SEVERITY_ORDER = { High: 0, Medium: 1, Low: 2 } as const;
const RETEST_RANK = { 'Still Failing': 2, Blocked: 1, Fixed: 0 } as const;

const parse = <T>(s?: string): T | undefined => {
  try { return s ? (JSON.parse(s) as T) : undefined; } catch { return undefined; }
};
const strip = (s: string) => s.replace(/\u001b\[[0-9;]*m/g, '');
const esc = (s: string) => s.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');

export default class MarkdownBugReporter implements Reporter {
  private sections = new Map<string, Section>();
  private outDir = path.resolve(process.env.BUGS_DIR ?? 'latest/bugs');

  onTestEnd(test: TestCase, result: TestResult) {
    const file = path.basename(test.location.file);
    const m = file.match(/^(\d+)_(.+)\.spec\.ts$/);
    if (!m) return;
    const sec = this.section(file);
    const device = test.parent.project()?.name ?? '?';
    const title = test.titlePath().slice(3).join(' › ') || test.title;

    let explained = false;
    const seen = new Set<string>();
    const anns = [...test.annotations, ...result.annotations].filter((a) => { const k = `${a.type}|${a.description}`; if (seen.has(k)) return false; seen.add(k); return true; });
    // Plan IDs: PR-A01, RP2-B01, P2-A01, AC-A02/A03, S05-ALL, B1-02 …
    const testId = title.split(' › ').pop()!.match(/^[A-Z][A-Z0-9]{0,3}-[A-Z0-9]{2,5}(\/[A-Z0-9]{2,5})*/)?.[0] ?? title.split(' ')[0];
    for (const a of anns) {
      if (a.type === 'facts' && a.description) sec.facts.push({ title: testId, device, text: a.description });
      if (a.type === 'bug' || (a.type === 'retest' && /Still Failing/.test(a.description ?? ''))) explained = true;
      if (a.type === 'bug') {
        const b = parse<Bug>(a.description);
        if (!b) continue;
        const cur = sec.bugs.get(b.key) ?? { ...b, screenshots: [], tests: new Set<string>(), devices: new Set<string>() };
        cur.tests.add(testId);
        cur.devices.add(device);
        for (const s of b.screenshots ?? []) if (!cur.screenshots!.includes(s)) cur.screenshots!.push(s);
        if (SEVERITY_ORDER[b.severity] < SEVERITY_ORDER[cur.severity]) cur.severity = b.severity;
        if (!cur.apiProof && b.apiProof) cur.apiProof = b.apiProof;
        sec.bugs.set(b.key, cur);
      } else if (a.type === 'retest') {
        const r = parse<Retest>(a.description);
        if (!r) continue;
        const cur = sec.retests.get(r.id);
        if (!cur || RETEST_RANK[r.status] > RETEST_RANK[cur.status]) {
          sec.retests.set(r.id, { ...r, devices: new Set([...(cur?.devices ?? []), device]) });
        } else {
          cur.devices.add(device);
          if (r.note && !cur.note.includes(r.note)) cur.note = cur.note ? `${cur.note}; ${r.note}` : r.note;
        }
      } else if (a.type === 'data') {
        const d = parse<Data>(a.description);
        if (d) sec.data.set(d.name, { ...d, cleanedUp: (sec.data.get(d.name)?.cleanedUp ?? false) || d.cleanedUp });
      } else if (a.type === 'server-error' && a.description) {
        sec.serverErrors.add(a.description);
      }
    }

    const cleanErr = strip(result.errors.map((e) => e.message ?? '').join(' / ')).split(/\r?\n/).slice(0, 6).join(' ').slice(0, 600);
    sec.results.push({ id: testId, title, device, status: result.status, error: cleanErr, explained, ms: result.duration });
    const label = `${title} [${device}]`;
    if (result.status === 'passed') sec.passed.push(label);
    else if (result.status === 'skipped') {
      const reason = [...test.annotations, ...result.annotations].find((a) => a.type === 'skip' || a.type === 'fixme')?.description ?? '';
      sec.skipped.push({ title, device, reason });
    } else {
      const error = strip(result.errors.map((e) => e.message ?? '').join(' / ')).split('\n').slice(0, 3).join(' ').slice(0, 300);
      sec.failed.push({ title, device, error, explained });
    }
  }

  onEnd(_: FullResult) {
    fs.mkdirSync(this.outDir, { recursive: true });
    for (const sec of this.sections.values()) {
      const [, nn, name] = sec.file.match(/^(\d+)_(.+)\.spec\.ts$/)!;
      const out = path.join(this.outDir, `section_${nn}_${name}.md`);
      fs.writeFileSync(out, this.render(sec, nn, name));
      fs.writeFileSync(path.join(this.outDir, `section_${nn}_${name}.json`), JSON.stringify(this.toJson(sec, nn, name), null, 1));
      console.log(`  markdown bug report → ${path.relative(process.cwd(), out)}`);
    }
  }

  /** Machine-readable copy of the report, read by the UI server (server/server.mjs). */
  private toJson(sec: Section, nn: string, name: string) {
    const bugs = [...sec.bugs.values()].sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
    return {
      section: `${nn}_${name}`,
      runId: process.env.RUN_ID ?? '',
      finishedAt: new Date().toISOString(),
      bugs: bugs.map((b, i) => ({ id: `S${nn}-${String(i + 1).padStart(2, '0')}`, key: b.key, title: b.title, severity: b.severity, steps: b.steps, expected: b.expected, actual: b.actual, apiProof: b.apiProof ?? null, screenshots: b.screenshots ?? [], tests: [...b.tests], devices: [...b.devices] })),
      retests: [...sec.retests.values()].map((r) => ({ id: r.id, status: r.status, note: r.note, devices: [...r.devices] })),
      results: sec.results,
      facts: sec.facts,
      skipped: sec.skipped,
      serverErrors: [...sec.serverErrors],
      data: [...sec.data.values()],
    };
  }

  printsToStdio() {
    return false;
  }

  private section(file: string): Section {
    let s = this.sections.get(file);
    if (!s) {
      s = { file, bugs: new Map(), retests: new Map(), data: new Map(), passed: [], failed: [], skipped: [], serverErrors: new Set(), facts: [], results: [] };
      this.sections.set(file, s);
    }
    return s;
  }

  private render(sec: Section, nn: string, name: string): string {
    const L: string[] = [];
    const bugs = [...sec.bugs.values()].sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
    L.push(`# Section ${nn} · ${name.replace(/_/g, ' ')}: automated run`, '');
    L.push(`**Run:** ${new Date().toISOString().replace('T', ' ').slice(0, 16)} UTC · https://app.ecombaba.xyz · spec \`tests/${sec.file}\``, '');
    L.push('| New bugs | Re-tests | Passed | Failed (triage) | Skipped |', '|---|---|---|---|---|');
    L.push(`| ${bugs.length} | ${sec.retests.size} | ${sec.passed.length} | ${sec.failed.length} | ${sec.skipped.length} |`, '');

    L.push('## New bugs', '');
    if (!bugs.length) L.push('None.', '');
    bugs.forEach((b, i) => {
      const id = `S${nn}-${String(i + 1).padStart(2, '0')}`;
      L.push(`### ${id} · ${b.title}`, '');
      L.push(`- **Severity:** ${b.severity}`);
      L.push(`- **Found by:** ${[...b.tests].join(', ')} on ${[...b.devices].join(', ')}`);
      L.push('- **Steps:**');
      b.steps.forEach((s, j) => L.push(`  ${j + 1}. ${s}`));
      L.push(`- **Expected:** ${b.expected}`);
      L.push(`- **Actual:** ${b.actual}`);
      if (b.apiProof !== undefined) {
        L.push('- **API proof:**', '', '```json', JSON.stringify(b.apiProof, null, 2).slice(0, 2500), '```');
      }
      if (b.screenshots?.length) {
        L.push('- **Screenshots:**');
        b.screenshots.forEach((s) => L.push(`  - [${path.basename(s)}](../../${s})`));
      }
      L.push('');
    });

    L.push('## Re-test table (known bugs, original IDs)', '');
    if (!sec.retests.size) L.push('None recorded.', '');
    else {
      L.push('| ID | Status | Devices | Note |', '|---|---|---|---|');
      for (const r of [...sec.retests.values()].sort((a, b) => a.id.localeCompare(b.id)))
        L.push(`| ${r.id} | ${r.status} | ${[...r.devices].join(', ')} | ${esc(r.note)} |`);
      L.push('');
    }

    L.push('## Passed tests', '');
    if (!sec.passed.length) L.push('None.');
    sec.passed.forEach((p) => L.push(`- ${p}`));
    L.push('');

    const triage = sec.failed.filter((f) => !f.explained);
    const explainedFails = sec.failed.filter((f) => f.explained);
    if (triage.length) {
      L.push('## Failed assertions to triage', '', 'Failures not yet written up as a bug or re-test above. Check each one by hand before raising it.', '');
      L.push('| Test | Device | Error |', '|---|---|---|');
      triage.forEach((f) => L.push(`| ${esc(f.title)} | ${f.device} | ${esc(f.error)} |`));
      L.push('');
    }
    if (explainedFails.length) {
      L.push('## Failed because of the bugs above', '');
      explainedFails.forEach((f) => L.push(`- ${f.title} [${f.device}]`));
      L.push('');
    }
    if (sec.facts.length) {
      L.push('## Observations', '', '| Test | Device | Recorded |', '|---|---|---|');
      sec.facts.forEach((f) => L.push(`| ${esc(f.title)} | ${f.device} | ${esc(f.text.slice(0, 400))} |`));
      L.push('');
    }

    if (sec.skipped.length) {
      L.push('## Skipped', '', '| Test | Device | Reason |', '|---|---|---|');
      sec.skipped.forEach((s) => L.push(`| ${esc(s.title)} | ${s.device} | ${esc(s.reason)} |`));
      L.push('');
    }

    if (sec.serverErrors.size) {
      L.push('## 5xx responses seen', '');
      [...sec.serverErrors].forEach((e) => L.push(`- \`${e}\``));
      L.push('');
    }

    L.push('## Data created', '');
    if (!sec.data.size) L.push('None.');
    else {
      L.push('| Record | Cleaned up | Note |', '|---|---|---|');
      for (const d of sec.data.values()) L.push(`| ${esc(d.name)} | ${d.cleanedUp ? 'Yes' : 'see clean-up log'} | ${esc(d.note)} |`);
    }
    L.push('');
    // afterAll hooks write latest/bugs/section_<nn>_<name>.cleanup_<device>.txt
    const logs = fs.existsSync(this.outDir)
      ? fs.readdirSync(this.outDir).filter((f) => f.startsWith(`section_${nn}_${name}.cleanup`))
      : [];
    if (logs.length) {
      L.push('### Clean-up log', '');
      for (const f of logs) {
        L.push('```', fs.readFileSync(path.join(this.outDir, f), 'utf8').trim(), '```', '');
      }
    }
    return L.join('\n');
  }
}
