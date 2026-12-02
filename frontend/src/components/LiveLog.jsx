import { useEffect, useRef, useState } from 'react';

/** Turns a raw runner line into something friendly. Returns null for noise. */
function friendly(line) {
  const t = line.match(/^\s*(ok|✓|x|✘|-)\s+\d+\s+\[([\w-]+)\]\s+›\s+[^›]+›\s+(?:[^›]+›\s+)?(.+?)(?:\s+\((\d+(?:\.\d+)?m?s)\))?$/);
  if (t) {
    const mark = { ok: 'Worked', '✓': 'Worked', x: 'Did not pass', '✘': 'Did not pass', '-': 'Skipped' }[t[1]];
    return { kind: mark === 'Worked' ? 'good' : mark === 'Skipped' ? 'skip' : 'bad', text: `${mark} · ${t[3].replace(/\s*@\w+/g, '')}`, device: t[2], time: t[4] };
  }
  if (/clean-up \d+_\w+:/.test(line)) return { kind: 'info', text: `Cleaned up: ${line.replace(/^\s*clean-up\s*/, '')}` };
  if (/RUN_ID/.test(line)) return { kind: 'info', text: line.trim().replace(/RUN_ID (\w+):/, 'Run $1:') };
  if (/^\s*\d+ (passed|failed|skipped|flaky)/.test(line)) return { kind: 'info', text: line.trim() };
  if (/\[auth:/.test(line)) return { kind: 'info', text: line.replace(/\[auth:\w+\]\s*/, '') };
  return null;
}

export default function LiveLog({ lines, progress, job, running }) {
  const [raw, setRaw] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [lines, raw]);
  if (!job) return null;
  const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;
  const items = raw ? lines.map((l) => ({ kind: 'raw', text: l })) : lines.map(friendly).filter(Boolean);

  return (
    <section className="live">
      <div className="live-head">
        <div>
          <span className="label">{running ? 'Running now' : 'Last run'}</span>
          <strong> {job.label}</strong>
          {job.runId && <span className="tiny"> · run {job.runId}</span>}
        </div>
        <div className="tiny">
          {progress.total ? `${progress.done} of ${progress.total} checks · ${pct}%` : running ? 'Getting ready… (opens a browser, checks the sign-in)' : ''}
          {!running && job.status === 'stopped' && ' · Stopped. Press "Clean up last run" to tidy the test data.'}
        </div>
        <button className="text-btn" onClick={() => setRaw((r) => !r)}>{raw ? 'Show simple view' : 'Show full log'}</button>
      </div>
      <div className="bar"><div style={{ width: `${pct}%` }} /></div>
      <div className="log" ref={box}>
        {items.length === 0 && <div className="log-line tiny">Waiting for the first result…</div>}
        {items.map((it, i) => (
          <div key={i} className={`log-line ${it.kind}`}>
            {it.device && <span className="log-device">{it.device}</span>}
            <span>{it.text}</span>
            {it.time && <span className="tiny"> {it.time}</span>}
          </div>
        ))}
      </div>
    </section>
  );
}
