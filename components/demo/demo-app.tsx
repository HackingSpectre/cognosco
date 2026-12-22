"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SystemId } from "@/lib/demo/records";
import { applyAction, EMPTY_REVIEW, parseSavedReview, type ReviewAction, type ReviewState } from "@/lib/demo/review";
import type { Finding, FindingCategory } from "@/lib/demo/types";
import { sourceDate } from "@/lib/demo/format";
import { DEMO_HOSPITAL } from "@/lib/demo/dataset";
import { DATA, FINDING_IDS, GUIDE_ENCOUNTER, SOURCES } from "./model";
import { OverviewPanel } from "./overview-panel";
import { SourcesPanel } from "./sources-panel";
import { FindingsPanel, type FindingFilters } from "./findings-panel";
import { RecordsPanel } from "./records-panel";
import { AskPanel } from "./ask-panel";
import { ActivityPanel } from "./activity-panel";
import { EvidenceDrawer } from "./evidence-drawer";
import { GuideBar } from "./guide";
import { STAGE_COUNT, type Journey, type TabId } from "./shared";

const TABS: { id: TabId; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "sources", label: "Sources & processing" },
  { id: "findings", label: "Findings" },
  { id: "records", label: "Linked records" },
  { id: "ask", label: "Ask the data" },
  { id: "activity", label: "Activity" },
];

const STORAGE_KEY = "equinox-demo-v1";
const ALL_SYSTEMS = SOURCES.map((s) => s.id);

