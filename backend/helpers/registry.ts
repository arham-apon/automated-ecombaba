/**
 * On-disk registry of SW records created in this run.
 * Playwright restarts the worker after a failed test, which wipes
 * module state, so anything later tests or the clean-up need lives here:
 *   latest/state/run_<RUN_ID>.json
 * globalTeardown reads it and cleans every section once, at the very end.
 */
import fs from 'node:fs';
import path from 'node:path';

export type Kind = 'product' | 'category' | 'promotion' | 'customer' | 'transfer' | 'other';

export interface Entry {
  section: string; // e.g. "01_products"
  kind: Kind;
  name: string;
  id?: number | string;
  project: string;
  meta?: Record<string, unknown>;
  at: string;
}

/** Workers import after globalSetup set RUN_ID; the main process must call currentRunId() at use time. */
export const RUN_ID = (process.env.RUN_ID ?? 'LOCAL').toUpperCase();
export const currentRunId = () => (process.env.RUN_ID ?? 'LOCAL').toUpperCase();
const file = () => path.resolve('latest/state', `run_${currentRunId()}.json`);

function load(): Entry[] {
  try {
    return JSON.parse(fs.readFileSync(file(), 'utf8')) as Entry[];
  } catch {
    return [];
  }
}

function save(all: Entry[]) {
  fs.mkdirSync(path.dirname(file()), { recursive: true });
  fs.writeFileSync(file(), JSON.stringify(all, null, 2));
}

export function record(e: Omit<Entry, 'at'>): Entry {
  const all = load();
  const existing = all.find((x) => x.section === e.section && x.kind === e.kind && (e.id !== undefined ? x.id === e.id : x.name === e.name));
  if (existing) {
    Object.assign(existing, e);
    save(all);
    return existing;
  }
  const entry = { ...e, at: new Date().toISOString() };
  all.push(entry);
  save(all);
  return entry;
}

export function find(section: string, kind: Kind, match: (e: Entry) => boolean): Entry | undefined {
  return load().find((e) => e.section === section && e.kind === kind && match(e));
}

export function rename(section: string, kind: Kind, oldName: string, newName: string) {
  const all = load();
  for (const e of all) if (e.section === section && e.kind === kind && e.name === oldName) e.name = newName;
  save(all);
}

export function forget(section: string, kind: Kind, name: string) {
  save(load().filter((e) => !(e.section === section && e.kind === kind && e.name === name)));
}

export function entries(section?: string): Entry[] {
  return load().filter((e) => !section || e.section === section);
}

export function registryFile() {
  return file();
}

/** Call from a spec's beforeAll so globalTeardown runs that section's clean-up even if nothing was created. */
export function markSectionRan(section: string, project: string) {
  record({ section, kind: 'other', name: 'section-ran', project });
}
