/**
 * Runs the end-of-run clean-up on its own, for a run that was interrupted.
 *   npm run cleanup -- F1
 * It runs one read-only check (FW-01) under that RUN_ID so Playwright's
 * globalTeardown cleans every section recorded in latest/state/run_<RUN_ID>.json,
 * and always re-checks delivery charge 80 / 80 and pauses active SW PROMO promotions.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const runId = (process.argv[2] ?? process.env.RUN_ID ?? '').toUpperCase();
if (!runId) {
  console.error('Usage: npm run cleanup -- <RUN_ID>   (see latest/state/run_<RUN_ID>.json)');
  process.exit(1);
}
if (!fs.existsSync(`latest/state/run_${runId}.json`)) console.warn(`No latest/state/run_${runId}.json: only the settings checks will run.`);

const child = spawn('npx', ['playwright', 'test', 'tests/00_framework.spec.ts', '--project=D1', '-g', 'FW-01', '--reporter=list'], {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, RUN_ID: runId, RAN_SECTIONS: '03_promotions,04_delivery_charge' },
});
child.on('exit', (code) => process.exit(code ?? 0));
