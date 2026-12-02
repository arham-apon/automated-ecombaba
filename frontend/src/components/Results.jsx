import { useState } from 'react';
import { api, fileUrl } from '../api.js';
import { SEVERITY, RETEST, STATUS, KIND, deviceName, plainReason, plainSkip, timeAgo } from '../words.js';

/* ── Summary strip ───────────────────────────────────── */
export function SummaryStrip({ results }) {
  const st = (s) => results.results.filter((r) => r.status === s).length;
  const toLook = results.results.filter((r) => !['passed', 'skipped'].includes(r.status) && !r.explained).length;
  const cells = [
    ['New problems', results.bugs.length],
    ['Serious ones', results.bugs.filter((b) => b.severity === 'High').length],
    ['Old bugs still broken', results.retests.filter((r) => r.status === 'Still Failing').length],
    ['Old bugs now fixed', results.retests.filter((r) => r.status === 'Fixed').length],
    ['Checks that worked', st('passed')],
    ['Need a person to look', toLook],
  ];
  return (
    <div className="strip">
      {cells.map(([k, v]) => (
        <div key={k} className="strip-cell">
          <span className="big">{v}</span>
          <span className="tiny">{k}</span>
        </div>
      ))}
      <div className="strip-cell wide">
        <span className="tiny">Last checked</span>
        <span>{timeAgo(results.finishedAt)}</span>
        <span className="tiny">run {results.runId || '—'}</span>
      </div>
    </div>
  );
}

