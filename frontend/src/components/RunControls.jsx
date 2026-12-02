import { useState } from 'react';
import { api } from '../api.js';
import { DEVICE_NAMES, DEVICE_PRESETS, estimate } from '../words.js';

/**
 * Three numbered steps in one band:
 *   1. Where (screen sizes, with quick presets)
 *   2. Options (real-sale / offline tests, only where they apply)
 *   3. Go (Start, Stop, Clean up) with a time estimate
 */
export default function RunControls({ target, label, checks = [], status, running, job, act, offlineOption = false, salesOption = false }) {
  const [devices, setDevices] = useState(['D1']);
  const [offline, setOffline] = useState(false);
  const [sales, setSales] = useState(false);
  const toggle = (d) => setDevices((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));
  const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
  const canClean = job && !running && job.runId && job.kind === 'test';
  const hasOptions = offlineOption || salesOption;

  return (
    <section className="steps" aria-label="Run the checks">
      <div className="step">
        <div className="step-head"><span className="step-num">1</span> Choose the screen sizes</div>
        <div className="presets">
          {DEVICE_PRESETS.map((p) => (
            <button key={p.label} className={same(devices, p.devices) ? 'preset on' : 'preset'} onClick={() => setDevices(p.devices)} title={p.hint}>
              {p.label}
            </button>
          ))}
        </div>
        <div className="device-row">
          {Object.keys(DEVICE_NAMES).map((d) => (
            <button key={d} className={devices.includes(d) ? 'device on' : 'device'} onClick={() => toggle(d)} aria-pressed={devices.includes(d)}>
              <span>{DEVICE_NAMES[d].name}</span>
              <span className="tiny">{DEVICE_NAMES[d].size}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="step">
        <div className="step-head"><span className="step-num">2</span> Options</div>
        {!hasOptions && <p className="step-text">Nothing to choose here. This section only reads the site, so it is always safe to run.</p>}
        {salesOption && (
          <label className={sales ? 'check on' : 'check'}>
            <input type="checkbox" checked={sales} onChange={(e) => setSales(e.target.checked)} />
            <span>
              <strong>Include real-sale tests</strong>
              <span className="tiny">
                Makes real "SW" orders, payments and refunds on the live shop, then cancels or returns them. Refunds stay in the books. Only with the owner's OK.
              </span>
            </span>
          </label>
        )}
        {offlineOption && (
          <label className={offline ? 'check on' : 'check'}>
            <input type="checkbox" checked={offline} onChange={(e) => setOffline(e.target.checked)} />
            <span>
              <strong>Include offline sale tests</strong>
              <span className="tiny">The test browser goes offline and tries a sale. Only with the owner's OK.</span>
            </span>
          </label>
        )}
      </div>

      <div className="step go">
        <div className="step-head"><span className="step-num">3</span> Start</div>
        <button
          className="primary"
          disabled={running || !status?.admin || devices.length === 0}
          onClick={() => act(() => api.run({ section: target, devices, offline, sales }))}
        >
          {running ? 'A check is running…' : `Start checking ${label}`}
        </button>
        <p className="tiny step-text">
          {!status?.admin
            ? 'Sign in as owner first (button at the top).'
            : devices.length === 0
              ? 'Pick at least one screen size.'
              : `${devices.length} screen size${devices.length > 1 ? 's' : ''} · ${checks.length ? estimate(checks, devices) : 'a few minutes'}`}
        </p>
        <div className="go-row">
          <button disabled={!running} onClick={() => act(() => api.stop())}>Stop</button>
          <button disabled={!canClean} onClick={() => act(() => api.cleanup(job.runId))} title="Archive the test data of the last run and put settings back">
            Clean up last run
          </button>
        </div>
      </div>
    </section>
  );
}
