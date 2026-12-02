export default function Nav({ sections, route, job }) {
  const runningSection = job?.status === 'running' ? job.section : null;
  return (
    <nav className="nav">
      <a href="#/" className={route.page === 'home' ? 'nav-item active' : 'nav-item'}>
        <span className="nav-title">Overview</span>
        <span className="tiny">All sections at a glance</span>
      </a>
      {sections.map((s, i) => {
        const sum = s.summary;
        const line = sum.empty
          ? 'Not run yet'
          : sum.bugs || sum.stillBroken
            ? `${sum.bugs} new problem${sum.bugs === 1 ? '' : 's'}, ${sum.stillBroken} old still broken`
            : 'No problems found';
        const active = route.page === 'section' && route.id === s.id;
        return (
          <a key={s.id} href={`#/s/${s.id}`} className={active ? 'nav-item active' : 'nav-item'}>
            <span className="nav-title">
              <span className="nav-num">{String(i + 1).padStart(2, '0')}</span> {s.title}
            </span>
            <span className="tiny">{runningSection === s.id || runningSection === 'all' ? 'Running now…' : line}</span>
          </a>
        );
      })}
      <div className="nav-fill" />
    </nav>
  );
}
