import { useState } from 'react';
import { api } from '../api.js';
import { DEVICE_NAMES } from '../words.js';

/**
 * Device picker + Start / Stop / Clean up, in one strip.
 * `target` is a section id or "all".
 */
export default function RunControls({ target, label, status, running, job, act, offlineOption = false, salesOption = false }) {
  const [devices, setDevices] = useState(['D1']);
  const [offline, setOffline] = useState(false);
  const [sales, setSales] = useState(false);
  const toggle = (d) => setDevices((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));
  const all = Object.keys(DEVICE_NAMES);
  const canClean = job && !running && job.runId && job.kind === 'test';

  return (
    <div className="run">
      <div className="run-devices">
        <div className="run-head">
          <span className="label">Check it on</span>
          <button className="text-btn" onClick={() => setDevices(devices.length === all.length ? ['D1'] : all)}>
            {devices.length === all.length ? 'Desktop only' : 'Every size'}
          </button>
        </div>
        <div className="device-row">
          {all.map((d) => (
            <button key={d} className={devices.includes(d) ? 'device on' : 'device'} onClick={() => toggle(d)} aria-pressed={devices.includes(d)}>
              <span>{DEVICE_NAMES[d].name}</span>
              <span className="tiny">{DEVICE_NAMES[d].size}</span>
            </button>
          ))}
        </div>
        {offlineOption && (
          <label className="check">
            <input type="checkbox" checked={offline} onChange={(e) => setOffline(e.target.checked)} />
            Include offline sale tests (only with the owner's OK: the test browser goes offline and tries a sale)
          </label>
        )}
        {salesOption && (
          <label className="check">
            <input type="checkbox" checked={sales} onChange={(e) => setSales(e.target.checked)} />
            <span>
              Include real-sale tests: these make real SW orders, payments and refunds on the live shop, then cancel or return them at the end.
              Refunds and returns stay in the books as "SW" records. Only tick this with the owner's OK.
            </span>
          </label>
        )}
      </div>
      <div className="run-actions">
        <button
          className="primary"
          disabled={running || !status?.admin || devices.length === 0}
          onClick={() => act(() => api.run({ section: target, devices, offline, sales }))}
          title={!status?.admin ? 'Sign in as owner first' : ''}
        >
          {running ? 'A check is running…' : `Start checking ${label}`}
        </button>
        <button disabled={!running} onClick={() => act(() => api.stop())}>
          Stop
        </button>
        <button disabled={!canClean} onClick={() => act(() => api.cleanup(job.runId))} title="Archive the test data of the last run and put settings back">
          Clean up last run
        </button>
        {!status?.admin && <p className="tiny warn">Sign in as owner first (button at the top). A browser window opens; you log in there yourself.</p>}
      </div>
    </div>
  );
}
