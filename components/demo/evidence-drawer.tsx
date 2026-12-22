"use client";

import { useEffect, useRef } from "react";
import { evidenceFor } from "@/lib/demo/evidence";
import { KIND_LABEL, reasonText } from "@/lib/demo/format";
import { actionsFor, STATUS_LABEL, statusOf, type ReviewAction, type ReviewState } from "@/lib/demo/review";
import type { Finding } from "@/lib/demo/types";
import { DATA, FINDING_BY_ID, FINDING_ENCOUNTER, INDEX } from "./model";
import { CategoryTag, RawRecord, StatusPill } from "./ui";

type Props = {
  findingId: string | null;
  review: ReviewState;
  onClose: () => void;
  onAction: (finding: Finding, action: ReviewAction) => void;
  onOpenEncounter: (id: string) => void;
  /** False while the guided tour is running, so its controls stay reachable. */
  modal: boolean;
};

export function EvidenceDrawer({ findingId, review, onClose, onAction, onOpenEncounter, modal }: Props) {
  const finding = findingId ? FINDING_BY_ID.get(findingId) : undefined;
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!finding) return;
    returnTo.current = (document.activeElement as HTMLElement) ?? null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
      if (modal && e.key === "Tab" && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])');
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    if (modal) document.body.classList.add("no-scroll");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("no-scroll");
      returnTo.current?.focus?.();
    };
  }, [finding, onClose, modal]);

  if (!finding) return null;

  const status = statusOf(review, finding.finding_id);
  const evidence = evidenceFor(DATA, INDEX, finding);
  const actions = actionsFor(finding, status);
  const encounter = FINDING_ENCOUNTER.get(finding.finding_id) ?? null;
  const history = review.activity.filter((a) => a.findingId === finding.finding_id);
  const assignee = review.assignees[finding.finding_id];

  return (
    <div className="drawer-layer">
      {modal ? <div className="drawer-scrim" onClick={onClose} aria-hidden="true" /> : null}
      <div className="drawer" role="dialog" aria-modal={modal} aria-labelledby="drawer-title" ref={panelRef}>
        <div className="drawer-head">
          <div>
            <p className="drawer-meta">
              <span className="mono">{finding.finding_id}</span>
              <CategoryTag category={finding.category} />
            </p>
            <h2 id="drawer-title">{KIND_LABEL[finding.kind]}</h2>
          </div>
          <button ref={closeRef} type="button" className="btn btn-sm btn-ghost" onClick={onClose}>
            Close<span className="sr-only"> evidence</span>
          </button>
        </div>

        <div className="drawer-body">

          <div className="drawer-status">
            <StatusPill status={status} />
            {assignee ? <span className="hint">Assigned to: {assignee}</span> : null}
          </div>

          <section aria-labelledby="why-title">
            <h3 id="why-title" className="h-small">
              Why it was flagged
            </h3>
            <p>{reasonText(finding)}</p>
          </section>

          {evidence.calculation.length ? (
            <section aria-labelledby="calc-title">
              <h3 id="calc-title" className="h-small">
                Calculation
              </h3>
              <dl className="calc">
                {evidence.calculation.map((c) => (
                  <div key={c.label} className={c.strong ? "is-strong" : undefined}>
                    <dt>{c.label}</dt>
                    <dd className="mono">{c.value}</dd>
                  </div>
                ))}
              </dl>
              {evidence.note ? <p className="footnote">{evidence.note}</p> : null}
            </section>
          ) : null}

          <section aria-labelledby="next-title">
            <h3 id="next-title" className="h-small">
              Suggested next step
            </h3>
            <p>{finding.suggested_next_step}</p>
          </section>

          <section aria-labelledby="actions-title">
            <h3 id="actions-title" className="h-small">
              Review action
            </h3>
            <div className="cta-row">
              {actions.map((a) => (
                <button key={a.id} type="button" className={`btn btn-sm ${a.id === "reopen" ? "btn-ghost" : a.id === "assign" ? "btn-primary" : "btn-outline"}`} onClick={() => onAction(finding, a)}>
                  {a.label}
                </button>
              ))}
            </div>
            <p className="footnote">Actions change this demo only and are logged locally. No hospital system is changed.</p>
          </section>

          <section aria-labelledby="src-title">
            <h3 id="src-title" className="h-small">
              Source records ({evidence.items.length})
            </h3>
            <div className="raw-list">
              {evidence.items.map((item, i) =>
                item.record ? (
                  <RawRecord key={`${item.raw}-${i}`} item={item.record} />
                ) : (
                  <div key={`${item.raw}-${i}`} className="raw-record raw-record-missing">
                    <span className="mono">“{item.raw}”</span>: no record in any source system resolves to this reference.
                  </div>
                ),
              )}
            </div>
            {encounter ? (
              <button type="button" className="btn btn-sm btn-outline" onClick={() => onOpenEncounter(encounter)}>
                Open linked records for {encounter}
              </button>
            ) : null}
          </section>

          {history.length ? (
            <section aria-labelledby="hist-title">
              <h3 id="hist-title" className="h-small">
                History
              </h3>
              <ol className="history">
                {history.map((h) => (
                  <li key={h.id}>
                    <time dateTime={h.at} className="mono">
                      {new Date(h.at).toLocaleTimeString()}
                    </time>{" "}
                    {h.action}: {STATUS_LABEL[h.from]} → {STATUS_LABEL[h.to]}
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
