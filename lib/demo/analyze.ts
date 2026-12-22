// Deterministic reconciliation, timing and data-quality rules.
// A line-for-line port of fixtures/case-study-v1/analyze.py; tests/analyze.test.ts
// checks the output against expected_results.json. Rule-based, no AI, no medical advice.

import { minutesBetween, normKey, parseTimestamp } from "./normalize";
import type {
  AnalysisResult,
  Dataset,
  DurationResult,
  Encounter,
  FinanceTally,
  Finding,
  FindingCategory,
  FindingKind,
  InvoiceLine,
  LabOrder,
  Patient,
  ServiceType,
} from "./types";

type Extra = Partial<Omit<Finding, "finding_id" | "kind" | "category" | "source_ids" | "reason" | "suggested_next_step" | "status">>;

type Service = {
  id: string;
  type: ServiceType;
  encounter_id: string | null;
  status: string;
  event_at: string | null;
  policy: string;
  policy_ref: string | null;
  expected_ngn: number;
  conflict?: boolean;
};

const emptyTally = (): FinanceTally => ({
  completed: 0,
  eligible: 0,
  exempt_or_deferred: 0,
  other_excluded: 0,
  missing_invoice_count: 0,
  missing_invoice_amount_ngn: 0,
  underbilled_count: 0,
  underbilled_difference_ngn: 0,
  overbilled_count: 0,
  overbilled_difference_ngn: 0,
  matched_count: 0,
});

export function serviceKey(type: string, ref: unknown): string {
  return `${type}|${normKey(ref)}`;
}

function roundTo2(value: number): number {
  return Math.round(value * 100) / 100;
}

function sameRow(a: InvoiceLine, b: InvoiceLine): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    if ((a as Record<string, unknown>)[k] !== (b as Record<string, unknown>)[k]) return false;
  }
  return true;
}

