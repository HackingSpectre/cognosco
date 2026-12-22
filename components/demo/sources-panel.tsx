"use client";

import { useState } from "react";
import type { SystemId } from "@/lib/demo/records";
import { DATA, RUN, SOURCES } from "./model";
import { STAGE_COUNT, type TabId } from "./shared";

type Props = {
  connected: SystemId[];
  stage: number;
  onConnect: (id: SystemId) => void;
  onConnectAll: () => void;
  onRun: () => void;
  goTo: (tab: TabId) => void;
};

function sampleRows(id: SystemId): { table: string; rows: readonly object[] }[] {
  switch (id) {
    case "registry":
      return [
        { table: "patients", rows: DATA.registry.patients.slice(0, 4) },
        { table: "encounters", rows: DATA.registry.encounters.slice(0, 4) },
      ];
    case "laboratory":
      return [{ table: "orders", rows: DATA.laboratory.orders.slice(0, 4) }];
    case "pharmacy":
      return [{ table: "dispenses", rows: DATA.pharmacy.dispenses.slice(0, 4) }];
    case "finance":
      return [
        { table: "invoice_lines", rows: DATA.finance.invoice_lines.slice(0, 4) },
        { table: "payments", rows: DATA.finance.payments.slice(0, 3) },
      ];
  }
}

function cell(value: unknown) {
  if (value === null || value === undefined) return <span className="is-null">null</span>;
  return typeof value === "string" ? JSON.stringify(value) : String(value);
}

export function SourcesPanel({ connected, stage, onConnect, onConnectAll, onRun, goTo }: Props) {
  const [preview, setPreview] = useState<SystemId | null>(null);
  const allConnected = connected.length === SOURCES.length;
  const running = stage >= 0 && stage < STAGE_COUNT;
  const done = stage >= STAGE_COUNT;

  return (
    <div className="panel-stack">
      <header className="panel-head">
        <p className="eyebrow">Sources & processing</p>
        <h1>Four systems, four formats</h1>
        <p>Load the four systems, then watch Equinox clean, link and check every record.</p>
      </header>

      <div className="source-grid">
        {SOURCES.map((s) => {
          const isOn = connected.includes(s.id);
          return (
            <article key={s.id} className={`source-card${isOn ? " is-on" : ""}`}>
              <div className="source-card-head">
                <h2>{s.label}</h2>
                <span className={`pill ${isOn ? "pill-closed" : "pill-open"}`}>
                  <span aria-hidden="true">{isOn ? "●" : "○"}</span> {isOn ? "Connected" : "Not connected"}
                </span>
              </div>
              <p className="source-kind">{s.kind}</p>
              <ul className="source-tables mono">
                {s.tables.map((t) => (
                  <li key={t.name}>
                    {t.name} <span>{t.rows}</span>
                  </li>
                ))}
              </ul>
              <div className="source-actions">
                <button type="button" className="btn btn-sm btn-outline" onClick={() => onConnect(s.id)} disabled={isOn}>
                  {isOn ? "Loaded" : "Load sample"}
                </button>
                <button type="button" className="btn btn-sm btn-ghost" aria-expanded={preview === s.id} onClick={() => setPreview(preview === s.id ? null : s.id)}>
                  {preview === s.id ? "Hide rows" : "View raw rows"}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {preview ? (
        <section className="raw-preview" aria-label={`Raw rows from ${SOURCES.find((s) => s.id === preview)?.label}`}>
          {sampleRows(preview).map((group) => (
            <div key={group.table}>
              <h3 className="mono">{group.table}: first rows, exactly as exported</h3>
              <div className="table-scroll">
                <table className="data-table mono">
                  <thead>
                    <tr>
                      {Object.keys(group.rows[0] ?? {}).map((k) => (
                        <th key={k} scope="col">
                          {k}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {group.rows.map((r, i) => (
                      <tr key={i}>
                        {Object.values(r).map((v, j) => (
                          <td key={j}>{cell(v)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </section>
      ) : null}

      <div className="cta-row">
        <button type="button" className="btn btn-outline" onClick={onConnectAll} disabled={allConnected}>
          Load all sample sources
        </button>
        <button type="button" className="btn btn-primary" onClick={onRun} disabled={!allConnected || running}>
          {running ? "Processing…" : done ? "Run processing again" : "Run processing"}
        </button>
        {!allConnected ? <span className="hint">Load all four sources to run processing.</span> : null}
      </div>

      <section aria-labelledby="pipeline-title">
        <h2 id="pipeline-title" className="h-small">
          Processing pipeline
        </h2>
        <div className={`run-progress${running ? " is-running" : ""}`} aria-hidden="true">
          <span style={{ width: `${stage < 0 ? 0 : (Math.min(stage + (running ? 0.5 : 0), STAGE_COUNT) / STAGE_COUNT) * 100}%` }} />
        </div>
        <ol className="pipeline">
          {RUN.stages.map((st, i) => {
            const state = stage < 0 || i > stage ? "pending" : i === stage && running ? "running" : "done";
            return (
              <li key={st.id} className={`pipeline-stage is-${state}`}>
                <div className="pipeline-head">
                  <span className="pipeline-mark" aria-hidden="true">
                    {state === "done" ? "✓" : i + 1}
                  </span>
                  <div>
                    <h3>{st.title}</h3>
                    <p>{st.detail}</p>
                  </div>
                  <span className="pipeline-state">{state === "done" ? "Complete" : state === "running" ? "Running…" : "Waiting"}</span>
                </div>
                {state === "done" ? (
                  <dl className="pipeline-facts">
                    {st.facts.map((f) => (
                      <div key={f.label}>
                        <dt>{f.label}</dt>
                        <dd className="mono">{f.value}</dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
              </li>
            );
          })}
        </ol>
      </section>

      {done ? (
        <div className="cta-row">
          <button type="button" className="btn btn-primary" onClick={() => goTo("findings")}>
            Inspect the findings
          </button>
        </div>
      ) : null}
    </div>
  );
}
