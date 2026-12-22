"use client";

import { CATEGORY_LABEL, KIND_LABEL, minutes, naira, percent } from "@/lib/demo/format";
import { SYSTEM_LABEL, type SystemId } from "@/lib/demo/records";
import { statusGroup, statusOf, summarize, type ReviewState, type StatusGroup } from "@/lib/demo/review";
import type { Finding, FindingCategory, FindingKind } from "@/lib/demo/types";
import { ANALYSIS, DATA, FINDING_ENCOUNTER, FINDING_SYSTEMS, FINDINGS } from "./model";
import type { TabId } from "./shared";
import { CategoryTag, EmptyState, StatusPill } from "./ui";

export type FindingFilters = {
  category: FindingCategory | "all";
  status: StatusGroup | "all";
  source: SystemId | "all";
  query: string;
};

type Props = {
  processed: boolean;
  review: ReviewState;
  filters: FindingFilters;
  setFilters: (update: (f: FindingFilters) => FindingFilters) => void;
  onOpen: (id: string) => void;
  goTo: (tab: TabId) => void;
};

function valueCell(f: Finding): string {
  if (f.category === "finance") return naira(Math.abs(f.signed_difference_ngn ?? 0));
  if (f.duration_minutes !== undefined) return minutes(f.duration_minutes);
  if (f.posted_amount_ngn !== undefined) return naira(f.posted_amount_ngn);
  return "None";
}

function matches(f: Finding, q: string): boolean {
  if (!q) return true;
  const needle = q.toLowerCase().replace(/[^a-z0-9]/g, "");
  const hay = [f.finding_id, ...f.source_ids, f.encounter_id ?? "", FINDING_ENCOUNTER.get(f.finding_id) ?? "", f.reason, KIND_LABEL[f.kind]].join(" ").toLowerCase().replace(/[^a-z0-9 ]/g, "");
  return hay.replace(/ /g, "").includes(needle) || hay.includes(q.toLowerCase());
}