export function analyze(data: Readonly<Dataset>): AnalysisResult {
  const m = data.metadata;
  const h = data.registry;
  const l = data.laboratory;
  const p = data.pharmacy;
  const f = data.finance;
  const findings: Finding[] = [];

  const flag = (kind: FindingKind, category: FindingCategory, source_ids: string[], reason: string, suggested: string, extra: Extra = {}) => {
    findings.push({
      finding_id: `F-${String(findings.length + 1).padStart(3, "0")}`,
      kind,
      category,
      source_ids,
      reason,
      suggested_next_step: suggested,
      status: "OPEN",
      ...extra,
    });
  };

  const patientIndex = new Map<string, Patient>();
  for (const x of h.patients) patientIndex.set(normKey(x.patient_id), x);
  const enc = new Map<string, Encounter>();
  for (const x of h.encounters) enc.set(normKey(x.encounter_id), x);

  const identity = new Map<string, Patient[]>();
  for (const x of h.patients) {
    const group = identity.get(x.identity_token) ?? [];
    group.push(x);
    identity.set(x.identity_token, group);
    if (!x.registration_site_code) {
      flag("missing_registration_site", "data_quality", [x.patient_id], "Registration site missing.", "Verify source registry.");
    }
  }
  for (const [token, group] of identity) {
    if (group.length > 1) {
      flag(
        "potential_duplicate_patient",
        "data_quality",
        group.map((x) => x.patient_id),
        `Shared fictitious identity token ${token}; distinct source patient IDs.`,
        "Review identity evidence; do not merge automatically.",
      );
    }
  }
  for (const x of h.encounters) {
    if (!patientIndex.has(normKey(x.patient_ref))) {
      flag("unmatched_patient", "data_quality", [x.encounter_id, x.patient_ref], "Unknown patient reference.", "Verify source reference.");
    }
  }

  function duration<T>(
    records: readonly T[],
    idKey: keyof T & string,
    startKey: keyof T & string,
    endKey: keyof T & string,
    target: number,
    category: FindingCategory,
    delayKind: FindingKind,
    invalidKind: FindingKind,
  ): DurationResult {
    const valid: number[] = [];
    const delayed: string[] = [];
    const missing: string[] = [];
    for (const x of records) {
      const id = String(x[idKey]);
      const a = parseTimestamp(x[startKey]);
      const b = parseTimestamp(x[endKey]);
      if (a === null || b === null || b < a) {
        missing.push(id);
        flag(invalidKind, "data_quality", [id], `${startKey} / ${endKey} missing or invalid.`, "Verify original timestamps; exclude from duration metric.");
        continue;
      }
      const minutes = minutesBetween(a, b);
      valid.push(minutes);
      if (minutes > target) {
        delayed.push(id);
        flag(delayKind, category, [id], `${minutes} minutes exceeds fictional ${target}-minute target.`, "Review queue, staffing and handoff timestamps; investigate the cause.", {
          duration_minutes: minutes,
          target_minutes: target,
        });
      }
    }
    return {
      records_evaluated: records.length,
      valid_durations: valid.length,
      delayed_count: delayed.length,
      invalid_or_missing: missing.length,
      target_minutes: target,
      delayed_pct: valid.length ? roundTo2((100 * delayed.length) / valid.length) : null,
      delayed_ids: delayed,
      excluded_ids: missing,
    };
  }

  const labTimes = duration<LabOrder>(
    l.orders.filter((x) => x.order_status === "COMPLETED"),
    "lab_order_id",
    "collected_at",
    "result_released_at",
    m.lab_target_minutes,
    "operations",
    "lab_turnaround_delay",
    "invalid_lab_timestamp",
  );
  const encounterTimes = duration<Encounter>(
    h.encounters,
    "encounter_id",
    "arrival_at",
    "service_started_at",
    m.outpatient_wait_target_minutes,
    "operations",
    "outpatient_wait_delay",
    "invalid_encounter_timestamp",
  );

  const services = new Map<string, Service>();
  const addService = (type: ServiceType, id: string, encounterRef: string, status: string, eventAt: string | null, policy: string, policyRef: string | null, expected: number) => {
    const linked = enc.get(normKey(encounterRef));
    if (!linked) {
      flag("unmatched_service_encounter", "data_quality", [id, encounterRef], "Encounter reference does not resolve.", "Verify source key.");
    }
    services.set(serviceKey(type, id), {
      id,
      type,
      encounter_id: linked ? linked.encounter_id : null,
      status,
      event_at: eventAt,
      policy,
      policy_ref: policyRef,
      expected_ngn: expected,
    });
  };
  const tariff = (code: string): number => {
    const value = f.tariffs_ngn[code];
    if (typeof value !== "number") throw new Error(`No tariff for ${code}`);
    return value;
  };
  for (const x of l.orders) {
    addService("LAB", x.lab_order_id, x.encounter_ref, x.order_status, x.billing_event_at, x.billing_policy, x.policy_ref, tariff(x.test_code));
  }
  for (const x of p.dispenses) {
    addService("PHARMACY", x.dispense_id, x.encounter_ref, x.dispense_status, x.dispensed_at, x.billing_policy, x.policy_ref, tariff(x.item_code) * x.quantity);
  }

  const lines = new Map<string, InvoiceLine[]>();
  const seen = new Map<string, InvoiceLine>();
  let duplicateRows = 0;
  let orphanLines = 0;
  for (const row of f.invoice_lines) {
    const rid = row.invoice_line_id;
    const prior = seen.get(rid);
    if (prior) {
      if (!sameRow(row, prior)) throw new Error("Conflicting duplicate invoice-line IDs require manual review");
      duplicateRows += 1;
      flag("duplicate_invoice_export_row", "data_quality", [rid, row.invoice_id], "Exact repeated export row; counted only once.", "Verify source export; preserve raw rows.");
      continue;
    }
    seen.set(rid, row);
    if (row.status !== "POSTED") continue;
    const k = serviceKey(row.service_type, row.service_ref);
    const service = services.get(k);
    if (!service) {
      orphanLines += 1;
      flag(
        "unmatched_invoice_service",
        "data_quality",
        [rid, row.invoice_id, row.service_ref],
        "No matching lab order or dispense; excluded from reconciliation amount.",
        "Investigate unknown service reference.",
        { posted_amount_ngn: row.amount_ngn },
      );
      continue;
    }
    if (service.encounter_id === null || normKey(row.encounter_ref) !== normKey(service.encounter_id)) {
      flag("invoice_encounter_conflict", "data_quality", [rid, service.id], "Invoice and service encounter differ.", "Verify records; do not reconcile automatically.");
      // Exclude from numeric reconciliation rather than imply underbilling.
      service.conflict = true;
      continue;
    }
    const group = lines.get(k) ?? [];
    group.push(row);
    lines.set(k, group);
  }

  const byType = new Map<ServiceType, FinanceTally>();
  const asOf = parseTimestamp(m.as_of);
  if (asOf === null) throw new Error("metadata.as_of is not a valid timestamp");
  const graceMs = m.billing_grace_hours * 3_600_000;
  for (const [k, s] of services) {
    let z = byType.get(s.type);
    if (!z) {
      z = emptyTally();
      byType.set(s.type, z);
    }
    if (s.status !== "COMPLETED") continue;
    z.completed += 1;
    if (s.policy !== "STANDARD") {
      z.exempt_or_deferred += 1;
      continue;
    }
    const d = parseTimestamp(s.event_at);
    if (!s.encounter_id || s.conflict || d === null || asOf - d < graceMs) {
      z.other_excluded += 1;
      continue;
    }
    z.eligible += 1;
    const matched = lines.get(k) ?? [];
    const actual = matched.reduce((sum, v) => sum + v.amount_ngn, 0);
    const expected = s.expected_ngn;
    const refs = [s.id, s.encounter_id, ...matched.map((v) => v.invoice_line_id)];
    const extra: Extra = {
      expected_ngn: expected,
      posted_ngn: actual,
      signed_difference_ngn: expected - actual,
      service_type: s.type,
      service_id: s.id,
      encounter_id: s.encounter_id,
    };
    if (matched.length === 0) {
      z.missing_invoice_count += 1;
      z.missing_invoice_amount_ngn += expected;
      flag("missing_invoice", "finance", refs, "Completed eligible service has no matching posted charge after the fictional grace period.", "Verify charge, policy and external billing records before any correction.", extra);
    } else if (actual < expected) {
      z.underbilled_count += 1;
      z.underbilled_difference_ngn += expected - actual;
      flag("underbilled_service", "finance", refs, "Posted amounts below fictional expected tariff.", "Verify tariff, discounts and billing policy.", extra);
    } else if (actual > expected) {
      z.overbilled_count += 1;
      z.overbilled_difference_ngn += actual - expected;
      flag("overbilled_service", "finance", refs, "Posted amounts above fictional expected tariff.", "Review charge and authorization; do not offset against other patients.", extra);
    } else {
      z.matched_count += 1;
    }
  }

  const totalBase = emptyTally();
  for (const key of Object.keys(totalBase) as (keyof FinanceTally)[]) {
    totalBase[key] = [...byType.values()].reduce((sum, t) => sum + t[key], 0);
  }
  const total = { ...totalBase, positive_unreconciled_amount_ngn: totalBase.missing_invoice_amount_ngn + totalBase.underbilled_difference_ngn };

  const byKind: Partial<Record<FindingKind, number>> = {};
  for (const x of findings) {
    if (x.category === "data_quality") byKind[x.kind] = (byKind[x.kind] ?? 0) + 1;
  }

  return {
    dataset_id: m.dataset_id,
    synthetic: true,
    source_counts: {
      registry: h.patients.length + h.encounters.length,
      laboratory: l.orders.length,
      pharmacy: p.dispenses.length,
      finance: f.invoices.length + f.invoice_lines.length + f.payments.length,
    },
    patients_registry_rows: h.patients.length,
    encounters: h.encounters.length,
    lab_orders: l.orders.length,
    dispenses: p.dispenses.length,
    invoice_lines_raw: f.invoice_lines.length,
    invoice_lines_unique: seen.size,
    invoices: f.invoices.length,
    payments: f.payments.length,
    finance: {
      by_service_type: Object.fromEntries(byType) as Partial<Record<ServiceType, FinanceTally>>,
      total,
      duplicate_export_rows: duplicateRows,
      orphan_invoice_lines: orphanLines,
    },
    operations: { lab_turnaround: labTimes, outpatient_wait: encounterTimes },
    data_quality: { by_kind: byKind, finding_count: Object.values(byKind).reduce((a, b) => a + (b ?? 0), 0) },
    findings,
  };
}
