import Link from "next/link";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { HeroFlow } from "@/components/home/hero-flow";
import { ProblemDemo, type ProblemTile } from "@/components/home/problem-demo";
import { VideoPlayer } from "@/components/home/video-player";
import { Tape } from "@/components/home/tape";
import { EquinoxDisc } from "@/components/brand/equinox-disc";
import { SITE } from "@/lib/site-config";
import { analyze } from "@/lib/demo/analyze";
import { DATASET, DEMO_HOSPITAL } from "@/lib/demo/dataset";
import { normKey } from "@/lib/demo/normalize";
import { encounterView } from "@/lib/demo/records";
import { minutes, naira, sourceDate, sourceTime } from "@/lib/demo/format";

const IMPACT = [
  { title: "Catch every service that never got billed.", text: "Completed tests and medicines checked against the bill, exceptions respected.", live: true },
  { title: "See where patients and results wait.", text: "Waits and turnaround measured against the targets you set.", live: true },
  { title: "Fix bad records before they spread.", text: "Missing fields, broken links and duplicates, never merged blindly.", live: true },
  { title: "Stop bottlenecks from repeating.", text: "Follow the same signals across weeks and departments.", live: false },
  { title: "Know the next step, and who owns it.", text: "Every finding arrives with its evidence, a reason and an owner.", live: true },
];

const STEPS = [
  { name: "Connect", text: "Plug into the systems you already run." },
  { name: "Clean", text: "Standardize IDs, dates and formats." },
  { name: "Link", text: "Match one visit across every system." },
  { name: "Detect", text: "Apply your rules. Surface what’s off." },
  { name: "Explain", text: "Show the source rows and the math." },
  { name: "Act", text: "Assign, verify, close. All on record." },
];

const PRINCIPLES = [
  { icon: "M12 3l7 4v5c0 4.5-3 8-7 9-4-1-7-4.5-7-9V7l7-4z", title: "Originals untouched", text: "We read your data. We never rewrite it." },
  { icon: "M7 11V8a5 5 0 0110 0v3M5 11h14v10H5z", title: "You control access", text: "Only the people and purposes you approve." },
  { icon: "M12 12a4 4 0 100-8 4 4 0 000 8zm-7 9a7 7 0 0114 0", title: "People make the call", text: "Equinox suggests. Your team decides." },
  { icon: "M4 19h16M7 16V9m5 7V5m5 11v-4", title: "Every number shows its math", text: "Sources, denominators and exclusions, always in view." },
  { icon: "M4 7h16v10H4zM8 21h8M12 17v4", title: "Runs where you need it", text: "Private or cloud. Your choice, by design." },
];

