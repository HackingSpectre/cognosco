// Record index, reference resolution and the unified encounter view.
// Links are established only by exact normalized identifiers; shared identity
// tokens produce review candidates, never merges.

import { normKey } from "./normalize";
import { serviceKey } from "./analyze";
import type { AnalysisResult, Dataset, Dispense, Encounter, Finding, Invoice, InvoiceLine, LabOrder, Patient, Payment } from "./types";

export type SystemId = "registry" | "laboratory" | "pharmacy" | "finance";

export const SYSTEM_LABEL: Record<SystemId, string> = {
  registry: "Patient registry",
  laboratory: "Laboratory",
  pharmacy: "Pharmacy",
  finance: "Finance",
};

export type TableId = "patients" | "encounters" | "orders" | "dispenses" | "invoices" | "invoice_lines" | "payments";

export const TABLE_LABEL: Record<TableId, string> = {
  patients: "Patient registry row",
  encounters: "Encounter",
  orders: "Lab order",
  dispenses: "Dispensing record",
  invoices: "Invoice",
  invoice_lines: "Invoice line",
  payments: "Payment",
};

export type IndexedRecord = {
  key: string;
  id: string;
  system: SystemId;
  table: TableId;
  record: Readonly<Record<string, unknown>>;
  /** How many raw rows carry this identifier (more than 1 = repeated export row). */
  rawRows: number;
};

export type RecordIndex = Map<string, IndexedRecord>;

export function buildIndex(data: Readonly<Dataset>): RecordIndex {
  const index: RecordIndex = new Map();
  const add = (system: SystemId, table: TableId, id: string, record: object) => {
    const key = normKey(id);
    const prior = index.get(key);
    if (prior) {
      prior.rawRows += 1;
      return;
    }
    index.set(key, { key, id, system, table, record: record as Record<string, unknown>, rawRows: 1 });
  };
  data.registry.patients.forEach((r) => add("registry", "patients", r.patient_id, r));
  data.registry.encounters.forEach((r) => add("registry", "encounters", r.encounter_id, r));
  data.laboratory.orders.forEach((r) => add("laboratory", "orders", r.lab_order_id, r));
  data.pharmacy.dispenses.forEach((r) => add("pharmacy", "dispenses", r.dispense_id, r));
  data.finance.invoices.forEach((r) => add("finance", "invoices", r.invoice_id, r));
  data.finance.invoice_lines.forEach((r) => add("finance", "invoice_lines", r.invoice_line_id, r));
  data.finance.payments.forEach((r) => add("finance", "payments", r.payment_id, r));
  return index;
}

export function resolve(index: RecordIndex, raw: string): IndexedRecord | null {
  return index.get(normKey(raw)) ?? null;
}

export type Link = {
  /** Source field holding the reference, e.g. "laboratory.encounter_ref". */
  field: string;
  raw: string;
  normalized: string;
  target: string | null;
};

export function link(field: string, raw: string, target: string | null): Link {
  return { field, raw, normalized: normKey(raw), target };
}

export type EncounterView = {
  encounter: Encounter;
  patient: Patient | null;
  patientLink: Link;
  identityCandidates: Patient[];
  labs: { order: LabOrder; link: Link }[];
  dispenses: { dispense: Dispense; link: Link }[];
  invoices: { invoice: Invoice; link: Link }[];
  lines: { line: InvoiceLine; serviceLink: Link; rawRows: number }[];
  payments: { payment: Payment; link: Link }[];
  findings: Finding[];
};

export function findingsTouching(analysis: AnalysisResult, ids: Iterable<string>): Finding[] {
  const keys = new Set([...ids].map(normKey));
  return analysis.findings.filter((f) => f.source_ids.some((s) => keys.has(normKey(s))) || (f.encounter_id ? keys.has(normKey(f.encounter_id)) : false));
}

