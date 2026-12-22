import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { analyze } from "../lib/demo/analyze";
import { DATASET, cloneDataset } from "../lib/demo/dataset";
import { normKey, parseTimestamp } from "../lib/demo/normalize";
import type { AnalysisResult } from "../lib/demo/types";

const ROOT = join(__dirname, "..", "fixtures", "case-study-v1");
const expected = JSON.parse(readFileSync(join(ROOT, "expected_results.json"), "utf8")) as AnalysisResult;

test("output matches the reference expected_results.json exactly", () => {
  assert.deepStrictEqual(analyze(DATASET), expected);
});

test("runs are deterministic and never change the raw records", () => {
  const before = JSON.stringify(DATASET);
  assert.deepStrictEqual(analyze(DATASET), analyze(DATASET));
  assert.equal(JSON.stringify(DATASET), before);
  assert.ok(Object.isFrozen(DATASET.finance.invoice_lines[0]));
});

test("finance totals agree with the case study", () => {
  const r = analyze(DATASET);
  assert.equal(Object.values(r.source_counts).reduce((a, b) => a + b, 0), 512);
  const t = r.finance.total;
  assert.deepStrictEqual(t, {
    completed: 116,
    eligible: 108,
    exempt_or_deferred: 8,
    other_excluded: 0,
    missing_invoice_count: 10,
    missing_invoice_amount_ngn: 93000,
    underbilled_count: 5,
    underbilled_difference_ngn: 4000,
    overbilled_count: 2,
    overbilled_difference_ngn: 2500,
    matched_count: 91,
    positive_unreconciled_amount_ngn: 97000,
  });
  assert.equal(t.eligible, t.missing_invoice_count + t.underbilled_count + t.overbilled_count + t.matched_count);
});

test("a repeated export row counts once and a split invoice is summed", () => {
  const r = analyze(DATASET);
  assert.equal(r.finance.duplicate_export_rows, 1);
  assert.equal(r.invoice_lines_unique, r.invoice_lines_raw - 1);
  assert.ok(!r.findings.some((x) => x.category === "finance" && x.service_id === "LAB-0021"));
  const splitLines = DATASET.finance.invoice_lines.filter((x) => normKey(x.service_ref) === "LAB0021");
  assert.equal(new Set(splitLines.map((x) => x.invoice_line_id)).size, 2);
  assert.equal(splitLines.reduce((s, x) => s + x.amount_ngn, 0), DATASET.finance.tariffs_ngn["LAB-C"] ?? -1);
});

test("documented exception policies are never flagged as missing charges", () => {
  const r = analyze(DATASET);
  const exempt = new Set([
    ...DATASET.laboratory.orders.filter((x) => x.billing_policy !== "STANDARD").map((x) => x.lab_order_id),
    ...DATASET.pharmacy.dispenses.filter((x) => x.billing_policy !== "STANDARD").map((x) => x.dispense_id),
  ]);
  assert.equal(exempt.size, 8);
  for (const f of r.findings.filter((x) => x.category === "finance")) assert.ok(!exempt.has(f.service_id ?? ""));
});

test("the unmatched invoice line is reported separately, not in the unreconciled total", () => {
  const r = analyze(DATASET);
  const orphan = r.findings.filter((x) => x.kind === "unmatched_invoice_service");
  assert.equal(orphan.length, 1);
  assert.equal(orphan[0].posted_amount_ngn, 4500);
  assert.equal(r.finance.total.positive_unreconciled_amount_ngn, r.finance.total.missing_invoice_amount_ngn + r.finance.total.underbilled_difference_ngn);
});

