"use client";

import { useEffect, useRef } from "react";
import { naira } from "@/lib/demo/format";
import type { SystemId } from "@/lib/demo/records";
import { actionsFor, statusOf, type ReviewAction, type ReviewState } from "@/lib/demo/review";
import type { Finding, FindingCategory } from "@/lib/demo/types";
import { ANALYSIS, FINDING_BY_ID, GUIDE_ENCOUNTER, GUIDE_FINDING, SOURCES } from "./model";
import type { TabId } from "./shared";

type GuideState = {
  connected: SystemId[];
  processed: boolean;
  running: boolean;
  review: ReviewState;
  tab: TabId;
  encounter: string;
  openFinding: string | null;
};

type GuideActions = {
  connectAll: () => void;
  runPipeline: () => void;
  goTo: (tab: TabId) => void;
  setCategory: (c: FindingCategory | "all") => void;
  showEncounter: (id: string) => void;
  showFinding: (id: string) => void;
  act: (finding: Finding, action: ReviewAction) => void;
};

type Step = {
  title: string;
  text: string;
  doLabel?: string;
  run?: (a: GuideActions, s: GuideState) => void;
  enter?: (a: GuideActions) => void;
  done: (s: GuideState) => boolean;
};

const finding = FINDING_BY_ID.get(GUIDE_FINDING);

export const GUIDE_STEPS: Step[] = [
  {
    title: "Connect the sample systems",
    text: "Four separate systems: registry, laboratory, pharmacy and finance. Load them all in one click.",
    doLabel: "Load all four",
    enter: (a) => a.goTo("sources"),
    run: (a) => a.connectAll(),
    done: (s) => s.connected.length === SOURCES.length,
  },
  {
    title: "Run the processing pipeline",
    text: "Profile, normalize keys, link records and apply the rules. Each stage reports what it actually computed.",
    doLabel: "Run processing",
    enter: (a) => a.goTo("sources"),
    run: (a) => a.runPipeline(),
    done: (s) => s.processed,
  },
  {
    title: "Inspect the financial exceptions",
    text: `${naira(ANALYSIS.finance.total.positive_unreconciled_amount_ngn)} in completed services is unreconciled. Documented exceptions are excluded, and it is a figure to review, not confirmed lost revenue.`,
    enter: (a) => {
      a.setCategory("finance");
      a.goTo("findings");
    },
    done: (s) => s.tab === "findings",
  },
  {
    title: `Follow ${GUIDE_ENCOUNTER} across systems`,
    text: "The pharmacy exported this encounter as “ enc_0011 ”. After normalization it links cleanly, yet finance has no charge line for either service.",
    doLabel: `Open ${GUIDE_ENCOUNTER}`,
    enter: (a) => a.showEncounter(GUIDE_ENCOUNTER),
    run: (a) => a.showEncounter(GUIDE_ENCOUNTER),
    done: (s) => s.tab === "records" && s.encounter === GUIDE_ENCOUNTER,
  },
  {
    title: "Investigate the evidence",
    text: `${finding?.service_id ?? "The lab order"} was completed and is billable under the tariff, but no posted line exists after the grace period. The evidence shows every source row behind it.`,
    doLabel: "Open the evidence",
    enter: (a) => a.showFinding(GUIDE_FINDING),
    run: (a) => a.showFinding(GUIDE_FINDING),
    done: (s) => s.openFinding === GUIDE_FINDING,
  },
  {
    title: "Review a proposed action",
    text: "Assign the finding to a finance reviewer. The decision is logged locally; nothing changes in any hospital system.",
    doLabel: "Assign for review",
    enter: (a) => a.showFinding(GUIDE_FINDING),
    run: (a, s) => {
      if (!finding) return;
      const assign = actionsFor(finding, statusOf(s.review, finding.finding_id)).find((x) => x.id === "assign");
      if (assign) a.act(finding, assign);
    },
    done: (s) => s.review.activity.some((x) => x.findingId === GUIDE_FINDING),
  },
  {
    title: "That’s the journey",
    text: "Explore the operations and data-quality findings, ask the data a question, or reset the demo to start over.",
    enter: (a) => a.goTo("findings"),
    done: () => true,
  },
];

export function GuideBar({ step, setStep, state, actions }: { step: number; setStep: (s: number | null) => void; state: GuideState; actions: GuideActions }) {
  const current = GUIDE_STEPS[step];
  const entered = useRef(-1);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (entered.current === step) return;
    entered.current = step;
    current?.enter?.(actions);
    titleRef.current?.focus();
  }, [step, current, actions]);

  if (!current) return null;
  const done = current.done(state);
  const last = step === GUIDE_STEPS.length - 1;

  return (
    <aside className="guide" aria-label="Guided tour" aria-live="polite">
      <div className="container guide-inner">
        <div className="guide-progress mono" aria-hidden="true">
          {GUIDE_STEPS.map((_, i) => (
            <span key={i} className={i < step ? "is-past" : i === step ? "is-now" : undefined} />
          ))}
        </div>
        <div className="guide-copy">
          <p className="guide-step mono">
            Step {step + 1} of {GUIDE_STEPS.length}
          </p>
          <h2 ref={titleRef} tabIndex={-1}>
            {current.title}
          </h2>
          <p>{current.text}</p>
        </div>
        <div className="guide-actions">
          {current.run && !done ? (
            <button type="button" className="btn btn-sm btn-light" onClick={() => current.run?.(actions, state)} disabled={state.running}>
              {state.running ? "Processing…" : current.doLabel}
            </button>
          ) : null}
          {step > 0 ? (
            <button type="button" className="btn btn-sm btn-outline-light" onClick={() => setStep(step - 1)}>
              Back
            </button>
          ) : null}
          {last ? (
            <button type="button" className="btn btn-sm btn-light" onClick={() => setStep(null)}>
              Finish
            </button>
          ) : (
            <button type="button" className={`btn btn-sm ${done ? "btn-light" : "btn-outline-light"}`} onClick={() => setStep(step + 1)} disabled={!done}>
              Next
            </button>
          )}
          {!last ? (
            <button type="button" className="btn btn-sm btn-ghost-light" onClick={() => setStep(null)}>
              Exit tour
            </button>
          ) : null}
        </div>
      </div>
    </aside>
  );
}
