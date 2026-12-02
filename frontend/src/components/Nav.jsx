import { GROUPS, sectionHealth } from '../words.js';

/** Left column: Overview, then the sections in three groups, each with a one-word status. */
export default function Nav({ sections, route, job }) {
  const runningSection = job?.status === 'running' && job.kind === 'test' ? job.section : null;
  const byId = new Map(sections.map((s) => [s.id, s]));
  const grouped = GROUPS.map((g) => ({ ...g, items: g.ids.map((id) => byId.get(id)).filter(Boolean) }));
  const other = sections.filter((s) => !GROUPS.some((g) => g.ids.includes(s.id)));
  if (other.length) grouped.push({ name: 'Other', items: other });

  return (
    <nav className="nav" aria-label="Sections">
      <a href="#/" className={route.page === 'home' ? 'nav-item active' : 'nav-item'}>
        <span className="nav-title">Overview</span>
        <span className="tiny">Everything at a glance</span>
      </a>
      {grouped.map((g) => (
        <div key={g.name} className="nav-group">
          <div className="nav-group-name">{g.name}</div>
          {g.items.map((s) => {
            const h = sectionHealth(s.summary, runningSection === s.id || runningSection === 'all');
            const active = route.page === 'section' && route.id === s.id;
            return (
              <a key={s.id} href={`#/s/${s.id}`} className={active ? 'nav-item active' : 'nav-item'}>
                <span className="nav-row">
                  <span className="nav-title">{s.title}</span>
                  <span className={`status status-${h.level}`}>{h.word}</span>
                </span>
                <span className="tiny">{h.line}</span>
              </a>
            );
          })}
        </div>
      ))}
      <a href="#/help" className={route.page === 'help' ? 'nav-item active' : 'nav-item'}>
        <span className="nav-title">How it works</span>
        <span className="tiny">Help and the meaning of every word</span>
      </a>
      <div className="nav-fill" />
    </nav>
  );
}
