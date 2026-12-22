"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { KIND_LABEL, minutes, naira, sourceTime } from "@/lib/demo/format";
import { minutesBetween, parseTimestamp } from "@/lib/demo/normalize";
import { encounterView, type Link } from "@/lib/demo/records";
import { statusOf, type ReviewState } from "@/lib/demo/review";
import { ANALYSIS, DATA, ENCOUNTER_ROWS, FINDINGS } from "./model";
import type { TabId } from "./shared";
import { CategoryTag, EmptyState, StatusPill } from "./ui";

type Props = {
  processed: boolean;
  encounter: string;
  onSelect: (id: string) => void;
  onOpenFinding: (id: string) => void;
  review: ReviewState;
  goTo: (tab: TabId) => void;
};

function LinkNote({ link }: { link: Link }) {
  return (
    <span className="link-note mono">
      {link.field} “{link.raw}” → {link.normalized} {link.target ? `= ${link.target}` : "· unresolved"}
    </span>
  );
}

function duration(start: string | null, end: string | null): string {
  const a = parseTimestamp(start);
  const b = parseTimestamp(end);
  if (a === null || b === null || b < a) return "Invalid or missing";
  return minutes(minutesBetween(a, b));
}

export function RecordsPanel({ processed, encounter, onSelect, onOpenFinding, review, goTo }: Props) {
  const [query, setQuery] = useState("");
  const view = useMemo(() => encounterView(DATA, ANALYSIS, encounter), [encounter]);
  const listRef = useRef<HTMLUListElement>(null);

  // Keep the selected encounter visible inside the scrolling list, without moving the page.
  useEffect(() => {
    const list = listRef.current;
    const item = list?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!list || !item) return;
    const top = item.offsetTop - list.offsetTop;
    if (top < list.scrollTop || top + item.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = top - list.clientHeight / 2;
  }, [encounter, processed]);
  const rows = ENCOUNTER_ROWS.filter((r) => {
    const q = query.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
    return !q || r.id.toLowerCase().replace(/[^a-z0-9]/g, "").includes(q) || r.patientLabel.toLowerCase().replace(/[^a-z0-9]/g, "").includes(q);
  });
  const duplicates = FINDINGS.filter((f) => f.kind === "potential_duplicate_patient");

  if (!processed) {
    return (
      <EmptyState title="Records are not linked yet">
        <p>Run processing to normalize keys and link records across the four systems.</p>
        <button type="button" className="btn btn-primary" onClick={() => goTo("sources")}>
          Go to sources & processing
        </button>
      </EmptyState>
    );
  }

  return (
    <div className="panel-stack">
      <header className="panel-head">
        <p className="eyebrow">Linked records</p>
        <h1>Unified encounter view</h1>
        <p>One visit, every system, side by side, with exactly how each record was matched.</p>
      </header>

      <div className="records-layout">
        <div className="records-list">
          <label className="filters-search">
            <span>Find an encounter</span>
            <input type="search" value={query} placeholder="ENC-0011 or Patient 011" onChange={(e) => setQuery(e.target.value)} />
          </label>
          <label className="records-select">
            <span>Encounter</span>
            <select value={encounter} onChange={(e) => onSelect(e.target.value)}>
              {rows.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.id} · {r.patientLabel}
                  {r.findingCount ? ` · ${r.findingCount} findings` : ""}
                </option>
              ))}
            </select>
          </label>
          <ul className="records-items" aria-label="Encounters" ref={listRef}>
            {rows.map((r) => (
              <li key={r.id}>
                <button type="button" aria-current={r.id === encounter ? "true" : undefined} onClick={() => onSelect(r.id)}>
                  <span className="mono">{r.id}</span>
                  <span className="records-sub">{r.patientLabel}</span>
                  {r.findingCount ? <span className="records-count">{r.findingCount}</span> : null}
                </button>
              </li>
            ))}
            {!rows.length ? <li className="hint">No encounters match.</li> : null}
          </ul>
        </div>

        {view ? (
          <div className="records-detail">
            <section className="entity">
              <div className="entity-head">
                <h2 className="mono">{view.encounter.encounter_id}</h2>
                <span>{view.encounter.department}</span>
              </div>
              <dl className="kv kv-plain">
                <div className="kv-row">
                  <dt>Patient</dt>
                  <dd>
                    {view.patient ? `${view.patient.display_label} (${view.patient.patient_id})` : "Unresolved"}
                    <LinkNote link={view.patientLink} />
                  </dd>
                </div>
                <div className="kv-row">
                  <dt>Arrival → first service</dt>
                  <dd>
                    {sourceTime(view.encounter.arrival_at)} → {sourceTime(view.encounter.service_started_at, false)} · <strong>{duration(view.encounter.arrival_at, view.encounter.service_started_at)}</strong>
                  </dd>
                </div>
                {view.identityCandidates.length ? (
                  <div className="kv-row">
                    <dt>Identity candidates</dt>
                    <dd>
                      Shares an identity token with {view.identityCandidates.map((p) => p.patient_id).join(", ")}. <strong>Unresolved, not merged.</strong>
                    </dd>
                  </div>
                ) : null}
              </dl>
            </section>

            <section aria-labelledby="rec-lab">
              <h3 id="rec-lab" className="h-small">
                Laboratory ({view.labs.length})
              </h3>
              {view.labs.length ? (
                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th scope="col">Order</th>
                        <th scope="col">Test · status</th>
                        <th scope="col">Collected → released</th>
                        <th scope="col">Billing</th>
                        <th scope="col">How linked</th>
                      </tr>
                    </thead>
                    <tbody>
                      {view.labs.map(({ order, link }) => (
                        <tr key={order.lab_order_id}>
                          <td className="mono">{order.lab_order_id}</td>
                          <td>
                            {order.test_code} · {order.order_status}
                          </td>
                          <td>
                            {sourceTime(order.collected_at, false)} → {sourceTime(order.result_released_at, false)} · {duration(order.collected_at, order.result_released_at)}
                          </td>
                          <td>
                            {order.billing_policy}
                            {order.policy_ref ? <span className="mono"> ({order.policy_ref})</span> : null}
                          </td>
                          <td>
                            <LinkNote link={link} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="hint">No lab orders reference this encounter.</p>
              )}
            </section>

            <section aria-labelledby="rec-pha">
              <h3 id="rec-pha" className="h-small">
                Pharmacy ({view.dispenses.length})
              </h3>
              {view.dispenses.length ? (
                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th scope="col">Dispense</th>
                        <th scope="col">Item × qty · status</th>
                        <th scope="col">Dispensed</th>
                        <th scope="col">Billing</th>
                        <th scope="col">How linked</th>
                      </tr>
                    </thead>
                    <tbody>
                      {view.dispenses.map(({ dispense, link }) => (
                        <tr key={dispense.dispense_id}>
                          <td className="mono">{dispense.dispense_id}</td>
                          <td>
                            {dispense.item_code} × {dispense.quantity} · {dispense.dispense_status}
                          </td>
                          <td>{sourceTime(dispense.dispensed_at, false)}</td>
                          <td>
                            {dispense.billing_policy}
                            {dispense.policy_ref ? <span className="mono"> ({dispense.policy_ref})</span> : null}
                          </td>
                          <td>
                            <LinkNote link={link} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="hint">No dispensing records reference this encounter.</p>
              )}
            </section>

            <section aria-labelledby="rec-fin">
              <h3 id="rec-fin" className="h-small">
                Finance: {view.invoices.length} invoice{view.invoices.length === 1 ? "" : "s"}, {view.lines.length} line{view.lines.length === 1 ? "" : "s"}, {view.payments.length} payment{view.payments.length === 1 ? "" : "s"}
              </h3>
              {view.lines.length ? (
                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th scope="col">Line</th>
                        <th scope="col">Invoice</th>
                        <th scope="col">Service</th>
                        <th scope="col" className="num">
                          Amount
                        </th>
                        <th scope="col">How linked</th>
                      </tr>
                    </thead>
                    <tbody>
                      {view.lines.map(({ line, serviceLink, rawRows }) => (
                        <tr key={line.invoice_line_id}>
                          <td className="mono">
                            {line.invoice_line_id}
                            {rawRows > 1 ? <span className="pill pill-warn"> ×{rawRows} raw rows</span> : null}
                          </td>
                          <td className="mono">{line.invoice_id}</td>
                          <td>
                            {line.service_type} · {line.status}
                          </td>
                          <td className="num mono">{naira(line.amount_ngn)}</td>
                          <td>
                            <LinkNote link={serviceLink} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="callout-inline">No posted charge lines link to this encounter’s services.</p>
              )}
              {view.payments.length ? (
                <p className="footnote">
                  Payments on file: {view.payments.map(({ payment }) => `${payment.payment_id} ${naira(payment.amount_ngn)}`).join(", ")}. Shown for context only; not used to infer cash recovery.
                </p>
              ) : null}
            </section>

            <section aria-labelledby="rec-find">
              <h3 id="rec-find" className="h-small">
                Findings touching these records ({view.findings.length})
              </h3>
              {view.findings.length ? (
                <ul className="finding-chips">
                  {view.findings.map((f) => (
                    <li key={f.finding_id}>
                      <button type="button" onClick={() => onOpenFinding(f.finding_id)}>
                        <span className="mono">{f.finding_id}</span>
                        <CategoryTag category={f.category} />
                        <span>{KIND_LABEL[f.kind]}</span>
                        <StatusPill status={statusOf(review, f.finding_id)} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="hint">No findings. These records reconciled under the demo rules.</p>
              )}
              {view.findings.length > 1 ? <p className="footnote">Separate findings on one encounter are independent; co-occurrence does not imply cause.</p> : null}
            </section>
          </div>
        ) : (
          <EmptyState title="Select an encounter" />
        )}
      </div>

      <section aria-labelledby="dup-title" className="explainer">
        <h2 id="dup-title" className="h-small">
          Possible duplicate patients, left unresolved
        </h2>
        <ul className="finding-chips">
          {duplicates.map((f) => (
            <li key={f.finding_id}>
              <button type="button" onClick={() => onOpenFinding(f.finding_id)}>
                <span className="mono">{f.source_ids.join(" ↔ ")}</span>
                <StatusPill status={statusOf(review, f.finding_id)} />
              </button>
            </li>
          ))}
        </ul>
        <p className="footnote">Registry rows that share an identity token are review candidates. They stay as separate records unless a reviewer decides otherwise.</p>
      </section>
    </div>
  );
}