const EMPTY_JOURNEY: Journey = { viewedFindings: false, viewedRecord: false, openedEvidence: false };
const DEFAULT_FILTERS: FindingFilters = { category: "all", status: "all", source: "all", query: "" };

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function DemoApp() {
  const [tab, setTab] = useState<TabId>("overview");
  const [connected, setConnected] = useState<SystemId[]>([]);
  const [stage, setStage] = useState(-1); // -1 idle, 0..4 running, 5 done
  const [review, setReview] = useState<ReviewState>(EMPTY_REVIEW);
  const [journey, setJourney] = useState<Journey>(EMPTY_JOURNEY);
  const [filters, setFilters] = useState<FindingFilters>(DEFAULT_FILTERS);
  const [encounter, setEncounter] = useState<string>(GUIDE_ENCOUNTER);
  const [openFinding, setOpenFinding] = useState<string | null>(null);
  const [guide, setGuide] = useState<number | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [announce, setAnnounce] = useState("");
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const processed = stage >= STAGE_COUNT;
  const running = stage >= 0 && stage < STAGE_COUNT;

  // Restore this browser session's demo state (review decisions only; raw data is never stored).
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null");
      if (saved && typeof saved === "object") {
        const ok = Array.isArray(saved.connected) ? (saved.connected as string[]).filter((s): s is SystemId => ALL_SYSTEMS.includes(s as SystemId)) : [];
        setConnected(ok);
        if (saved.processed === true && ok.length === ALL_SYSTEMS.length) setStage(STAGE_COUNT);
        setReview(parseSavedReview(saved.review, FINDING_IDS));
        if (saved.journey && typeof saved.journey === "object") setJourney({ ...EMPTY_JOURNEY, ...saved.journey });
      }
    } catch {
      /* ignore unreadable state */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ connected, processed, review, journey }));
    } catch {
      /* storage may be unavailable; the demo still works */
    }
  }, [hydrated, connected, processed, review, journey]);

  // Step through the processing stages. Results are already computed; this only paces the display.
  useEffect(() => {
    if (!running) return;
    const delay = prefersReducedMotion() ? 0 : 650;
    const id = window.setTimeout(() => setStage((s) => s + 1), delay);
    return () => window.clearTimeout(id);
  }, [running, stage]);

  useEffect(() => {
    if (stage === STAGE_COUNT) setAnnounce("Processing complete. Findings published.");
  }, [stage]);

  const connect = useCallback((id: SystemId) => setConnected((c) => (c.includes(id) ? c : [...c, id])), []);
  const connectAll = useCallback(() => setConnected(ALL_SYSTEMS), []);
  const runPipeline = useCallback(() => {
    setConnected(ALL_SYSTEMS);
    setStage(0);
    setAnnounce("Processing started.");
  }, []);

  const goTo = useCallback((next: TabId) => {
    setTab(next);
    if (next === "findings") setJourney((j) => ({ ...j, viewedFindings: true }));
  }, []);

  const showEncounter = useCallback((id: string) => {
    setEncounter(id);
    setOpenFinding(null);
    setTab("records");
    setJourney((j) => ({ ...j, viewedRecord: true }));
  }, []);

  const showFinding = useCallback((id: string) => {
    setOpenFinding(id);
    setJourney((j) => ({ ...j, openedEvidence: true }));
  }, []);

  const closeDrawer = useCallback(() => setOpenFinding(null), []);

  const act = useCallback((finding: Finding, action: ReviewAction) => {
    setReview((r) => applyAction(r, finding, action, new Date()));
    setAnnounce(`${finding.finding_id}: ${action.label}.`);
  }, []);

  const reset = useCallback(() => {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setConnected([]);
    setStage(-1);
    setReview(EMPTY_REVIEW);
    setJourney(EMPTY_JOURNEY);
    setFilters(DEFAULT_FILTERS);
    setEncounter(GUIDE_ENCOUNTER);
    setOpenFinding(null);
    setGuide(null);
    setTab("overview");
    setAnnounce("Demo reset to its starting state.");
  }, []);

  const setCategory = useCallback((category: FindingCategory | "all") => setFilters((f) => ({ ...f, category })), []);

  const onTabKey = (e: React.KeyboardEvent, index: number) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    let next = index;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") next = (index + 1) % TABS.length;
    if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = (index - 1 + TABS.length) % TABS.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = TABS.length - 1;
    goTo(TABS[next].id);
    tabRefs.current[TABS[next].id]?.focus();
  };

  const m = DATA.metadata;
  const guideActive = guide !== null;

  return (
    <div className={`demo${guideActive ? " has-guide" : ""}`}>
      <div className="demo-bar">
        <div className="container demo-bar-inner">
          <div className="demo-bar-title">
            <span className="demo-hospital">{DEMO_HOSPITAL}</span>
            <span className="demo-period mono">
              {sourceDate(m.period_start)} to {sourceDate(m.period_end)} · cutoff {sourceDate(m.as_of)}
            </span>
          </div>
          <span className="live-label">Live demo</span>
          <div className="demo-bar-actions">
            <button type="button" className="btn btn-sm btn-outline" onClick={() => setGuide(0)} disabled={guideActive}>
              Guided tour
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={reset}>
              Reset demo
            </button>
          </div>
        </div>
      </div>

      <div className="container demo-body">
        <div className="demo-tabs" role="tablist" aria-label="Demo sections" aria-orientation="vertical">
          {TABS.map((t, i) => (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[t.id] = el;
              }}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              tabIndex={tab === t.id ? 0 : -1}
              className="demo-tab"
              onClick={() => goTo(t.id)}
              onKeyDown={(e) => onTabKey(e, i)}
            >
              <span className="demo-tab-num mono">{String(i + 1).padStart(2, "0")}</span>
              {t.label}
              {t.id === "activity" && review.activity.length ? <span className="demo-tab-count">{review.activity.length}</span> : null}
            </button>
          ))}
        </div>

        <div className="demo-panel" role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} tabIndex={0}>
          {tab === "overview" && (
            <OverviewPanel connected={connected} processed={processed} running={running} review={review} journey={journey} onStartGuide={() => setGuide(0)} onRunAll={runPipeline} goTo={goTo} />
          )}
          {tab === "sources" && <SourcesPanel connected={connected} stage={stage} onConnect={connect} onConnectAll={connectAll} onRun={runPipeline} goTo={goTo} />}
          {tab === "findings" && <FindingsPanel processed={processed} review={review} filters={filters} setFilters={setFilters} onOpen={showFinding} goTo={goTo} />}
          {tab === "records" && <RecordsPanel processed={processed} encounter={encounter} onSelect={showEncounter} onOpenFinding={showFinding} review={review} goTo={goTo} />}
          {tab === "ask" && <AskPanel processed={processed} review={review} onOpenFinding={showFinding} goTo={goTo} />}
          {tab === "activity" && <ActivityPanel review={review} onOpenFinding={showFinding} />}
        </div>
      </div>

      <EvidenceDrawer findingId={openFinding} review={review} onClose={closeDrawer} onAction={act} onOpenEncounter={showEncounter} modal={!guideActive} />

      {guide !== null ? (
        <GuideBar
          step={guide}
          setStep={setGuide}
          state={{ connected, processed, running, review, tab, encounter, openFinding }}
          actions={{ connectAll, runPipeline, goTo, setCategory, showEncounter, showFinding, act }}
        />
      ) : null}

      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
