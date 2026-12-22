// Display helpers. Deterministic (no locale or timezone dependence) so server and
// browser render identical text.

import type { FindingCategory, FindingKind } from "./types";

export function naira(value: number): string {
  const sign = value < 0 ? "−" : "";
  const digits = Math.round(Math.abs(value)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${sign}₦${digits}`;
}

export function count(value: number): string {
  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function percent(numerator: number, denominator: number): string {
  if (!denominator) return "n/a";
  return `${(Math.round((10000 * numerator) / denominator) / 100).toFixed(2)}%`;
}

/** Finding reasons for display: the engine's wording, minus internal dataset qualifiers. */
export function reasonText(finding: { reason: string }): string {
  return finding.reason.replace(/\bfictional\s+/gi, "").replace(/\bfictitious\s+/gi, "");
}

export function minutes(value: number): string {
  return `${value} min`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-01T11:50+01:00" -> "1 Dec 2026, 11:50" (shown in the source's own offset). */
export function sourceTime(value: string | null | undefined, withDate = true): string {
  if (!value) return "Not recorded";
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}:\d{2})/.exec(value);
  if (!m) return value;
  return withDate ? `${+m[3]} ${MONTHS[+m[2] - 1]} ${m[1]}, ${m[4]}` : m[4];
}

export function sourceDate(value: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return m ? `${+m[3]} ${MONTHS[+m[2] - 1]} ${m[1]}` : value;
}

export const CATEGORY_LABEL: Record<FindingCategory, string> = {
  finance: "Financial",
  operations: "Operations",
  data_quality: "Data quality",
};

export const KIND_LABEL: Record<FindingKind, string> = {
  missing_invoice: "No posted charge",
  underbilled_service: "Charge below expected",
  overbilled_service: "Charge above expected",
  lab_turnaround_delay: "Lab turnaround over target",
  outpatient_wait_delay: "Outpatient wait over target",
  missing_registration_site: "Missing registration site",
  potential_duplicate_patient: "Potential duplicate patient",
  unmatched_patient: "Unmatched patient reference",
  invalid_lab_timestamp: "Invalid lab timestamps",
  invalid_encounter_timestamp: "Invalid encounter timestamps",
  unmatched_service_encounter: "Unmatched encounter reference",
  duplicate_invoice_export_row: "Repeated invoice export row",
  unmatched_invoice_service: "Unmatched invoice service",
  invoice_encounter_conflict: "Invoice and service encounter differ",
};
