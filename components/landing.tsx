"use client";

import { useEffect, useRef, useState } from "react";

const STEPS = [
  { n: "01", title: "Connect", text: "Reach the databases, applications, spreadsheets, and other systems the organisation already uses." },
  { n: "02", title: "Ingest", text: "Bring the information in, and keep every original record so it can be traced." },
  { n: "03", title: "Harmonize", text: "Clean, standardize, and validate the information. Mark what is duplicated, missing, or in conflict." },
  { n: "04", title: "Model", text: "Build a structured picture of the entities, and of the relationships between them." },
  { n: "05", title: "Analyze", text: "Find inconsistencies, explain them, and surface what deserves a decision." },
  { n: "06", title: "Act", text: "A person reviews the finding and records an authorized next step. The platform does not decide alone." },
];

const CAPABILITIES = [
  { title: "Data integration", state: "In the demonstration", text: "Connect the systems an organisation already runs, without replacing them." },
  { title: "Data processing and transformation", state: "In the demonstration", text: "Standardize, clean, validate, and transform the information in a visible run." },
  { title: "Entity resolution", state: "In the demonstration", text: "Find records that may be the same real-world entity, even when the names or identifiers differ. A person approves the uncertain ones." },
  { title: "Data quality and reconciliation", state: "In the demonstration", text: "Surface duplicates, missing fields, invalid values, and figures that disagree across systems." },
  { title: "Unified data model", state: "In the demonstration", text: "One structured view of the organisation, with the original source records still attached." },
  { title: "AI-powered intelligence", state: "Simulated first", text: "Help with explanations, patterns, and recommendations. A live model is planned. A person still approves a serious step." },
  { title: "Operational applications", state: "In the demonstration", text: "Screens to investigate a finding, review the information, and record an action." },
  { title: "Governance and access control", state: "Partly shown", text: "The demonstration keeps an activity log and a human review. Full access control for a live organisation is planned." },
];

const ROOMS = [
  { id: "sources", title: "Sources", text: "The systems already in use, each with its status, when it was last read, and how many records it holds." },
  { id: "processing", title: "Processing", text: "One run that cleans and checks the records, then reports what was standardized and what still conflicts." },
  { id: "review", title: "Entity resolution", text: "Records that may be the same real-world entity. The signals are shown. Nothing is merged until a person agrees." },
  { id: "record", title: "Unified record", text: "One entity, the records behind it from every source, and the warnings that remain." },
  { id: "links", title: "Relationships", text: "Entities and the links between them. Select one and see what it is connected to." },
  { id: "assistant", title: "Intelligence", text: "Explanations and answers drawn from the records. Labelled simulated until a live model is connected." },
  { id: "actions", title: "Actions", text: "Review a finding and record the next step. The log keeps who acted, when, and the status before and after." },
];