test("invalid timings are excluded from denominators and flagged", () => {
  const r = analyze(DATASET);
  for (const [metric, invalidKind] of [
    [r.operations.lab_turnaround, "invalid_lab_timestamp"],
    [r.operations.outpatient_wait, "invalid_encounter_timestamp"],
  ] as const) {
    assert.equal(metric.valid_durations, metric.records_evaluated - metric.invalid_or_missing);
    for (const id of metric.excluded_ids) assert.ok(!metric.delayed_ids.includes(id));
    const flagged = r.findings.filter((x) => x.kind === invalidKind).map((x) => x.source_ids[0]);
    assert.deepStrictEqual(flagged, metric.excluded_ids);
  }
  assert.deepStrictEqual(
    [r.operations.lab_turnaround.valid_durations, r.operations.lab_turnaround.delayed_count, r.operations.outpatient_wait.valid_durations, r.operations.outpatient_wait.delayed_count],
    [70, 18, 78, 16],
  );
  assert.equal(r.data_quality.finding_count, 12);
});

test("finding counts by category", () => {
  const r = analyze(DATASET);
  const counts = { finance: 0, operations: 0, data_quality: 0 };
  for (const f of r.findings) counts[f.category] += 1;
  assert.deepStrictEqual(counts, { finance: 17, operations: 34, data_quality: 12 });
  assert.equal(new Set(r.findings.map((x) => x.finding_id)).size, 63);
});

test("ENC-0011 evidence and no automatic patient merge", () => {
  const r = analyze(DATASET);
  const lab = r.findings.find((x) => x.service_id === "LAB-0011");
  const dsp = r.findings.find((x) => x.service_id === "DSP-0011");
  assert.deepStrictEqual([lab?.expected_ngn, lab?.posted_ngn, lab?.signed_difference_ngn], [9500, 0, 9500]);
  assert.deepStrictEqual(lab?.source_ids, ["LAB-0011", "ENC-0011"]);
  assert.equal((lab?.expected_ngn ?? 0) + (dsp?.expected_ngn ?? 0), 21500);
  const wait = r.findings.find((x) => x.kind === "outpatient_wait_delay" && x.source_ids[0] === "ENC-0011");
  const tat = r.findings.find((x) => x.kind === "lab_turnaround_delay" && x.source_ids[0] === "LAB-0011");
  assert.equal(wait?.duration_minutes, 85);
  assert.equal(tat?.duration_minutes, 160);
  const candidate = r.findings.find((x) => x.kind === "potential_duplicate_patient");
  assert.deepStrictEqual(candidate?.source_ids, ["PAT-0003", "PAT-0073"]);
  assert.equal(r.patients_registry_rows, 75);
});

test("changing a valid input changes the metrics", () => {
  const data = cloneDataset();
  data.finance.invoice_lines.push({
    invoice_line_id: "LINE-REVIEW-TEST",
    invoice_id: "INV-0011",
    encounter_ref: "ENC-0011",
    service_type: "LAB",
    service_ref: " lab_0011 ",
    status: "POSTED",
    amount_ngn: 9500,
  });
  const r = analyze(data);
  assert.equal(r.finance.total.missing_invoice_count, 9);
  assert.equal(r.finance.total.positive_unreconciled_amount_ngn, 87500);
  assert.equal(analyze(DATASET).finance.total.positive_unreconciled_amount_ngn, 97000);
});

test("conflicting repeated invoice-line IDs fail safely", () => {
  const data = cloneDataset();
  data.finance.invoice_lines.push({ ...data.finance.invoice_lines[0], amount_ngn: 1 });
  assert.throws(() => analyze(data), /Conflicting duplicate/);
});

test("key and timestamp normalization", () => {
  assert.equal(normKey(" enc_0011 "), "ENC0011");
  assert.equal(normKey("ENC-0011"), "ENC0011");
  assert.equal(normKey(null), "");
  assert.equal(parseTimestamp("2026-12-01T11:50+01:00"), Date.UTC(2026, 11, 1, 10, 50));
  assert.equal(parseTimestamp(null), null);
  assert.equal(parseTimestamp("2026-02-30T10:00+01:00"), null);
  assert.equal(parseTimestamp("yesterday"), null);
});