/* ── One problem, explained ──────────────────────────── */
function Problem({ bug, open, onToggle }) {
  const sev = SEVERITY[bug.severity] ?? SEVERITY.Low;
  return (
    <article className={`problem sev-${bug.severity}`}>
      <button className="problem-head" onClick={onToggle} aria-expanded={open}>
        <span className="problem-sev">
          <strong>{sev.word}</strong>
          <span className="tiny">{bug.id}</span>
        </span>
        <span className="problem-title">{bug.title}</span>
        <span className="problem-where tiny">Seen on: {bug.devices.map(deviceName).join(', ')}</span>
        <span className="problem-toggle">{open ? 'Hide details' : 'Show details'}</span>
      </button>
      {open && (
        <div className="problem-body">
          <div className="pb-row">
            <div className="pb-label">How bad is it?</div>
            <div>{sev.word}. {sev.hint}</div>
          </div>
          <div className="pb-row">
            <div className="pb-label">What should happen</div>
            <div>{bug.expected}</div>
          </div>
          <div className="pb-row">
            <div className="pb-label">What happened instead</div>
            <div>{bug.actual}</div>
          </div>
          <div className="pb-row">
            <div className="pb-label">See it yourself</div>
            <ol className="steps">
              {bug.steps.map((s, i) => <li key={i}>{s}</li>)}
            </ol>
          </div>
          <div className="pb-row">
            <div className="pb-label">Found by</div>
            <div>Check {bug.tests.join(', ')} on {bug.devices.map(deviceName).join(', ')}</div>
          </div>
          {bug.screenshots.length > 0 && (
            <div className="pb-row">
              <div className="pb-label">Pictures</div>
              <div className="shots">
                {bug.screenshots.map((s) => (
                  <a key={s} href={fileUrl(s)} target="_blank" rel="noreferrer" className="shot">
                    <img src={fileUrl(s)} alt={`Screenshot ${s.split('/').pop()}`} loading="lazy" />
                    <span className="tiny">{/_M1\.png$/.test(s) ? 'On a phone' : /_D1\.png$/.test(s) ? 'On a desktop' : s.split('/').pop()}</span>
                  </a>
                ))}
              </div>
            </div>
          )}
          {bug.apiProof && (
            <div className="pb-row">
              <div className="pb-label">Proof from the server</div>
              <pre className="proof">{JSON.stringify(bug.apiProof, null, 2)}</pre>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

export function Problems({ bugs }) {
  const [open, setOpen] = useState(() => new Set(bugs.filter((b) => b.severity === 'High').map((b) => b.id)));
  const toggle = (id) => setOpen((cur) => { const n = new Set(cur); n.has(id) ? n.delete(id) : n.add(id); return n; });
  if (!bugs.length) return <Block title="New problems found">Nothing new found in this section. Good news.</Block>;
  return (
    <Block
      title={`New problems found (${bugs.length})`}
      extra={<button className="text-btn" onClick={() => setOpen(open.size === bugs.length ? new Set() : new Set(bugs.map((b) => b.id)))}>{open.size === bugs.length ? 'Close all' : 'Open all'}</button>}
      flush
    >
      {bugs.map((b) => <Problem key={b.id} bug={b} open={open.has(b.id)} onToggle={() => toggle(b.id)} />)}
    </Block>
  );
}

/* ── Old bugs re-checked ─────────────────────────────── */
export function OldBugs({ retests }) {
  if (!retests.length) return null;
  const order = { 'Still Failing': 0, Blocked: 1, Fixed: 2 };
  return (
    <Block title="Old bugs we checked again" flush>
      <table className="grid">
        <thead><tr><th>Bug</th><th>Result</th><th>Where</th><th>What we saw</th></tr></thead>
        <tbody>
          {[...retests].sort((a, b) => order[a.status] - order[b.status]).map((r) => (
            <tr key={r.id} className={`rt-${r.status.replace(' ', '')}`}>
              <td><strong>{r.id}</strong></td>
              <td><strong>{RETEST[r.status]?.word}</strong><div className="tiny">{RETEST[r.status]?.hint}</div></td>
              <td>{r.devices.map(deviceName).join(', ')}</td>
              <td className="note">{r.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Block>
  );
}

/* ── Failed checks that are not written up yet ───────── */
export function NeedsALook({ results }) {
  const rows = results.filter((r) => !['passed', 'skipped'].includes(r.status) && !r.explained);
  const [raw, setRaw] = useState(null);
  if (!rows.length) return null;
  return (
    <Block title={`Needs a person to look (${rows.length})`} flush intro="These checks did not pass, but we are not sure yet if the app is wrong or the check needs adjusting. Try the steps by hand before reporting them.">
      <table className="grid">
        <thead><tr><th>Check</th><th>Screen</th><th>Why it did not pass</th><th /></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td><strong>{r.id}</strong><div className="tiny">{r.title.split(' › ').pop().replace(/^\S+\s/, '').replace(/\s*@\w+/g, '')}</div></td>
              <td>{deviceName(r.device)}</td>
              <td>
                {plainReason(r.error)}
                {raw === i && <pre className="proof">{r.error}</pre>}
              </td>
              <td><button className="text-btn" onClick={() => setRaw(raw === i ? null : i)}>{raw === i ? 'Hide' : 'Technical'}</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </Block>
  );
}

/* ── Every check in the section, with its last result ─ */
export function Checks({ section, results, running, act, status }) {
  const byId = new Map();
  for (const r of results?.results ?? []) {
    const list = byId.get(r.id) ?? [];
    list.push(r);
    byId.set(r.id, list);
  }
  const [filter, setFilter] = useState('all');
  const shown = section.checks.filter((c) => {
    const res = byId.get(c.id) ?? [];
    if (filter === 'bad') return res.some((r) => !['passed', 'skipped'].includes(r.status));
    if (filter === 'person') return c.kind !== 'auto';
    if (filter === 'phone') return c.mobile;
    return true;
  });
  const summary = (res) => {
    const run = res.filter((r) => r.status !== 'skipped');
    if (!res.length) return 'Not run yet';
    if (!run.length) return plainSkip(res[0]?.error || '') === 'Not meant for this screen size.' ? 'Not run on the chosen sizes' : 'Not checked';
    const bad = run.filter((r) => r.status !== 'passed');
    if (!bad.length) return `Worked on ${run.map((r) => deviceName(r.device)).join(', ')}`;
    return `${STATUS[bad[0].status] ?? 'Did not pass'} on ${bad.map((r) => deviceName(r.device)).join(', ')}`;
  };
  return (
    <Block
      title={`Every check in this section (${section.checks.length})`}
      flush
      extra={
        <span className="filters">
          {[['all', 'All'], ['bad', 'Did not pass'], ['person', 'Needs a person'], ['phone', 'Phone only']].map(([k, l]) => (
            <button key={k} className={filter === k ? 'chip on' : 'chip'} onClick={() => setFilter(k)}>{l}</button>
          ))}
        </span>
      }
    >
      <table className="grid">
        <thead><tr><th>Check</th><th>What it looks at</th><th>Type</th><th>Last result</th><th /></tr></thead>
        <tbody>
          {shown.map((c) => {
            const res = byId.get(c.id) ?? [];
            const bad = res.some((r) => !['passed', 'skipped'].includes(r.status));
            return (
              <tr key={c.id} className={bad ? 'row-bad' : ''}>
                <td><strong>{c.id}</strong>{c.mobile && <div className="tiny">phones and tablets</div>}</td>
                <td>{c.name}</td>
                <td className="tiny">{KIND[c.kind]}</td>
                <td>{summary(res)}</td>
                <td>
                  {c.kind === 'auto' && (
                    <button
                      className="text-btn"
                      disabled={running || !status?.admin}
                      onClick={() => act(() => api.run({ section: section.id, devices: c.mobile ? ['M1'] : ['D1'], grep: c.id }))}
                    >
                      Run only this
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Block>
  );
}

/* ── Notes, skipped, server errors, clean-up ─────────── */
export function Notes({ results }) {
  const skipped = results.skipped.filter((s) => !/device policy/i.test(s.reason));
  const uniq = (xs, key) => [...new Map(xs.map((x) => [key(x), x])).values()];
  return (
    <>
      {results.facts.length > 0 && (
        <Block title="Notes we took along the way" flush intro="Things worth knowing that are not bugs on their own: counts, what the page offered, timings.">
          <table className="grid">
            <tbody>
              {uniq(results.facts, (f) => f.title + f.text).map((f, i) => (
                <tr key={i}><td><strong>{f.title}</strong><div className="tiny">{deviceName(f.device)}</div></td><td className="note">{f.text}</td></tr>
              ))}
            </tbody>
          </table>
        </Block>
      )}
      {skipped.length > 0 && (
        <Block title="Not checked this time" flush>
          <table className="grid">
            <tbody>
              {uniq(skipped, (s) => s.title).map((s, i) => (
                <tr key={i}><td>{s.title.split(' › ').pop().replace(/\s*@\w+/g, '')}</td><td>{plainSkip(s.reason)}</td></tr>
              ))}
            </tbody>
          </table>
        </Block>
      )}
      {results.serverErrors.length > 0 && (
        <Block title="Server errors we ran into" intro="The app's server answered with an error while the checks were running.">
          <ul className="plain">{results.serverErrors.map((e) => <li key={e}>{e}</li>)}</ul>
        </Block>
      )}
      <Block title="Test data and clean-up" intro="Everything the checks create is named SW … and removed or switched off at the end.">
        {results.cleanup ? <pre className="proof">{results.cleanup}</pre> : <span>No clean-up log for this section yet.</span>}
      </Block>
    </>
  );
}

/* ── Building block: a titled band separated by black lines ── */
export function Block({ title, intro, extra, flush, children }) {
  return (
    <section className="block">
      <div className="block-head">
        <h2>{title}</h2>
        {extra}
      </div>
      {intro && <p className="block-intro">{intro}</p>}
      <div className={flush ? 'block-body flush' : 'block-body'}>{children}</div>
    </section>
  );
}
