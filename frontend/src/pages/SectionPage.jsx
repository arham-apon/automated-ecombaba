import { useEffect, useState } from 'react';
import { api } from '../api.js';
import RunControls from '../components/RunControls.jsx';
import LiveLog from '../components/LiveLog.jsx';
import { Problems, OldBugs, NeedsALook, Checks, Notes, Skipped, Cleanup, Block, skippedRows } from '../components/Results.jsx';
import { sectionHealth, timeAgo } from '../words.js';

/**
 * One page per section:
 *   header  – name, one-word status, key numbers, Export PDF
 *   tabs    – Run · Problems · Old bugs · Needs a look · All checks · Skipped · Notes · Clean-up
 * Tabs replace the old single long scroll; the active tab is kept in the address (#/s/<id>/<tab>).
 */
export default function SectionPage({ section, tab: tabFromUrl, status, job, lines, progress, running, act, resultsVersion }) {
  const [results, setResults] = useState(null);

  useEffect(() => {
    let live = true;
    api.results(section.id).then((r) => live && setResults(r)).catch(() => live && setResults({ empty: true }));
    return () => { live = false; };
  }, [section.id, resultsVersion]);

  const has = results && !results.empty;
  const mine = job && (job.section === section.id || job.section === 'all' || job.kind !== 'test');
  const runningHere = running && mine && job.kind === 'test';
  const h = sectionHealth(section.summary, runningHere);

  const notPassed = has ? results.results.filter((r) => !['passed', 'skipped'].includes(r.status) && !r.explained) : [];
  const stillBroken = has ? results.retests.filter((r) => r.status === 'Still Failing').length : 0;
  const skipped = has ? skippedRows(results, section).length : 0;
  const tabs = [
    ['run', 'Run'],
    ['problems', `Problems${has ? ` (${results.bugs.length})` : ''}`],
    ['old', `Old bugs${has ? ` (${stillBroken} still broken)` : ''}`],
    ['look', `Needs a look${has ? ` (${notPassed.length})` : ''}`],
    ['checks', `All checks (${section.checks.length})`],
    ['skipped', `Skipped${has ? ` (${skipped})` : ''}`],
    ['notes', 'Notes'],
    ['cleanup', 'Clean-up'],
  ];
  const fallback = runningHere || !has ? 'run' : results.bugs.length ? 'problems' : 'checks';
  const tab = tabs.some(([k]) => k === tabFromUrl) ? tabFromUrl : fallback;
  const go = (k) => { window.location.hash = `#/s/${section.id}/${k}`; };

  return (
    <div className="page">
      <section className="sec-head">
        <div className="sec-title">
          <span className="label">Section {section.id.slice(0, 2)}</span>
          <h1>{section.title}</h1>
          <p>{section.about}</p>
          <p className="tiny"><strong>On the live site:</strong> {section.changes}</p>
        </div>
        <div className={`sec-status status-block-${h.level}`}>
          <span className="label">Status</span>
          <span className="sec-word">{h.word}</span>
          <span className="tiny">{h.line}</span>
          {has && <span className="tiny">Last checked {timeAgo(results.finishedAt)} · run {results.runId || '—'}</span>}
        </div>
        <div className="sec-nums">
          <div><span className="big">{has ? results.bugs.length : '–'}</span><span className="tiny">new problems</span></div>
          <div><span className="big">{has ? stillBroken : '–'}</span><span className="tiny">old bugs still broken</span></div>
          <div><span className="big">{has ? results.results.filter((r) => r.status === 'passed').length : '–'}</span><span className="tiny">checks worked</span></div>
          {has ? (
            <a className="export-btn" href={`/api/pdf/${section.id}`} download title="Failed checks first (expected vs got, how to recreate), then skipped checks (why, and if a person is needed)">
              Export PDF
            </a>
          ) : (
            <span className="export-btn disabled" title="Run the section once first">Export PDF</span>
          )}
        </div>
      </section>

      <div className="tabs" role="tablist" aria-label={`${section.title} views`}>
        {tabs.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'tab on' : 'tab'} onClick={() => go(k)}>
            {l}
          </button>
        ))}
      </div>

      {tab === 'run' && (
        <>
          <RunControls
            target={section.id}
            label={section.title}
            checks={section.checks}
            status={status}
            running={running}
            job={job}
            act={act}
            offlineOption={section.id === '06_offline_operations'}
            salesOption={!!section.sales}
          />
          {mine ? (
            <LiveLog lines={lines} progress={progress} job={job} running={running} />
          ) : (
            <Block title="What happens when you press Start">
              <ol className="steps-list">
                <li>A hidden browser opens the live eComBaba admin, signed in as the owner.</li>
                <li>It goes through every check of this section like a person would, and compares the screen with the server's own data.</li>
                <li>You can watch each check finish right here. Results appear in the other tabs as soon as the run ends.</li>
                <li>Anything the checks created is tidied up at the end.</li>
              </ol>
            </Block>
          )}
        </>
      )}

      {!has && tab !== 'run' && tab !== 'checks' && (
        <Block title="No results yet">
          This section has not been checked yet. Open the <button className="text-btn" onClick={() => go('run')}>Run</button> tab, pick the screen sizes and press
          Start.
        </Block>
      )}

      {has && tab === 'problems' && <Problems key={results.finishedAt} bugs={results.bugs} />}
      {has && tab === 'old' && (results.retests.length ? <OldBugs retests={results.retests} /> : <Block title="Old bugs">No old bugs are linked to this section.</Block>)}
      {has && tab === 'look' && (notPassed.length ? <NeedsALook results={results.results} /> : <Block title="Needs a person to look">Nothing here: every check that did not pass is already written up as a bug.</Block>)}
      {tab === 'checks' && <Checks section={section} results={has ? results : null} running={running} act={act} status={status} />}
      {has && tab === 'skipped' && <Skipped results={results} section={section} />}
      {has && tab === 'notes' && <Notes results={results} />}
      {tab === 'cleanup' && <Cleanup results={results ?? {}} />}
    </div>
  );
}