export function Landing() {
  const [open, setOpen] = useState(false);
  const [light, setLight] = useState(false);
  const [room, setRoom] = useState(ROOMS[0]);
  const hold = useRef(0);
  const rowRef = useRef<HTMLDivElement>(null);

  function choose(item: (typeof ROOMS)[number]) {
    hold.current = Date.now() + 9000;
    setRoom(item);
  }

  useEffect(() => {
    const onScroll = () => {
      const bar = document.querySelector(".site-bar");
      const y = bar ? bar.getBoundingClientRect().bottom + 48 : 120;
      const hit = document.elementFromPoint(Math.min(window.innerWidth / 2, 280), y);
      setLight(Boolean(hit?.closest("[data-light]")));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      if (Date.now() < hold.current) return;
      setRoom((current) => ROOMS[(ROOMS.findIndex((item) => item.id === current.id) + 1) % ROOMS.length]);
    }, 2600);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const row = rowRef.current;
    if (!row || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const step = (now - last) * 0.045;
      last = now;
      if (!row.matches(":hover") && document.activeElement?.closest(".peek-row") !== row) {
        row.scrollLeft += step;
        const half = row.scrollWidth / 2;
        if (row.scrollLeft >= half) row.scrollLeft -= half;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className={light ? "site on-light" : "site"}>
      <header className="site-bar">
        <button className="menu-toggle" type="button" aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((value) => !value)}>
          <span /><span /><span />
        </button>
        <a className="wordmark" href="#top">
          <span className="logo-mark" aria-hidden="true"><i /><i /><i /><i /></span>
          Cognosco
        </a>
        <nav className={open ? "site-pill open" : "site-pill"}>
          <a href="#problem" onClick={() => setOpen(false)}>Problem</a>
          <a href="#approach" onClick={() => setOpen(false)}>Approach</a>
          <a href="#platform" onClick={() => setOpen(false)}>Platform</a>
          <a href="#preview" onClick={() => setOpen(false)}>Preview</a>
        </nav>
        <div className="site-bar-end">
          <a className="btn demo" href="#preview">Experience the Demo</a>
        </div>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="kicker-light">Cognosco · Operational intelligence</p>
          <h1>Turn fragmented organizational data into actionable intelligence.</h1>
          <p className="hero-lede">
            Software for decisions across every site an organisation runs. From the records they already keep, to a next step a person can approve.
          </p>
          <div className="hero-rule" />
          <p className="hero-proof">From the records you keep.</p>
          <p className="hero-proof dim">To the decision you make.</p>
          <div className="hero-actions">
            <a className="btn demo" href="#platform">Explore the Platform →</a>
            <a className="text-link" href="#approach">How it works →</a>
          </div>
        </div>
        <aside className="env" aria-label="A view of the platform">
          <div className="env-app">
            <div className="env-side">
              <span>Sources</span>
              <span className="on">Quality</span>
              <span>Matches</span>
              <span>Picture</span>
              <span>Actions</span>
            </div>
            <div className="env-main">
              <div className="env-top">
                <span>Four sources · one run</span>
                <span className="live"><i /> Live environment</span>
              </div>
              <div className="env-toast">
                <b>Finding</b>
                <p>A decision is waiting. The records do not yet agree.</p>
              </div>
              <div className="env-card">
                <p className="env-ok">Waiting for a person</p>
                <div className="env-grid">
                  <div><span>Sources</span><strong>4 read</strong></div>
                  <div><span>Conflicts</span><strong>3 open</strong></div>
                  <div><span>Matches</span><strong>2 to review</strong></div>
                  <div><span>Merged</span><strong>None yet</strong></div>
                </div>
                <p className="env-do">Review the match before anything is joined.</p>
              </div>
              <div className="env-controls">
                <span>1.5×</span>
                <span>Pause</span>
              </div>
            </div>
          </div>
          <div className="env-steps">
            <span className="done">Connect</span>
            <span className="done">Ingest</span>
            <span className="done">Harmonize</span>
            <span className="now">Review</span>
            <span className="wait">Act</span>
          </div>
        </aside>
      </section>

      <section className="sheet" id="problem" data-light>
        <div className="sheet-inner">
          <div className="trio open">
            <article>
              <h2>Silos.</h2>
              <p>Separate systems. No single picture of the operation.</p>
            </article>
            <article>
              <h2>Duplicates.</h2>
              <p>The same entity, written differently. Figures that do not agree.</p>
            </article>
            <article>
              <h2>Delay.</h2>
              <p>Work done by hand. Decisions made without the full view.</p>
            </article>
          </div>

          <div className="stage-frame" aria-hidden="true">
            <div className="stage-art">
              <i className="arc" />
              <i className="block b1" />
              <i className="block b2" />
              <i className="block b3" />
              <i className="block b4" />
              <i className="block b5" />
              <i className="spark" />
            </div>
            <div className="stage-copy">
              <p><span /> Our software</p>
              <ol className="offer-list">
                <li><span>01</span><div><strong>Connect</strong><p>Read every system already in place.</p></div></li>
                <li><span>02</span><div><strong>Resolve</strong><p>Recognise the same entity across records.</p></div></li>
                <li><span>03</span><div><strong>Decide</strong><p>Put the next step in front of a person.</p></div></li>
                <li><span>04</span><div><strong>Record</strong><p>Keep who acted, and what changed.</p></div></li>
              </ol>
            </div>
          </div>

          <h2 className="plain">One system for the decisions that run the organisation.</h2>
          <p className="gray-lede">Connect what exists. Understand the operation. Act with the records behind you.</p>

          <div className="product-frame" id="preview">
            <div className="product-side">
              {ROOMS.map((item) => (
                <button key={item.id} type="button" className={room.id === item.id ? "on" : ""} onClick={() => choose(item)}>
                  {item.title}
                </button>
              ))}
            </div>
            <div className="product-main">
              <div className="status-row">
                <span>Read</span>
                <span>Checked</span>
                <span className="hot">Open</span>
                <span>Reviewed</span>
                <span>Kept</span>
              </div>
              <div className="hair-list">
                {STEPS.map((step) => (
                  <p key={step.n}><span>{step.title}</span><span>{step.n}</span></p>
                ))}
              </div>
              <p className="green-note" key={room.id}>{room.text}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="band-black" id="approach">
        <div className="band-inner">
          <p className="mono-label">The approach</p>
          <h2>Connect. Ingest. Harmonize. Model. Analyze. Act.</h2>
          <ol className="step-list">
            {STEPS.map((step) => (
              <li key={step.n}>
                <span>{step.n}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="sheet" id="platform" data-light>
        <div className="sheet-inner">
          <h2 className="library">What the platform does.</h2>
          <p className="gray-lede">The demonstration shows the path on sample records. Live connections, a live model, and full access control are marked as planned.</p>
          <div className="peek-row" ref={rowRef}>
            {[...CAPABILITIES, ...CAPABILITIES].map((item, index) => (
              <article key={`${item.title}-${index}`}>
                <div className={`swatch s${index % CAPABILITIES.length}`} />
                <div>
                  <span>{item.state}</span>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              </article>
            ))}
          </div>
          <div className="trio open control">
            <article>
              <h2>Trace.</h2>
              <p>Original source records are kept. Every combined view can be traced back to them.</p>
            </article>
            <article>
              <h2>Review.</h2>
              <p>An uncertain match stays a suggestion until a person approves it.</p>
            </article>
            <article>
              <h2>Record.</h2>
              <p>Actions are controlled and auditable. Who acted, when, and what changed.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="site-close">
        <h2>Explore what unified organizational intelligence could make possible.</h2>
        <p className="close-note">For organisations that run many sites, on the systems they already have.</p>
        <a className="btn demo" href="#preview">Experience the Demo</a>
      </section>

      <footer className="site-foot">
        <strong>Cognosco</strong>
        <span>Connect your data. Understand your operations. Make better decisions.</span>
      </footer>
    </div>
  );
}
