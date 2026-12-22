// Evidence and calculations behind each finding, derived from the raw records.

import { normKey } from "./normalize";
import { naira, minutes, sourceTime } from "./format";
import { resolve, type IndexedRecord, type RecordIndex } from "./records";
import type { Dataset, Finding } from "./types";

export type EvidenceItem = { raw: string; record: IndexedRecord | null };

export type CalcLine = { label: string; value: string; strong?: boolean };

export type Evidence = {
  items: EvidenceItem[];
  calculation: CalcLine[];
  note: string | null;
};

export function evidenceFor(data: Readonly<Dataset>, index: RecordIndex, finding: Finding): Evidence {
  const items = finding.source_ids.map((raw) => ({ raw, record: resolve(index, raw) }));
  const calculation: CalcLine[] = [];
  let note: string | null = null;
  const m = data.metadata;

  switch (finding.kind) {
    case "missing_invoice":
    case "underbilled_service":
    case "overbilled_service": {
      const service = finding.service_id ? resolve(index, finding.service_id) : null;
      const r = service?.record ?? {};
      const code = String(r["test_code"] ?? r["item_code"] ?? "");
      const qty = typeof r["quantity"] === "number" ? (r["quantity"] as number) : 1;
      const rate = data.finance.tariffs_ngn[code] ?? 0;
      calculation.push({ label: `Tariff ${code}`, value: naira(rate) });
      if (finding.service_type === "PHARMACY") calculation.push({ label: "Quantity dispensed", value: `× ${qty}` });
      calculation.push({ label: "Expected billable amount", value: naira(finding.expected_ngn ?? 0) });
      const lineIds = finding.source_ids.slice(2);
      calculation.push({
        label: lineIds.length ? `Posted invoice lines (${lineIds.join(", ")})` : "Posted invoice lines",
        value: lineIds.length ? naira(finding.posted_ngn ?? 0) : `${naira(0)}, none found`,
      });
      calculation.push({ label: "Difference (expected − posted)", value: naira(finding.signed_difference_ngn ?? 0), strong: true });
      note =
        finding.kind === "overbilled_service"
          ? "Above-expected differences are reported separately and are not offset against the unreconciled amount."
          : `Requires review. Eligible because the service is COMPLETED, billed under the STANDARD policy, linked to a valid encounter, and its billing event is more than ${m.billing_grace_hours} hours before the analysis cutoff. Not confirmed lost revenue.`;
      break;
    }
    case "lab_turnaround_delay":
    case "outpatient_wait_delay": {
      const hit = items[0]?.record?.record ?? {};
      const lab = finding.kind === "lab_turnaround_delay";
      calculation.push({ label: lab ? "Specimen collected" : "Patient arrived", value: sourceTime(String(hit[lab ? "collected_at" : "arrival_at"] ?? "")) });
      calculation.push({ label: lab ? "Result released" : "First service started", value: sourceTime(String(hit[lab ? "result_released_at" : "service_started_at"] ?? "")) });
      calculation.push({ label: "Duration", value: minutes(finding.duration_minutes ?? 0), strong: true });
      calculation.push({ label: "Operating target", value: minutes(finding.target_minutes ?? 0) });
      calculation.push({ label: "Over target by", value: minutes((finding.duration_minutes ?? 0) - (finding.target_minutes ?? 0)) });
      note = "Targets are set by each hospital, not clinical standards. A delay does not establish its cause.";
      break;
    }
    case "invalid_lab_timestamp":
    case "invalid_encounter_timestamp": {
      const hit = items[0]?.record?.record ?? {};
      const lab = finding.kind === "invalid_lab_timestamp";
      const startKey = lab ? "collected_at" : "arrival_at";
      const endKey = lab ? "result_released_at" : "service_started_at";
      calculation.push({ label: startKey, value: hit[startKey] ? String(hit[startKey]) : "Not recorded" });
      calculation.push({ label: endKey, value: hit[endKey] ? String(hit[endKey]) : "Not recorded" });
      calculation.push({ label: "Duration metric", value: "Excluded from denominator", strong: true });
      note = "Missing values, or an end time earlier than the start time, cannot produce a valid duration.";
      break;
    }
    case "potential_duplicate_patient": {
      const tokens = items.map((i) => String(i.record?.record["identity_token"] ?? "None"));
      calculation.push({ label: "Shared identity token", value: tokens[0] ?? "None" });
      calculation.push({ label: "Distinct source patient IDs", value: finding.source_ids.join(", ") });
      calculation.push({ label: "Automatic merge", value: "Not performed", strong: true });
      note = "These may or may not be the same person. Only an authorized reviewer can confirm or reject the match.";
      break;
    }
    case "duplicate_invoice_export_row": {
      const hit = items[0]?.record;
      calculation.push({ label: "Raw rows with this line ID", value: String(hit?.rawRows ?? 0) });
      calculation.push({ label: "Rows counted in reconciliation", value: "1", strong: true });
      note = "The rows are identical, so the line contributes once. All raw rows are kept.";
      break;
    }
    case "unmatched_invoice_service": {
      const ref = finding.source_ids[2] ?? "";
      calculation.push({ label: "Invoice service reference", value: `"${ref}" → ${normKey(ref)}` });
      calculation.push({ label: "Matching lab order or dispense", value: "None" });
      calculation.push({ label: "Posted amount (reported separately)", value: naira(finding.posted_amount_ngn ?? 0), strong: true });
      note = "Excluded from the unreconciled amount because it cannot be tied to a completed service.";
      break;
    }
    case "unmatched_service_encounter": {
      const ref = finding.source_ids[1] ?? "";
      calculation.push({ label: "Encounter reference", value: `"${ref}" → ${normKey(ref)}` });
      calculation.push({ label: "Registry encounter with this key", value: "None", strong: true });
      note = "The service stays unlinked and is excluded from charge reconciliation until the reference is verified.";
      break;
    }
    case "missing_registration_site": {
      calculation.push({ label: "registration_site_code", value: "Not recorded", strong: true });
      break;
    }
    case "unmatched_patient":
    case "invoice_encounter_conflict":
      break;
  }

  return { items, calculation, note };
}
