// The five processing stages shown in the demo. Every figure is computed from the
// synthetic extracts; nothing here is a canned number.

import { analyze, serviceKey } from "./analyze";
import { normKey, parseTimestamp } from "./normalize";
import type { AnalysisResult, Dataset } from "./types";
import type { SystemId } from "./records";

export type SourceSummary = {
  id: SystemId;
  label: string;
  kind: string;
  tables: { name: string; rows: number }[];
  rows: number;
};

export function sourceSummaries(data: Readonly<Dataset>): SourceSummary[] {
  const rows = (tables: { name: string; rows: number }[]) => tables.reduce((s, t) => s + t.rows, 0);
  const list: Omit<SourceSummary, "rows">[] = [
    { id: "registry", label: data.registry.source, kind: "Registry / encounter extract", tables: [{ name: "patients", rows: data.registry.patients.length }, { name: "encounters", rows: data.registry.encounters.length }] },
    { id: "laboratory", label: data.laboratory.source, kind: "Laboratory information extract", tables: [{ name: "orders", rows: data.laboratory.orders.length }] },
    { id: "pharmacy", label: data.pharmacy.source, kind: "Dispensing extract", tables: [{ name: "dispenses", rows: data.pharmacy.dispenses.length }] },
    {
      id: "finance",
      label: data.finance.source,
      kind: "Billing / payments extract",
      tables: [
        { name: "invoices", rows: data.finance.invoices.length },
        { name: "invoice_lines", rows: data.finance.invoice_lines.length },
        { name: "payments", rows: data.finance.payments.length },
      ],
    },
  ];
  return list.map((s) => ({ ...s, rows: rows(s.tables) }));
}

export type StageId = "load" | "profile" | "normalize" | "reconcile" | "publish";

export type Stage = { id: StageId; title: string; detail: string; facts: { label: string; value: string }[] };

export type PipelineRun = { stages: Stage[]; analysis: AnalysisResult };

function emptyValues(rows: readonly object[], ignore: string[] = []): number {
  let n = 0;
  for (const r of rows) for (const [k, v] of Object.entries(r)) if (!ignore.includes(k) && (v === null || v === "")) n += 1;
  return n;
}

export function runPipeline(data: Readonly<Dataset>): PipelineRun {
  const sources = sourceSummaries(data);
  const raw = sources.reduce((s, x) => s + x.rows, 0);

  // Profile: empty values (policy_ref is legitimately empty for STANDARD billing) and timestamp validity.
  const empties =
    emptyValues(data.registry.patients) +
    emptyValues(data.registry.encounters) +
    emptyValues(data.laboratory.orders, ["policy_ref"]) +
    emptyValues(data.pharmacy.dispenses, ["policy_ref"]);
  const stamps = [
    ...data.registry.encounters.flatMap((e) => [e.arrival_at, e.service_started_at]),
    ...data.laboratory.orders.flatMap((o) => [o.ordered_at, o.collected_at, o.result_released_at, o.billing_event_at]),
    ...data.pharmacy.dispenses.map((d) => d.dispensed_at),
  ].filter((v): v is string => v !== null);
  const parsed = stamps.filter((s) => parseTimestamp(s) !== null).length;
  const statuses = new Set([...data.laboratory.orders.map((o) => o.order_status), ...data.pharmacy.dispenses.map((d) => d.dispense_status)]);

  // Normalize: references whose exported text differs from the canonical identifier.
  const refs = [
    ...data.registry.encounters.map((e) => e.patient_ref),
    ...data.laboratory.orders.map((o) => o.encounter_ref),
    ...data.pharmacy.dispenses.map((d) => d.encounter_ref),
    ...data.finance.invoices.map((i) => i.encounter_ref),
    ...data.finance.invoice_lines.flatMap((l) => [l.encounter_ref, l.service_ref]),
    ...data.finance.payments.map((p) => p.invoice_ref),
  ];
  const canonical = /^[A-Z]+-\d+$/;
  const rewritten = refs.filter((r) => !canonical.test(r)).length;

  // Reconcile: exact normalized-key links between systems.
  const patients = new Set(data.registry.patients.map((p) => normKey(p.patient_id)));
  const encounters = new Set(data.registry.encounters.map((e) => normKey(e.encounter_id)));
  const services = new Set([
    ...data.laboratory.orders.map((o) => serviceKey("LAB", o.lab_order_id)),
    ...data.pharmacy.dispenses.map((d) => serviceKey("PHARMACY", d.dispense_id)),
  ]);
  const encLinked = data.registry.encounters.filter((e) => patients.has(normKey(e.patient_ref))).length;
  const svcRows = [...data.laboratory.orders, ...data.pharmacy.dispenses];
  const svcLinked = svcRows.filter((s) => encounters.has(normKey(s.encounter_ref))).length;
  const uniqueLines = [...new Map(data.finance.invoice_lines.map((l) => [l.invoice_line_id, l])).values()].filter((l) => l.status === "POSTED");
  const linesLinked = uniqueLines.filter((l) => services.has(serviceKey(l.service_type, l.service_ref))).length;
  const tokens = new Map<string, number>();
  data.registry.patients.forEach((p) => tokens.set(p.identity_token, (tokens.get(p.identity_token) ?? 0) + 1));
  const candidates = [...tokens.values()].filter((n) => n > 1).length;

  const analysis = analyze(data);
  const byCat = { finance: 0, operations: 0, data_quality: 0 };
  analysis.findings.forEach((f) => (byCat[f.category] += 1));

  const stages: Stage[] = [
    {
      id: "load",
      title: "Load source records",
      detail: "Read four source extracts. Originals are kept read-only.",
      facts: sources.map((s) => ({ label: s.label, value: `${s.rows} rows` })).concat([{ label: "Total raw records", value: String(raw) }]),
    },
    {
      id: "profile",
      title: "Profile data",
      detail: "Check fields, statuses and timestamps before any rule runs.",
      facts: [
        { label: "Empty values in registry, lab and pharmacy fields", value: String(empties) },
        { label: "Recorded timestamps parsed", value: `${parsed} of ${stamps.length}` },
        { label: "Service statuses seen", value: [...statuses].sort().join(", ") },
      ],
    },
    {
      id: "normalize",
      title: "Normalize keys and formats",
      detail: "Uppercase and strip separators so “ enc_0011 ” and “ENC-0011” resolve to ENC0011.",
      facts: [
        { label: "Cross-system references checked", value: String(refs.length) },
        { label: "References exported in a non-canonical form", value: String(rewritten) },
      ],
    },
    {
      id: "reconcile",
      title: "Reconcile and generate potential matches",
      detail: "Link records by exact normalized identifiers. Shared identity tokens become review candidates, not merges.",
      facts: [
        { label: "Encounters linked to a registry patient", value: `${encLinked} of ${data.registry.encounters.length}` },
        { label: "Lab orders and dispenses linked to an encounter", value: `${svcLinked} of ${svcRows.length}` },
        { label: "Unique posted invoice lines linked to a service", value: `${linesLinked} of ${uniqueLines.length}` },
        { label: "Potential duplicate patient candidates", value: String(candidates) },
      ],
    },
    {
      id: "publish",
      title: "Validate and publish findings",
      detail: "Apply the billing, timing and data-quality rules and attach source evidence to each finding.",
      facts: [
        { label: "Financial findings", value: String(byCat.finance) },
        { label: "Operations findings", value: String(byCat.operations) },
        { label: "Data-quality findings", value: String(byCat.data_quality) },
        { label: "Total findings", value: String(analysis.findings.length) },
      ],
    },
  ];

  return { stages, analysis };
}
