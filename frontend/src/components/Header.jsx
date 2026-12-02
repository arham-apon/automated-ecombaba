import { api } from '../api.js';
import { timeAgo } from '../words.js';

export default function Header({ status, job, running, progress, act }) {
  const signedIn = status?.admin;
  const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;
  return (
    <header className="header">
      <a className="brand" href="#/">
        <strong>eComBaba</strong>&nbsp;Test Desk
      </a>
      <div className={`header-cell ${signedIn ? '' : 'attention'}`}>
        <span className="tiny">Owner sign-in</span>
        <span>{status ? (signedIn ? `✓ Ready · saved ${timeAgo(status.adminSavedAt)}` : '✕ Not signed in: press "Sign in as owner"') : '…'}</span>
      </div>
      <div className="header-cell">
        <span className="tiny">Staff sign-in (optional)</span>
        <span>{status ? (status.staff ? '✓ Saved' : '– Not set up') : '…'}</span>
      </div>
      <div className="header-cell grow">
        <span className="tiny">Right now</span>
        <span>
          {!job && 'Nothing is running. Pick a section on the left.'}
          {job && running && (
            <>
              <strong>{job.label}</strong>: {progress.total ? `${progress.done} of ${progress.total} checks (${pct}%)` : 'getting ready…'}
            </>
          )}
          {job && !running && `${job.label} ${job.status === 'stopped' ? 'was stopped' : 'finished'}.`}
        </span>
        {running && <span className="header-bar"><span style={{ width: `${pct}%` }} /></span>}
      </div>
      <button className="header-btn" disabled={running} onClick={() => act(() => api.signIn('admin'))} title="Opens a browser window. You log in there yourself.">
        Sign in as owner
      </button>
      <button className="header-btn" disabled={running} onClick={() => act(() => api.signIn('staff'))} title="Only needed for the permission checks.">
        Sign in as staff
      </button>
    </header>
  );
}
