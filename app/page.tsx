import Link from "next/link";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { HeroVisual } from "@/components/home/hero-visual";
import { ProblemDemo, type ProblemTile } from "@/components/home/problem-demo";
import { VideoPlayer } from "@/components/home/video-player";
import { Tape } from "@/components/home/tape";
import { SITE } from "@/lib/site-config";
import { analyze } from "@/lib/demo/analyze";
import { DATASET, DEMO_HOSPITAL } from "@/lib/demo/dataset";
import { normKey } from "@/lib/demo/normalize";
import { encounterView } from "@/lib/demo/records";
import { minutes, naira, sourceTime } from "@/lib/demo/format";

const OUTCOMES = [
  { title: "Catch unbilled services", text: "Every completed test and medicine, matched to the bill." },
  { title: "See where patients wait", text: "Waits and lab turnaround, measured against your targets." },
  { title: "Fix bad records fast", text: "Gaps, broken links and duplicates, flagged for review." },
];

const STEPS = [
  { name: "Connect", text: "Plug into the systems you already run." },
  { name: "Detect", text: "Every record linked. Every gap flagged." },
  { name: "Act", text: "Your team sees the proof and decides." },
];

export default function HomePage() {
  const analysis = analyze(DATASET);
  const t = analysis.finance.total;
  const lab = analysis.operations.lab_turnaround;
  const wait = analysis.operations.outpatient_wait;
  const view = encounterView(DATASET, analysis, "ENC-0011");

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
    { system: "Billing", raw: "No match", normalized: "", note: "No charge found", linkedNote: "Never billed", gap: true },
  ];

  return (
    <>
      <SiteHeader overlay />
      <main id="main">
        <section className="hero">
          <div className="container hero-inner">
            <h1>
              Your hospital data, <span className="stamp">finally</span> connected.
            </h1>
            <p className="lede">Equinox links the systems you already use and shows you what is slipping through.</p>
            <div className="cta-row hero-ctas">
              <Link href="/demo" className="btn btn-light btn-lg">
                Explore the Demo <span aria-hidden="true">→</span>
              </Link>
              <Link href="/waitlist" className="btn btn-glass btn-lg">
                Join the Waitlist
              </Link>
            </div>
            <HeroVisual amount={naira(missingTotal)} minutes={minutes(tatFinding?.duration_minutes ?? 0)} />
          </div>
        </section>

        <section className="section" id="problem" aria-labelledby="problem-title">
          <div className="container">
            <div className="section-head">
              <p className="eyebrow">The problem</p>
              <h2 id="problem-title">
                Your systems work. They just don’t <span className="stamp">talk.</span>
              </h2>
              <p>One patient visit. Four systems. Nothing matches.</p>
            </div>
            <ProblemDemo tiles={tiles} gapLabel={`${naira(missingTotal)} unbilled`} />
          </div>
        </section>

        <Tape />

        <section className="section section-tint" id="platform" aria-labelledby="platform-title">
          <div className="container">
            <div className="section-head">
              <p className="eyebrow">What you get</p>
              <h2 id="platform-title">
                Answers you can <span className="stamp">act on.</span>
              </h2>
            </div>
            <div className="impact-grid">
              {OUTCOMES.map((c) => (
                <article key={c.title} className="impact">
                  <span className="impact-bar" aria-hidden="true" />
                  <h3>{c.title}</h3>
                  <p>{c.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="how-it-works" aria-labelledby="how-title">
          <div className="container">
            <div className="section-head">
              <p className="eyebrow">How it works</p>
              <h2 id="how-title">
                Three steps. <span className="stamp">Zero</span> guesswork.
              </h2>
            </div>
            <ol className="steps">
              {STEPS.map((s, i) => (
                <li key={s.name} className="step">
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
                One week. Every <span className="stamp">gap.</span>
              </h2>
            </div>

            <div className="preview">
              <div className="preview-bar">
                <strong>{DEMO_HOSPITAL}</strong>
                <span className="live-label">Live calculation</span>
              </div>
              <div className="preview-metrics">
                <div className="metric">
                  <span className="metric-label">Unbilled</span>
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
                  <span className="metric-note">Ready to fix</span>
                </div>
              </div>
            </div>

            {video.url ? (
              <div className="video-block" id="video">
                <VideoPlayer url={video.url} poster={video.poster} captionsUrl={video.captionsUrl} title={video.title} />
                {video.transcriptUrl ? (
                  <p className="footnote">
                    <a href={video.transcriptUrl}>Read the transcript</a>
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="cta-row cta-row-center">
              <Link href="/demo" className="btn btn-light btn-lg">
                Try the live demo <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>

        <section className="section" id="about" aria-labelledby="waitlist-title">
          <div className="container">
            <div className="cta-panel">
              <p className="eyebrow">Built in Nigeria</p>
              <h2 id="waitlist-title">
                Be first to <span className="stamp">see it.</span>
              </h2>
              <div className="cta-row cta-row-center">
                <Link href="/waitlist" className="btn btn-light btn-lg">
                  Join the Waitlist
                </Link>
                <Link href="/waitlist" className="btn btn-glass btn-lg">
                  Become a design partner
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
