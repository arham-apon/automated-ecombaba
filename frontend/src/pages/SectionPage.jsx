import { useEffect, useState } from 'react';
import { api } from '../api.js';
import RunControls from '../components/RunControls.jsx';
import LiveLog from '../components/LiveLog.jsx';
import { SummaryStrip, Problems, OldBugs, NeedsALook, Checks, Notes, Block } from '../components/Results.jsx';

export default function SectionPage({ section, status, job, lines, progress, running, act, resultsVersion }) {
  const [results, setResults] = useState(null);

  useEffect(() => {
    let live = true;
    api.results(section.id).then((r) => live && setResults(r)).catch(() => live && setResults({ empty: true }));
    return () => { live = false; };
  }, [section.id, resultsVersion]);

  const mine = job && (job.section === section.id || job.section === 'all' || job.kind !== 'test');
  const counts = section.checks.reduce((a, c) => ({ ...a, [c.kind]: (a[c.kind] ?? 0) + 1 }), {});

  return (
    <div className="page">
      <section className="intro">
        <div className="intro-main">
          <span className="label">Section {section.id.slice(0, 2)}</span>
          <h1>{section.title}</h1>
          <p>{section.about}</p>
        </div>
        <div className="intro-side">
          <div>
            <span className="label">What this changes on the live site</span>
            <p>{section.changes}</p>
          </div>
          <div className="intro-counts">
            <span><strong>{counts.auto ?? 0}</strong> automatic checks</span>
            <span><strong>{(counts.pending ?? 0) + (counts.manual ?? 0)}</strong> need a person</span>
          </div>
        </div>
      </section>

      <RunControls
        target={section.id}
        label={section.title.toLowerCase()}
        status={status}
        running={running}
        job={job}
        act={act}
        offlineOption={section.id === '06_offline_operations'}
        salesOption={!!section.sales}
      />

      {mine && <LiveLog lines={lines} progress={progress} job={job} running={running} />}

      {!results && <div className="pad">Loading the last results…</div>}
      {results?.empty && (
        <Block title="No results yet">
          This section has not been checked with this tool yet. Pick the screen sizes above and press <strong>Start checking</strong>. A
          desktop-only run takes about 5–20 minutes depending on the section.
        </Block>
      )}
      {results && !results.empty && (
        <>
          <SummaryStrip results={results} />
          <Problems key={results.finishedAt} bugs={results.bugs} />
          <OldBugs retests={results.retests} />
          <NeedsALook results={results.results} />
        </>
      )}
      <Checks section={section} results={results && !results.empty ? results : null} running={running} act={act} status={status} />
      {results && !results.empty && <Notes results={results} />}
      {results?.empty && results.cleanup && <Notes results={{ facts: [], skipped: [], serverErrors: [], cleanup: results.cleanup }} />}
    </div>
  );
}
