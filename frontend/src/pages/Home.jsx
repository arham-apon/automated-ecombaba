import RunControls from '../components/RunControls.jsx';
import LiveLog from '../components/LiveLog.jsx';
import { Block } from '../components/Results.jsx';
import { timeAgo } from '../words.js';

export default function Home({ sections, status, job, lines, progress, running, act }) {
  const done = sections.filter((s) => !s.summary.empty);
  const total = (k) => done.reduce((n, s) => n + (s.summary[k] ?? 0), 0);

  return (
    <div className="page">
      <section className="intro">
        <div className="intro-main">
          <span className="label">Overview</span>
          <h1>Check the eComBaba admin, one button at a time</h1>
          <p>
            Pick a section on the left, or check everything from here. The checks open the real site in a hidden browser, click through it
            like a person would, and tell you in plain words what is broken, how bad it is, and how to see it yourself.
          </p>
        </div>
        <div className="intro-side">
          <div>
            <span className="label">Before you start</span>
            <p>
              {status?.admin
                ? 'You are signed in as the owner. You are ready to go.'
                : 'Press "Sign in as owner" at the top. A browser window opens. Log in there yourself; we never see or keep your password.'}
            </p>
          </div>
          <div className="intro-counts">
            <span><strong>{total('bugs')}</strong> new problems</span>
            <span><strong>{total('serious')}</strong> serious</span>
            <span><strong>{total('stillBroken')}</strong> old bugs still broken</span>
          </div>
        </div>
      </section>

      <RunControls target="all" label="everything" status={status} running={running} job={job} act={act} salesOption />
      {job && <LiveLog lines={lines} progress={progress} job={job} running={running} />}

      <Block title="Every section" flush intro="Click a row to open that section's page with all the details.">
        <table className="grid clickable">
          <thead>
            <tr>
              <th>Section</th>
              <th>New problems</th>
              <th>Serious</th>
              <th>Old bugs still broken</th>
              <th>Old bugs fixed</th>
              <th>Checks that worked</th>
              <th>Need a person to look</th>
              <th>Last checked</th>
            </tr>
          </thead>
          <tbody>
            {sections.map((s) => {
              const m = s.summary;
              return (
                <tr key={s.id} onClick={() => (window.location.hash = `#/s/${s.id}`)}>
                  <td>
                    <strong>{s.title}</strong>
                    <div className="tiny">{s.about}</div>
                  </td>
                  {m.empty ? (
                    <td colSpan={7} className="tiny">Not checked yet</td>
                  ) : (
                    <>
                      <td className="num">{m.bugs}</td>
                      <td className="num">{m.serious}</td>
                      <td className="num">{m.stillBroken}</td>
                      <td className="num">{m.fixed}</td>
                      <td className="num">{m.passed}</td>
                      <td className="num">{m.toCheck}</td>
                      <td>{timeAgo(m.finishedAt)}</td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </Block>

      <Block title="Good to know">
        <ul className="plain">
          <li>Only one check runs at a time, because they all use the same live shop.</li>
          <li>Everything the checks create is named "SW …" and is archived, paused or put back at the end. Delivery charge always goes back to ৳80 / ৳80.</li>
          <li>Nothing is ever sent to customers: no SMS, no WhatsApp, no e-mail, no courier booking.</li>
          <li>If you press Stop, press "Clean up last run" afterwards so the test data is tidied away.</li>
          <li>Want the developer view? <a href="/report" target="_blank" rel="noreferrer">Open the full technical report</a>.</li>
        </ul>
      </Block>
    </div>
  );
}
