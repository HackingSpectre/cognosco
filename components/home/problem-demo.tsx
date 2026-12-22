"use client";

import { useState } from "react";

export type ProblemTile = {
  system: string;
  raw: string;
  normalized: string;
  note: string;
  linkedNote: string;
  gap?: boolean;
};

/** One fictional encounter as four systems export it — then linked, live. */
export function ProblemDemo({ tiles, gapLabel }: { tiles: ProblemTile[]; gapLabel: string }) {
  const [linked, setLinked] = useState(false);

  return (
    <div className={`problem${linked ? " is-linked" : ""}`}>
      <div className="problem-grid">
        {tiles.map((t, i) => (
          <article key={t.system} className={`problem-tile${t.gap ? " is-gap" : ""}`} style={{ ["--i" as string]: i }}>
            <span className="problem-system">{t.system}</span>
            <span className="problem-key mono" aria-live="polite">
              {t.gap ? (linked ? gapLabel : t.raw) : linked ? t.normalized : t.raw}
            </span>
            <span className="problem-note">{linked ? t.linkedNote : t.note}</span>
            {linked && !t.gap ? <span className="problem-check" aria-hidden="true">✓</span> : null}
            {linked && t.gap ? <span className="problem-flag">Flagged for review</span> : null}
          </article>
        ))}
        <span className="problem-wire" aria-hidden="true" />
      </div>
      <div className="problem-actions">
        <button type="button" className={`btn ${linked ? "btn-soft" : "btn-primary"}`} onClick={() => setLinked((v) => !v)} aria-pressed={linked}>
          {linked ? "Show the disconnected view" : "Connect them with Equinox"}
        </button>
        <span className="hint">{linked ? "One patient visit. One picture. One gap found." : "Same patient visit. Four systems. Nothing matches."}</span>
      </div>
    </div>
  );
}
