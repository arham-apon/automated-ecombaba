import RunControls from '../components/RunControls.jsx';
import LiveLog from '../components/LiveLog.jsx';
import { Block } from '../components/Results.jsx';
import { GROUPS, sectionHealth, timeAgo } from '../words.js';

export default function Home({ sections, status, job, lines, progress, running, act }) {
  const done = sections.filter((s) => !s.summary.empty);
  const total = (k) => done.reduce((n, s) => n + (s.summary[k] ?? 0), 0);
  const allChecks = sections.flatMap((s) => s.checks);
  const signedIn = !!status?.admin;
  const byId = new Map(sections.map((s) => [s.id, s]));
  const runningSection = running && job?.kind === 'test' ? job.section : null;

  return (
    <div className="page">
      <section className="hero">
        <div className="hero-main">
          <span className="label">Overview</span>
          <h1>Check the eComBaba admin, one button at a time</h1>
          <p>
            A hidden browser clicks through the real site like a person would and tells you, in plain words, what is broken, how bad it is
            and how to see it yourself.
          </p>
        </div>
        <div className="hero-totals">
          <div><span className="big">{total('bugs')}</span><span className="tiny">new problems</span></div>
          <div><span className="big">{total('serious')}</span><span className="tiny">serious</span></div>
          <div><span className="big">{total('stillBroken')}</span><span className="tiny">old bugs still broken</span></div>
          <div><span className="big">{done.length}/{sections.length}</span><span className="tiny">sections checked</span></div>
        </div>
      </section>

      <section className="howto" aria-label="How to start">
        <div className={signedIn ? 'howto-step done' : 'howto-step'}>
          <span className="step-num">{signedIn ? '✓' : '1'}</span>
          <div>
            <strong>Sign in once</strong>
            <span className="tiny">{signedIn ? 'Done. Your owner sign-in is saved.' : 'Press "Sign in as owner" at the top and log in in the window that opens.'}</span>
          </div>
        </div>
        <div className="howto-step">
          <span className="step-num">2</span>
          <div>
            <strong>Pick a section and press Start</strong>
            <span className="tiny">Open a section on the left, or check everything below.</span>
          </div>
        </div>
        <div className="howto-step">
          <span className="step-num">3</span>
          <div>
            <strong>Read the results or export a PDF</strong>
            <span className="tiny">Each problem says what should happen, what happened, and how to see it.</span>
          </div>
        </div>
      </section>

      {GROUPS.map((g) => (
        <Block key={g.name} title={g.name} flush>
          <table className="grid clickable sections">
            <thead>
              <tr><th>Section</th><th>Status</th><th>New problems</th><th>Old bugs still broken</th><th>Last checked</th><th /></tr>
            </thead>
            <tbody>
              {g.ids.map((id) => byId.get(id)).filter(Boolean).map((s) => {
                const m = s.summary;
                const h = sectionHealth(m, runningSection === s.id || runningSection === 'all');
                return (
                  <tr key={s.id} onClick={() => (window.location.hash = `#/s/${s.id}`)}>
                    <td><strong>{s.title}</strong><div className="tiny">{s.about}</div></td>
                    <td><span className={`status status-${h.level}`}>{h.word}</span><div className="tiny">{h.line}</div></td>
                    <td className="num">{m.empty ? '–' : m.bugs}</td>
                    <td className="num">{m.empty ? '–' : m.stillBroken}</td>
                    <td className="nowrap">{m.empty ? 'Never' : timeAgo(m.finishedAt)}</td>
                    <td className="open-cell"><a href={`#/s/${s.id}`} onClick={(e) => e.stopPropagation()}>Open →</a></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Block>
      ))}

      <div className="band-head">
        <h2>Check everything at once</h2>
        <span className="tiny">Runs every section one after the other. Use it for a full health check; a single section is quicker.</span>
      </div>
      <RunControls target="all" label="everything" checks={allChecks} status={status} running={running} job={job} act={act} salesOption />
      {job && <LiveLog lines={lines} progress={progress} job={job} running={running} />}

      <Block title="Good to know">
        <ul className="plain">
          <li>Only one check runs at a time, because they all use the same live shop.</li>
          <li>Everything the checks create is named "SW …" and is archived, cancelled, returned or switched off at the end. Delivery charge always goes back to ৳80 / ৳80.</li>
          <li>Nothing is ever sent to customers: no SMS, no WhatsApp, no e-mail, no courier booking.</li>
          <li>If you press Stop, press "Clean up last run" afterwards so the test data is tidied away.</li>
          <li>Developer view: <a href="/report" target="_blank" rel="noreferrer">open the full technical report</a>.</li>
        </ul>
      </Block>
    </div>
  );
}
