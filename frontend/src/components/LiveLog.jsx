import { useEffect, useRef, useState } from 'react';

/** Turns a raw runner line into something friendly. Returns null for noise. */
function friendly(line) {
  const t = line.match(/^\s*(ok|✓|x|✘|-)\s+\d+\s+\[([\w-]+)\]\s+›\s+[^›]+›\s+(?:[^›]+›\s+)?(.+?)(?:\s+\((\d+(?:\.\d+)?m?s)\))?$/);
  if (t) {
    const mark = { ok: 'Worked', '✓': 'Worked', x: 'Did not pass', '✘': 'Did not pass', '-': 'Skipped' }[t[1]];
    return { kind: mark === 'Worked' ? 'good' : mark === 'Skipped' ? 'skip' : 'bad', mark, text: t[3].replace(/\s*@\w+/g, ''), device: t[2], time: t[4] };
  }
  if (/clean-up \d+_\w+:/.test(line)) return { kind: 'info', mark: 'Cleaned up', text: line.replace(/^\s*clean-up\s*/, '') };
  if (/RUN_ID/.test(line)) return { kind: 'info', mark: 'Started', text: line.trim().replace(/RUN_ID (\w+):/, 'run $1 ·') };
  if (/^\s*\d+ (passed|failed|skipped|flaky)/.test(line)) return { kind: 'info', mark: 'Total', text: line.trim() };
  if (/\[auth:/.test(line)) return { kind: 'info', mark: 'Sign-in', text: line.replace(/\[auth:\w+\]\s*/, '') };
  return null;
}

const since = (iso) => {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  return `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`;
};

export default function LiveLog({ lines, progress, job, running }) {
  const [raw, setRaw] = useState(false);
  const [, tick] = useState(0);
  const box = useRef(null);
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [lines, raw]);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [running]);
  if (!job) return null;

  const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;
  const items = lines.map(friendly).filter(Boolean);
  const count = (k) => items.filter((i) => i.kind === k).length;
  const last = [...items].reverse().find((i) => ['good', 'bad', 'skip'].includes(i.kind));
  const shown = raw ? lines.map((l) => ({ kind: 'raw', text: l })) : items;

  return (
    <section className="live">
      <div className="live-stats">
        <div>
          <span className="label">{running ? 'Running now' : job.status === 'stopped' ? 'Stopped' : 'Finished'}</span>
          <strong>{job.label}</strong>
          {job.runId && <span className="tiny">run {job.runId}</span>}
        </div>
        <div><span className="big">{progress.total ? `${pct}%` : '…'}</span><span className="tiny">{progress.done} of {progress.total || '?'} checks</span></div>
        <div><span className="big">{count('good')}</span><span className="tiny">worked</span></div>
        <div><span className="big">{count('bad')}</span><span className="tiny">did not pass</span></div>
        <div><span className="big">{count('skip')}</span><span className="tiny">skipped</span></div>
        <div><span className="big small-big">{since(job.startedAt)}</span><span className="tiny">time so far</span></div>
      </div>
      <div className="bar"><div style={{ width: `${pct}%` }} /></div>
      <div className="live-now">
        <span className="tiny">{running ? 'Last finished check' : 'Last check'}</span>
        <span>{last ? `${last.mark} · ${last.text}` : running ? 'Getting ready: opening a browser and checking the sign-in…' : '—'}</span>
        <button className="text-btn" onClick={() => setRaw((r) => !r)}>{raw ? 'Simple view' : 'Full log'}</button>
      </div>
      {!running && job.status === 'stopped' && <div className="notice soft">The run was stopped. Press "Clean up last run" so its test data is tidied away.</div>}
      <div className="log" ref={box}>
        {shown.length === 0 && <div className="log-line tiny">Waiting for the first result…</div>}
        {shown.map((it, i) => (
          <div key={i} className={`log-line ${it.kind}`}>
            {it.mark && <span className="log-mark">{it.mark}</span>}
            {it.device && <span className="log-device">{it.device}</span>}
            <span className="log-text">{it.text}</span>
            {it.time && <span className="tiny">{it.time}</span>}
          </div>
        ))}
      </div>
    </section>
  );
}
