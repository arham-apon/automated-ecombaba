import { Block } from '../components/Results.jsx';
import { DEVICE_NAMES, SEVERITY } from '../words.js';

export default function Help() {
  return (
    <div className="page">
      <section className="intro">
        <div className="intro-main">
          <span className="label">Help</span>
          <h1>How the Test Desk works</h1>
          <p>Three steps: sign in once, press Start, read what we found.</p>
        </div>
      </section>

      <Block title="1. Sign in once">
        Press <strong>Sign in as owner</strong> at the top. A normal browser window opens on the eComBaba login page. Log in there as the
        business owner. When the dashboard appears, the window closes by itself and the sign-in is saved on this computer. You only do this
        again when it runs out. <strong>Sign in as staff</strong> is the same, with a staff account, and is only needed for the permission
        checks.
      </Block>

      <Block title="2. Pick a section and press Start">
        Each section on the left has its own page. Choose the screen sizes you want, then press <strong>Start checking</strong>. You can
        watch every check as it happens. To repeat a single check, use <strong>Run only this</strong> in the list at the bottom of the page.
      </Block>

      <Block title="3. Read the results" flush>
        <table className="grid">
          <tbody>
            <tr><td><strong>New problems found</strong></td><td>Bugs this run discovered, each with what should happen, what happened instead, the steps to see it yourself, pictures and proof from the server.</td></tr>
            <tr><td><strong>Old bugs we checked again</strong></td><td>Bugs that were reported before. We tell you if each one is fixed now or still broken.</td></tr>
            <tr><td><strong>Needs a person to look</strong></td><td>Checks that did not pass, where we can't tell yet if the app or the check is wrong. Try them by hand.</td></tr>
            <tr><td><strong>Not checked this time</strong></td><td>Checks that need a real phone, a finished sale, a second store or similar.</td></tr>
          </tbody>
        </table>
      </Block>

      <Block title="How bad is a problem?" flush>
        <table className="grid">
          <tbody>
            {Object.values(SEVERITY).map((s) => (
              <tr key={s.word}><td><strong>{s.word}</strong></td><td>{s.hint}</td></tr>
            ))}
          </tbody>
        </table>
      </Block>

      <Block title="Screen sizes" flush>
        <table className="grid">
          <tbody>
            {Object.entries(DEVICE_NAMES).map(([k, d]) => (
              <tr key={k}><td><strong>{d.name}</strong></td><td>{d.size} pixels</td></tr>
            ))}
          </tbody>
        </table>
      </Block>

      <Block title="Starting the tool">
        Open a terminal in the <strong>frontend</strong> folder and run <code>npm start</code>, then open <code>http://localhost:4545</code>.
        After the first time, <code>npm run ui</code> in the <strong>backend</strong> folder is enough.
      </Block>
    </div>
  );
}