export function encounterView(data: Readonly<Dataset>, analysis: AnalysisResult, encounterId: string): EncounterView | null {
  const key = normKey(encounterId);
  const encounter = data.registry.encounters.find((e) => normKey(e.encounter_id) === key);
  if (!encounter) return null;
  const patient = data.registry.patients.find((p) => normKey(p.patient_id) === normKey(encounter.patient_ref)) ?? null;
  const identityCandidates = patient ? data.registry.patients.filter((p) => p.identity_token === patient.identity_token && p.patient_id !== patient.patient_id) : [];

  const labs = data.laboratory.orders
    .filter((o) => normKey(o.encounter_ref) === key)
    .map((order) => ({ order, link: link("laboratory.encounter_ref", order.encounter_ref, encounter.encounter_id) }));
  const dispenses = data.pharmacy.dispenses
    .filter((d) => normKey(d.encounter_ref) === key)
    .map((dispense) => ({ dispense, link: link("pharmacy.encounter_ref", dispense.encounter_ref, encounter.encounter_id) }));
  const invoices = data.finance.invoices
    .filter((i) => normKey(i.encounter_ref) === key)
    .map((invoice) => ({ invoice, link: link("finance.invoices.encounter_ref", invoice.encounter_ref, encounter.encounter_id) }));

  const serviceIds = new Map<string, string>();
  labs.forEach(({ order }) => serviceIds.set(serviceKey("LAB", order.lab_order_id), order.lab_order_id));
  dispenses.forEach(({ dispense }) => serviceIds.set(serviceKey("PHARMACY", dispense.dispense_id), dispense.dispense_id));
  const invoiceKeys = new Set(invoices.map(({ invoice }) => normKey(invoice.invoice_id)));

  const lineRows = new Map<string, { line: InvoiceLine; serviceLink: Link; rawRows: number }>();
  for (const line of data.finance.invoice_lines) {
    const byService = serviceIds.get(serviceKey(line.service_type, line.service_ref));
    if (!byService && normKey(line.encounter_ref) !== key && !invoiceKeys.has(normKey(line.invoice_id))) continue;
    const prior = lineRows.get(line.invoice_line_id);
    if (prior) {
      prior.rawRows += 1;
      continue;
    }
    lineRows.set(line.invoice_line_id, { line, serviceLink: link("finance.invoice_lines.service_ref", line.service_ref, byService ?? null), rawRows: 1 });
  }

  const payments = data.finance.payments
    .filter((p) => invoiceKeys.has(normKey(p.invoice_ref)))
    .map((payment) => {
      const target = invoices.find(({ invoice }) => normKey(invoice.invoice_id) === normKey(payment.invoice_ref));
      return { payment, link: link("finance.payments.invoice_ref", payment.invoice_ref, target?.invoice.invoice_id ?? null) };
    });

  const touched = [
    encounter.encounter_id,
    ...(patient ? [patient.patient_id] : []),
    ...labs.map(({ order }) => order.lab_order_id),
    ...dispenses.map(({ dispense }) => dispense.dispense_id),
    ...[...lineRows.keys()],
  ];

  return {
    encounter,
    patient,
    patientLink: link("registry.encounters.patient_ref", encounter.patient_ref, patient?.patient_id ?? null),
    identityCandidates,
    labs,
    dispenses,
    invoices,
    lines: [...lineRows.values()],
    payments,
    findings: findingsTouching(analysis, touched),
  };
}

/** The encounter a finding belongs to, when one can be resolved from its evidence. */
export function encounterFor(data: Readonly<Dataset>, index: RecordIndex, finding: Finding): string | null {
  if (finding.encounter_id) return finding.encounter_id;
  for (const id of finding.source_ids) {
    const hit = resolve(index, id);
    if (!hit) continue;
    if (hit.table === "encounters") return hit.id;
    const ref = hit.record["encounter_ref"];
    if (typeof ref === "string") {
      const e = resolve(index, ref);
      if (e?.table === "encounters") return e.id;
    }
    if (hit.table === "patients") {
      const e = data.registry.encounters.find((x) => normKey(x.patient_ref) === hit.key);
      if (e) return e.encounter_id;
    }
  }
  return null;
}
