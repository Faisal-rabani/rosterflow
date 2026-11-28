import { MobileNavigation } from "../components/landing/mobile-navigation";
import { RosterPreview } from "../components/landing/roster-preview";

const steps = [
  ["Set the operating rules", "Support can run seven days while returns closes on weekends. Set the operating calendar and staffing minimum for each process."],
  ["Plan around availability", "Bring brand assignments, weekly days off, and planned leave into one monthly draft."],
  ["Review uncovered shifts", "Find the dates and processes below minimum coverage, then decide where to move people or assign a backup."],
];

export default function Home() {
  const contactEmail = process.env.ROSTERFLOW_CONTACT_EMAIL?.trim();

  const loginHref = process.env.NEXT_PUBLIC_WORKSPACE_URL ? process.env.NEXT_PUBLIC_WORKSPACE_URL + "/login" : "/login";
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="site-header">
        <nav className="wrap nav" aria-label="Main navigation">
          <a className="wordmark brand-chip" href="#top"><img className="brand-mark" src="/rosterflow-mark.svg" alt="" width="38" height="38" /> RosterFlow</a>
          <div className="nav-links">
            <a href="#workflow">Workflow</a>
            <a href="#coverage">Roster demo</a>
            <a className="nav-contact" href={loginHref}>Open workspace <span aria-hidden="true">↗</span></a>
          </div>
          <MobileNavigation loginHref={loginHref} />
        </nav>
      </header>
      <main id="main">
        <section className="masthead" id="top" aria-labelledby="hero-title">
          <div className="wrap hero">
            <div className="hero-copy">
              <p className="label">Workforce scheduling for D2C operations</p>
              <h1 id="hero-title">Build a roster around<br className="hero-break" /> <em>the work.</em></h1>
            </div>
            <div className="hero-bottom">
              <p className="intro">Plan monthly staffing across brands. See which shifts are short when someone is off or on leave.</p>
              <a className="roster-cta" href="#coverage"><span>Explore the roster</span><span className="roster-cta-icon" aria-hidden="true">→</span></a>
            </div>
          </div>
        </section>
        <section id="workflow" className="workflow">
          <div className="wrap">
            <div className="editorial-intro reveal">
              <p className="label">The scheduling workflow</p>
              <div>
                <h2>Every brand works differently. <em>Plan for it.</em></h2>
                <p>Support may run seven days while returns closes on weekends. Plan coverage around each process and who is available to work.</p>
              </div>
            </div>
            <div className="steps reveal">
              {steps.map(([title, description]) => (
                <article key={title}>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section id="coverage" className="coverage-section">
          <div className="wrap coverage-layout reveal">
            <div>
              <p className="label">Interactive roster</p>
              <h2>One Sunday shift. Nobody available.</h2>
              <p>Field &amp; Fern needs one support agent on Sunday. Select the flagged shift to see what caused the gap.</p>
            </div>
            <RosterPreview />
          </div>
        </section>
        <section className="project-section" aria-labelledby="layers-title">
          <div className="wrap layers-layout reveal">
            <div>
              <p className="label">Inside a roster</p>
              <h2 id="layers-title">Three layers behind every staffing decision.</h2>
              <p>See what the shift requires, who is available, and where the roster needs a backup.</p>
              <a className="roster-cta roster-cta-secondary" href="#coverage"><span>Try the sample roster</span><span className="roster-cta-icon" aria-hidden="true">→</span></a>
            </div>
            <dl className="layer-stack">
              <div><dt>Demand</dt><dd>Sunday support needs one person.</dd></div>
              <div><dt>Availability</dt><dd>The assigned agent is off.</dd></div>
              <div><dt>Coverage</dt><dd><strong>0 of 1 staffed</strong> · Needs review</dd></div>
            </dl>
          </div>
        </section>

      </main>
      <footer id="contact" className="site-footer" aria-labelledby="contact-title">
        <div className="wrap footer-content">
          <div className="footer-grid reveal">
            <div>
              {contactEmail && <p className="label">Contact</p>}
              <h2 id="contact-title">Plan coverage with confidence.</h2>
              {contactEmail && <a className="button" href={"mailto:" + encodeURIComponent(contactEmail)}>Contact RosterFlow <span aria-hidden="true">↗</span></a>}
            </div>
            <nav aria-label="Footer navigation">
              <p className="label">Explore</p>
              <a href="#workflow">Scheduling workflow</a>
              <a href="#coverage">Interactive roster</a>
              <a href="#top">Back to top <span aria-hidden="true">↑</span></a>
    
        </nav>
          </div>
          <p className="footer-credit">© RosterFlow</p>
          <a className="footer-wordmark" href="#top" aria-label="RosterFlow, back to top">RosterFlow</a>
        </div>
      </footer>
    </>
  );
}
