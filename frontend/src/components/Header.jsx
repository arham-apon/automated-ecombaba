import { api } from '../api.js';
import { timeAgo } from '../words.js';

export default function Header({ status, job, running, progress, act }) {
  const signedIn = status?.admin;
  return (
    <header className="header">
      <a className="brand" href="#/">
        <strong>eComBaba</strong> Test Desk
      </a>
      <div className="header-cell">
        <span className="tiny">Owner sign-in</span>
        <span>{status ? (signedIn ? `Saved ${timeAgo(status.adminSavedAt)}` : 'Not signed in yet') : '…'}</span>
      </div>
      <div className="header-cell">
        <span className="tiny">Staff sign-in</span>
        <span>{status ? (status.staff ? 'Saved' : 'Not set up') : '…'}</span>
      </div>
      <div className="header-cell grow">
        <span className="tiny">Right now</span>
        <span>
          {!job && 'Nothing is running.'}
          {job && running && `${job.label}: ${progress.total ? `${progress.done} of ${progress.total} checks done` : 'starting…'}`}
          {job && !running && `Last: ${job.label} ${job.status === 'stopped' ? 'was stopped' : 'finished'}.`}
        </span>
      </div>
      <button className="header-btn" disabled={running} onClick={() => act(() => api.signIn('admin'))}>
        Sign in as owner
      </button>
      <button className="header-btn" disabled={running} onClick={() => act(() => api.signIn('staff'))}>
        Sign in as staff
      </button>
      <a className="header-btn link" href="#/help">How it works</a>
    </header>
  );
}
