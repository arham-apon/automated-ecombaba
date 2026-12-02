import { useCallback, useEffect, useState } from 'react';
import { api, listen } from './api.js';
import Header from './components/Header.jsx';
import Nav from './components/Nav.jsx';
import Home from './pages/Home.jsx';
import SectionPage from './pages/SectionPage.jsx';
import Help from './pages/Help.jsx';

const routeFromHash = () => {
  const h = window.location.hash.replace(/^#\/?/, '');
  if (h.startsWith('s/')) {
    const [, id, tab] = h.split('/');
    return { page: 'section', id, tab };
  }
  if (h === 'help') return { page: 'help' };
  return { page: 'home' };
};

export default function App() {
  const [route, setRoute] = useState(routeFromHash());
  const [status, setStatus] = useState(null);
  const [sections, setSections] = useState([]);
  const [job, setJob] = useState(null);
  const [lines, setLines] = useState([]);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [error, setError] = useState('');
  const [resultsVersion, setResultsVersion] = useState(0);

  const refresh = useCallback(async () => {
    try {
      const [s, list] = await Promise.all([api.status(), api.sections()]);
      setStatus(s);
      setSections(list);
      setError('');
    } catch (e) {
      setError('The test server is not running. Open a terminal in the backend folder and run: npm run ui');
    }
  }, []);

  useEffect(() => {
    const onHash = () => setRoute(routeFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    refresh();
    return listen({
      onHello: ({ job: j, lines: l }) => { setJob(j); setLines(l); if (j) setProgress({ done: j.done, total: j.total }); },
      onStart: (j) => { setJob(j); setLines([]); setProgress({ done: 0, total: 0 }); },
      onLine: ({ line, done, total }) => { setLines((prev) => [...prev.slice(-1500), line]); setProgress({ done, total }); },
      onEnd: (j) => { setJob(j); refresh(); setResultsVersion((v) => v + 1); },
    });
  }, [refresh]);

  const act = async (fn) => {
    try {
      setError('');
      await fn();
    } catch (e) {
      setError(e.message);
    }
  };

  const running = job?.status === 'running' || job?.status === 'stopping';
  const shared = { status, sections, job, lines, progress, running, act, refresh, resultsVersion };
  const current = sections.find((s) => s.id === route.id);

  return (
    <div className="shell">
      <Header {...shared} />
      <Nav sections={sections} route={route} job={job} />
      <main className="main">
        {error && <div className="notice">{error}</div>}
        {route.page === 'home' && <Home {...shared} />}
        {route.page === 'help' && <Help />}
        {route.page === 'section' && current && <SectionPage key={current.id} section={current} tab={route.tab} {...shared} />}
        {route.page === 'section' && !current && sections.length > 0 && <div className="pad">That section does not exist. Pick one on the left.</div>}
      </main>
    </div>
  );
}
