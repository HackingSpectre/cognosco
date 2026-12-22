import type { SystemId } from "@/lib/demo/records";
import { summarize, type ReviewState } from "@/lib/demo/review";
import { count, naira, sourceDate } from "@/lib/demo/format";
import { ANALYSIS, DATA, FINDINGS, RAW_TOTAL, SOURCES } from "./model";
import { DEMO_HOSPITAL } from "@/lib/demo/dataset";
import type { Journey, TabId } from "./shared";

type Props = {
  connected: SystemId[];
  processed: boolean;
  running: boolean;
  review: ReviewState;
  journey: Journey;
  onStartGuide: () => void;
  onRunAll: () => void;
  goTo: (tab: TabId) => void;
};

export function OverviewPanel({ connected, processed, running, review, journey, onStartGuide, onRunAll, goTo }: Props) {
  const m = DATA.metadata;
  const t = ANALYSIS.finance.total;
  const s = summarize(review, FINDINGS);
  const steps = [
    { label: "Connect sample systems", done: connected.length === SOURCES.length, tab: "sources" as TabId },
    { label: "Process fragmented records", done: processed, tab: "sources" as TabId },
    { label: "Inspect exceptions", done: processed && journey.viewedFindings, tab: "findings" as TabId },
    { label: "Explore linked records", done: processed && journey.viewedRecord, tab: "records" as TabId },
    { label: "Investigate evidence", done: processed && journey.openedEvidence, tab: "findings" as TabId },
    { label: "Review a proposed action", done: review.activity.length > 0, tab: "activity" as TabId },
  ];

  return (
    <div className="panel-stack">
      <header className="panel-head">
        <p className="eyebrow">Interactive proof of concept</p>
        <h1>{DEMO_HOSPITAL}</h1>
        <p>
          Four disconnected systems. One click to connect them. Follow every finding back to its proof.
        </p>
      </header>

      <dl className="stat-row">
        <div className="stat">
          <dt>Observation window</dt>
          <dd>
            {sourceDate(m.period_start)} to {sourceDate(m.period_end)}
          </dd>
        </div>
        <div className="stat">
          <dt>Source systems</dt>
          <dd>
            {connected.length} of {SOURCES.length} connected
          </dd>
        </div>
        <div className="stat">
          <dt>Raw source records</dt>
          <dd>{count(RAW_TOTAL)}</dd>
        </div>
        <div className="stat">
          <dt>Outpatient encounters</dt>
          <dd>{count(DATA.registry.encounters.length)}</dd>
        </div>
      </dl>

      {!processed ? (
        <div className="callout">
          <div>
            <h2>Start here</h2>
            <p>Take the 2-minute guided tour, or run the analysis yourself.</p>
          </div>
          <div className="cta-row">
            <button type="button" className="btn btn-primary" onClick={onStartGuide}>
              Start guided demo
            </button>
            <button type="button" className="btn btn-outline" onClick={onRunAll} disabled={running}>
              {running ? "Processing…" : "Run demo analysis"}
            </button>
          </div>
        </div>
      ) : (
        <div className="summary-grid">
          <button type="button" className="summary-card" onClick={() => goTo("findings")}>
            <span className="summary-label">Unbilled or under-billed</span>
            <span className="summary-value">{naira(t.positive_unreconciled_amount_ngn)}</span>
            <span className="summary-note">Flagged for review</span>
          </button>
          <button type="button" className="summary-card" onClick={() => goTo("findings")}>
            <span className="summary-label">Lab results over target</span>
            <span className="summary-value">
              {ANALYSIS.operations.lab_turnaround.delayed_count} / {ANALYSIS.operations.lab_turnaround.valid_durations}
            </span>
            <span className="summary-note">Collection to release &gt; {ANALYSIS.operations.lab_turnaround.target_minutes} min</span>
          </button>
          <button type="button" className="summary-card" onClick={() => goTo("findings")}>
            <span className="summary-label">Outpatient waits over target</span>
            <span className="summary-value">
              {ANALYSIS.operations.outpatient_wait.delayed_count} / {ANALYSIS.operations.outpatient_wait.valid_durations}
            </span>
            <span className="summary-note">Arrival to service &gt; {ANALYSIS.operations.outpatient_wait.target_minutes} min</span>
          </button>
          <button type="button" className="summary-card" onClick={() => goTo("findings")}>
            <span className="summary-label">Review status</span>
            <span className="summary-value">{FINDINGS.length} findings</span>
            <span className="summary-note">
              {s.open} open · {s.in_review} in review · {s.closed} closed
            </span>
          </button>
        </div>
      )}

      <section aria-labelledby="journey-title" className="journey">
        <h2 id="journey-title">Demo journey</h2>
        <ol>
          {steps.map((step, i) => (
            <li key={step.label} className={step.done ? "is-done" : undefined}>
              <button type="button" onClick={() => goTo(step.tab)}>
                <span className="journey-mark" aria-hidden="true">
                  {step.done ? "✓" : i + 1}
                </span>
                <span>{step.label}</span>
                <span className="sr-only">{step.done ? " (done)" : " (not yet)"}</span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      <p className="footnote">
        Targets: {m.lab_target_minutes} min lab turnaround, {m.outpatient_wait_target_minutes} min wait, {m.billing_grace_hours}-hour billing window. Each hospital sets its own.
      </p>
    </div>
  );
}