export default function HomePage() {
  const analysis = analyze(DATASET);
  const t = analysis.finance.total;
  const lab = analysis.operations.lab_turnaround;
  const wait = analysis.operations.outpatient_wait;
  const view = encounterView(DATASET, analysis, "ENC-0011");
  const m = DATASET.metadata;

  const enc = view?.encounter;
  const labOrder = view?.labs[0]?.order;
  const dispense = view?.dispenses[0]?.dispense;
  const waitFinding = view?.findings.find((f) => f.kind === "outpatient_wait_delay");
  const tatFinding = view?.findings.find((f) => f.kind === "lab_turnaround_delay");
  const missing = view?.findings.filter((f) => f.kind === "missing_invoice") ?? [];
  const missingTotal = missing.reduce((s, f) => s + (f.expected_ngn ?? 0), 0);
  const video = SITE.video;

  const tiles: ProblemTile[] = [
    { system: "Registry", raw: enc?.encounter_id ?? "", normalized: normKey(enc?.encounter_id), note: `Arrived ${sourceTime(enc?.arrival_at, false)}`, linkedNote: `Waited ${minutes(waitFinding?.duration_minutes ?? 0)}` },
    { system: "Laboratory", raw: labOrder?.encounter_ref ?? "", normalized: normKey(labOrder?.encounter_ref), note: `Result ${sourceTime(labOrder?.result_released_at, false)}`, linkedNote: `Took ${minutes(tatFinding?.duration_minutes ?? 0)}` },
    { system: "Pharmacy", raw: `“${dispense?.encounter_ref ?? ""}”`, normalized: normKey(dispense?.encounter_ref), note: "Different format", linkedNote: "Matched" },
    { system: "Billing", raw: "No match", normalized: "", note: "No charge found", linkedNote: "Services never billed", gap: true },
  ];

  return (
    <>
      <SiteHeader overlay />
      <main id="main">
        <section className="hero">
          <EquinoxDisc className="hero-disc" />
          <div className="container hero-grid">
            <div className="hero-copy">
              <p className="pill-badge">
                <span className="pill-badge-dot" aria-hidden="true" /> Healthcare data intelligence
              </p>
              <h1>
                Turn fragmented healthcare data into <span className="stamp">actionable</span> intelligence.
              </h1>
              <p className="lede">
                Equinox connects the systems your hospital already uses and shows you where money, time and data slip through the cracks, with proof.
              </p>
              <div className="cta-row">
                <Link href="/demo" className="btn btn-light">
                  Explore the Demo <span aria-hidden="true">→</span>
                </Link>
                <Link href="/waitlist" className="btn btn-glass">
                  Join the Waitlist
                </Link>
              </div>
              <ul className="hero-points">
                <li>No software to replace</li>
                <li>Evidence behind every finding</li>
                <li>Your team stays in control</li>
              </ul>
            </div>
            <div>
              <HeroFlow />
            </div>
          </div>
        </section>

        <section className="section" id="problem" aria-labelledby="problem-title">
          <div className="container">
            <div className="section-head">
              <p className="eyebrow">The problem</p>
              <h2 id="problem-title">
                Your systems work. They just don’t <span className="stamp">talk.</span>
              </h2>
              <p>Every department is digital, yet no one sees the whole patient visit. The costly gaps hide in between.</p>
            </div>
            <div>
              <ProblemDemo tiles={tiles} gapLabel={`${naira(missingTotal)} unbilled`} />
            </div>
            <p className="footnote center">One sample patient visit, as each system records it.</p>
          </div>
        </section>

        <Tape />

        <section className="section section-tint" id="platform" aria-labelledby="platform-title">
          <div className="container">
            <div className="section-head">
              <p className="eyebrow">What you get</p>
              <h2 id="platform-title">Answers your teams can <span className="stamp">act on.</span></h2>
              <p>One clear view across finance, operations and records.</p>
            </div>
            <div className="impact-grid">
              {IMPACT.map((c, i) => (
                <article key={c.title} className="impact">
                  <span className="impact-bar" aria-hidden="true" />
                  <h3>{c.title}</h3>
                  <p>{c.text}</p>
                  <span className={`chip-status${c.live ? " is-live" : ""}`}>{c.live ? "In the live demo" : "On the roadmap"}</span>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="how-it-works" aria-labelledby="how-title">
          <div className="container">
            <div className="section-head">
              <p className="eyebrow">How it works</p>
              <h2 id="how-title">From scattered records to <span className="stamp">clear</span> decisions.</h2>
            </div>
            <ol className="steps">
              {STEPS.map((s, i) => (
                <li key={s.name} className="step" style={{ ["--i" as string]: i }}>
                  <span className="step-num">{i + 1}</span>
                  <h3>{s.name}</h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="section section-dark" id="demo" aria-labelledby="demo-title">
          <div className="container">
            <div className="section-head">
              <p className="eyebrow">See it work</p>
              <h2 id="demo-title">
                One demo hospital. One week. Every <span className="stamp">gap.</span>
              </h2>
              <p>Every number below is calculated live, step by step.</p>
            </div>

            <div className="preview">
              <div className="preview-bar">
                <span>
                  <strong>{DEMO_HOSPITAL}</strong>
                  <span className="preview-period"> · {sourceDate(m.period_start)} to {sourceDate(m.period_end)}</span>
                </span>
                <span className="live-label">Live calculation</span>
              </div>
              <div className="preview-metrics">
                <div className="metric">
                  <span className="metric-label">Unbilled or under-billed</span>
                  <span className="metric-value">{naira(t.positive_unreconciled_amount_ngn)}</span>
                  <span className="metric-note">Flagged for review</span>
                </div>
                <div className="metric">
                  <span className="metric-label">Slow lab results</span>
                  <span className="metric-value">
                    {lab.delayed_count}
                    <span className="metric-of"> / {lab.valid_durations}</span>
                  </span>
                  <span className="metric-note">Over {minutes(lab.target_minutes)}</span>
                </div>
                <div className="metric">
                  <span className="metric-label">Long waits</span>
                  <span className="metric-value">
                    {wait.delayed_count}
                    <span className="metric-of"> / {wait.valid_durations}</span>
                  </span>
                  <span className="metric-note">Over {minutes(wait.target_minutes)}</span>
                </div>
                <div className="metric">
                  <span className="metric-label">Record issues</span>
                  <span className="metric-value">{analysis.data_quality.finding_count}</span>
                  <span className="metric-note">None merged blindly</span>
                </div>
              </div>

              <div className="preview-trace">
                <h3>
                  Follow one visit: <span className="mono">{enc?.encounter_id}</span>
                </h3>
                <div className="table-scroll">
                  <table className="trace-table">
                    <thead>
                      <tr>
                        <th scope="col">System</th>
                        <th scope="col">What it recorded</th>
                        <th scope="col">What Equinox found</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <th scope="row">Registry</th>
                        <td className="mono">
                          arrived {sourceTime(enc?.arrival_at, false)} · seen {sourceTime(enc?.service_started_at, false)}
                        </td>
                        <td>{waitFinding ? `${minutes(waitFinding.duration_minutes ?? 0)} wait` : "On time"}</td>
                      </tr>
                      <tr>
                        <th scope="row">Laboratory</th>
                        <td className="mono">
                          {labOrder?.lab_order_id} · {sourceTime(labOrder?.collected_at, false)} → {sourceTime(labOrder?.result_released_at, false)}
                        </td>
                        <td>{tatFinding ? `${minutes(tatFinding.duration_minutes ?? 0)} turnaround` : "On time"}</td>
                      </tr>
                      <tr>
                        <th scope="row">Pharmacy</th>
                        <td className="mono">
                          “{dispense?.encounter_ref}” → {enc?.encounter_id}
                        </td>
                        <td>Matched despite the format</td>
                      </tr>
                      <tr>
                        <th scope="row">Billing</th>
                        <td className="mono">no line for {missing.map((f) => f.service_id).join(" or ")}</td>
                        <td>
                          <strong>{naira(missingTotal)} never billed</strong>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {video.url ? (
              <div className="video-block" id="video">
                <h3>Watch the walkthrough</h3>
                <VideoPlayer url={video.url} poster={video.poster} captionsUrl={video.captionsUrl} title={video.title} />
                {video.transcriptUrl ? (
                  <p className="footnote">
                    <a href={video.transcriptUrl}>Read the transcript</a>
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="cta-row cta-row-center">
              <Link href="/demo" className="btn btn-light">
                Try the live demo <span aria-hidden="true">→</span>
              </Link>
            </div>
            <p className="disclosure">{SITE.stageDisclosure}</p>
          </div>
        </section>

        <section className="section" id="principles" aria-labelledby="principles-title">
          <div className="container">
            <div className="section-head">
              <p className="eyebrow">Trust</p>
              <h2 id="principles-title">Built to be <span className="stamp">trusted.</span></h2>
              <p>The principles we are building on.</p>
            </div>
            <ul className="principles">
              {PRINCIPLES.map((p, i) => (
                <li key={p.title} className="principle">
                  <span className="principle-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                      <path d={p.icon} />
                    </svg>
                  </span>
                  <h3>{p.title}</h3>
                  <p>{p.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="section section-tint" id="about" aria-labelledby="about-title">
          <div className="container about-grid">
            <div>
              <p className="eyebrow">About</p>
              <h2 id="about-title">
                Made for hospitals. Starting in <span className="stamp">Nigeria.</span>
              </h2>
              <EquinoxDisc className="about-disc" />
            </div>
            <div className="about-copy">
              <p>We help institutions get more from the data they already have. No rip and replace.</p>
              <ul className="facts">
                <li>
                  <span>Stage</span>Pre-product
                </li>
                <li>
                  <span>First market</span>Nigeria
                </li>
                <li>
                  <span>Next</span>Africa &amp; beyond
                </li>
                <li>
                  <span>Looking for</span>Design partners
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section className="section" id="waitlist" aria-labelledby="waitlist-title">
          <div className="container">
            <div className="cta-panel">
              <h2 id="waitlist-title">Be first to <span className="stamp">see it.</span></h2>
              <p>Join the waitlist, or help shape Equinox as a design partner. No commitment.</p>
              <div className="cta-row cta-row-center">
                <Link href="/waitlist" className="btn btn-light">
                  Join the Waitlist
                </Link>
                <Link href="/waitlist" className="btn btn-glass">
                  Explore a Design Partnership
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
