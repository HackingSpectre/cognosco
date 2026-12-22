"use client";

import { KIND_LABEL } from "@/lib/demo/format";
import { STATUS_LABEL, type ReviewState } from "@/lib/demo/review";
import { FINDING_BY_ID } from "./model";
import { EmptyState } from "./ui";

export function ActivityPanel({ review, onOpenFinding }: { review: ReviewState; onOpenFinding: (id: string) => void }) {
  return (
    <div className="panel-stack">
      <header className="panel-head">
        <p className="eyebrow">Activity</p>
        <h1>Review activity log</h1>
        <p>Every decision, timestamped. Stored only in this browser. No real system changes.</p>
      </header>
      {review.activity.length ? (
        <ol className="activity">
          {review.activity.map((a) => {
            const f = FINDING_BY_ID.get(a.findingId);
            return (
              <li key={a.id}>
                <time dateTime={a.at} className="mono">
                  {new Date(a.at).toLocaleString()}
                </time>
                <div>
                  <p>
                    <strong>{a.action}</strong> on{" "}
                    <button type="button" className="link-button mono" onClick={() => onOpenFinding(a.findingId)}>
                      {a.findingId}
                    </button>{" "}
                    {f ? `(${KIND_LABEL[f.kind]})` : null}
                  </p>
                  <p className="hint">
                    {STATUS_LABEL[a.from]} → {STATUS_LABEL[a.to]}
                    {a.assignee ? ` · ${a.assignee}` : ""}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <EmptyState title="No review actions yet">
          <p>Open a finding’s evidence and choose an action such as “Assign for review”.</p>
        </EmptyState>
      )}
    </div>
  );
}