function FinanceBreakdown() {
  const lab = ANALYSIS.finance.by_service_type.LAB;
  const pha = ANALYSIS.finance.by_service_type.PHARMACY;
  const t = ANALYSIS.finance.total;
  const orphan = FINDINGS.find((f) => f.kind === "unmatched_invoice_service");
  const rows: { label: string; key: keyof typeof t; money?: boolean }[] = [
    { label: "Completed activities", key: "completed" },
    { label: "Excluded: documented exception policy", key: "exempt_or_deferred" },
    { label: "Eligible for reconciliation", key: "eligible" },
    { label: "No posted charge", key: "missing_invoice_count" },
    { label: "No posted charge, amount", key: "missing_invoice_amount_ngn", money: true },
    { label: "Charged below expected", key: "underbilled_count" },
    { label: "Below-expected difference", key: "underbilled_difference_ngn", money: true },
    { label: "Charged above expected (separate)", key: "overbilled_count" },
    { label: "Above-expected difference (separate)", key: "overbilled_difference_ngn", money: true },
    { label: "Matched expected charge", key: "matched_count" },
  ];
  const fmt = (v: number | undefined, money?: boolean) => (v === undefined ? "None" : money ? naira(v) : String(v));
  return (
    <section className="explainer" aria-labelledby="fin-title">
      <div className="explainer-head">
        <h2 id="fin-title" className="h-small">
          Charge reconciliation
        </h2>
        <p className="explainer-total">
          <span className="mono">Unreconciled, requires review</span>
          <strong>{naira(t.positive_unreconciled_amount_ngn)}</strong>
          <span>
            = {naira(t.missing_invoice_amount_ngn)} not posted + {naira(t.underbilled_difference_ngn)} below expected
          </span>
        </p>
      </div>
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Completed lab and pharmacy activity</th>
              <th scope="col" className="num">Laboratory</th>
              <th scope="col" className="num">Pharmacy</th>
              <th scope="col" className="num">Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <th scope="row">{r.label}</th>
                <td className="num mono">{fmt(lab?.[r.key as keyof typeof lab], r.money)}</td>
                <td className="num mono">{fmt(pha?.[r.key as keyof typeof pha], r.money)}</td>
                <td className="num mono">{fmt(t[r.key], r.money)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="footnote">
        Expected amounts use the tariff (lab: per test; pharmacy: tariff × quantity). Eligible means completed, STANDARD billing policy, linked to a valid encounter and past the {DATA.metadata.billing_grace_hours}-hour grace period at cutoff. Repeated export rows count once ({ANALYSIS.finance.duplicate_export_rows} found); legitimate split lines are summed. An unmatched invoice line{orphan ? ` (${naira(orphan.posted_amount_ngn ?? 0)})` : ""} is reported separately as data quality. Payments are not used to infer cash recovery. None of this is confirmed lost revenue.
      </p>
    </section>
  );
}

function OperationsBreakdown() {
  const metrics = [
    { title: "Lab turnaround", from: "Specimen collected", to: "Result released", scope: "Completed lab orders", m: ANALYSIS.operations.lab_turnaround },
    { title: "Outpatient wait", from: "Patient arrived", to: "First service started", scope: "All encounters", m: ANALYSIS.operations.outpatient_wait },
  ];
  return (
    <section className="explainer" aria-labelledby="ops-title">
      <h2 id="ops-title" className="h-small">
        Timing against operating targets
      </h2>
      <div className="metric-pair">
        {metrics.map(({ title, from, to, scope, m }) => (
          <div key={title} className="metric-box">
            <h3>{title}</h3>
            <p className="metric-big">
              {m.delayed_count} <span>of {m.valid_durations} over {minutes(m.target_minutes)}</span>
            </p>
            <dl className="kv kv-plain">
              <div className="kv-row">
                <dt>Start → end</dt>
                <dd>
                  {from} → {to}
                </dd>
              </div>
              <div className="kv-row">
                <dt>Records evaluated</dt>
                <dd>
                  {scope}: {m.records_evaluated}
                </dd>
              </div>
              <div className="kv-row">
                <dt>Valid durations (denominator)</dt>
                <dd>{m.valid_durations}</dd>
              </div>
              <div className="kv-row">
                <dt>Over target</dt>
                <dd>
                  {m.delayed_count} ({percent(m.delayed_count, m.valid_durations)})
                </dd>
              </div>
              <div className="kv-row">
                <dt>Excluded, missing or invalid</dt>
                <dd className="mono">
                  {m.invalid_or_missing}: {m.excluded_ids.join(", ")}
                </dd>
              </div>
            </dl>
          </div>
        ))}
      </div>
      <p className="footnote">Targets are operating settings each hospital chooses, not clinical standards. A delay does not establish a cause. No diagnosis, triage or treatment advice is given.</p>
    </section>
  );
}

function QualityBreakdown() {
  const kinds = Object.entries(ANALYSIS.data_quality.by_kind) as [FindingKind, number][];
  return (
    <section className="explainer" aria-labelledby="dq-title">
      <h2 id="dq-title" className="h-small">
        Data-quality exceptions
      </h2>
      <ul className="dq-list">
        {kinds.map(([k, n]) => (
          <li key={k}>
            <span>{KIND_LABEL[k]}</span>
            <span className="mono">{n}</span>
          </li>
        ))}
        <li className="dq-total">
          <span>Total</span>
          <span className="mono">{ANALYSIS.data_quality.finding_count}</span>
        </li>
      </ul>
      <p className="footnote">Exact repeated rows are distinguished from different records that might describe the same patient. Possible duplicates are left unresolved until a reviewer decides; nothing is merged automatically.</p>
    </section>
  );
}

const CATS: (FindingCategory | "all")[] = ["all", "finance", "operations", "data_quality"];

export function FindingsPanel({ processed, review, filters, setFilters, onOpen, goTo }: Props) {
  if (!processed) {
    return (
      <EmptyState title="No findings yet">
        <p>Load the sample sources and run processing to publish findings.</p>
        <button type="button" className="btn btn-primary" onClick={() => goTo("sources")}>
          Go to sources & processing
        </button>
      </EmptyState>
    );
  }

  const byCat = (c: FindingCategory | "all") => (c === "all" ? FINDINGS : FINDINGS.filter((f) => f.category === c));
  const list = byCat(filters.category).filter(
    (f) =>
      (filters.status === "all" || statusGroup(statusOf(review, f.finding_id)) === filters.status) &&
      (filters.source === "all" || FINDING_SYSTEMS.get(f.finding_id)?.has(filters.source)) &&
      matches(f, filters.query.trim()),
  );
  const s = summarize(review, FINDINGS);

  return (
    <div className="panel-stack">
      <header className="panel-head panel-head-row">
        <div>
          <p className="eyebrow">Findings</p>
          <h1>{FINDINGS.length} findings published</h1>
          <p>
            {s.open} open · {s.in_review} in review · {s.closed} closed. Open any finding to see its proof.
          </p>
        </div>
      </header>

      <div className="segmented" role="group" aria-label="Category">
        {CATS.map((c) => (
          <button key={c} type="button" aria-pressed={filters.category === c} onClick={() => setFilters((f) => ({ ...f, category: c }))}>
            {c === "all" ? "All" : CATEGORY_LABEL[c]} <span className="mono">{byCat(c).length}</span>
          </button>
        ))}
      </div>

      {filters.category === "finance" ? <FinanceBreakdown /> : null}
      {filters.category === "operations" ? <OperationsBreakdown /> : null}
      {filters.category === "data_quality" ? <QualityBreakdown /> : null}

      <div className="filters">
        <label>
          <span>Status</span>
          <select value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as FindingFilters["status"] }))}>
            <option value="all">All statuses</option>
            <option value="open">Open</option>
            <option value="in_review">In review</option>
            <option value="closed">Closed</option>
          </select>
        </label>
        <label>
          <span>Source</span>
          <select value={filters.source} onChange={(e) => setFilters((f) => ({ ...f, source: e.target.value as FindingFilters["source"] }))}>
            <option value="all">All sources</option>
            {(Object.keys(SYSTEM_LABEL) as SystemId[]).map((id) => (
              <option key={id} value={id}>
                {SYSTEM_LABEL[id]}
              </option>
            ))}
          </select>
        </label>
        <label className="filters-search">
          <span>Search</span>
          <input type="search" value={filters.query} placeholder="ID, e.g. ENC-0011 or LAB-0011" onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))} />
        </label>
      </div>

      <p className="results-count" aria-live="polite">
        Showing {list.length} of {byCat(filters.category).length}
      </p>

      {list.length ? (
        <div className="table-scroll">
          <table className="data-table findings-table">
            <thead>
              <tr>
                <th scope="col">Finding</th>
                <th scope="col">Type</th>
                <th scope="col">Source records</th>
                <th scope="col" className="num">
                  Value
                </th>
                <th scope="col">Status</th>
                <th scope="col">
                  <span className="sr-only">Evidence</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {list.map((f) => (
                <tr key={f.finding_id}>
                  <td className="mono">{f.finding_id}</td>
                  <td>
                    <span className="cell-stack">
                      <CategoryTag category={f.category} />
                      {KIND_LABEL[f.kind]}
                    </span>
                  </td>
                  <td className="mono cell-ids">{f.source_ids.join(", ")}</td>
                  <td className="num mono">{valueCell(f)}</td>
                  <td>
                    <StatusPill status={statusOf(review, f.finding_id)} />
                  </td>
                  <td>
                    <button type="button" className="btn btn-sm btn-outline" onClick={() => onOpen(f.finding_id)}>
                      Evidence<span className="sr-only"> for {f.finding_id}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="No findings match these filters">
          <button type="button" className="btn btn-sm btn-outline" onClick={() => setFilters(() => ({ category: filters.category, status: "all", source: "all", query: "" }))}>
            Clear filters
          </button>
        </EmptyState>
      )}
    </div>
  );
}
