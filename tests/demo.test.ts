import { test } from "node:test";
import assert from "node:assert/strict";
import { analyze } from "../lib/demo/analyze";
import { answer } from "../lib/demo/ask";
import { DATASET } from "../lib/demo/dataset";
import { evidenceFor } from "../lib/demo/evidence";
import { naira } from "../lib/demo/format";
import { runPipeline, sourceSummaries } from "../lib/demo/pipeline";
import { buildIndex, encounterFor, encounterView } from "../lib/demo/records";
import { actionsFor, applyAction, EMPTY_REVIEW, parseSavedReview, statusOf, summarize } from "../lib/demo/review";

const analysis = analyze(DATASET);
const index = buildIndex(DATASET);
const ctx = { data: DATASET, analysis, index };
const byService = (id: string) => analysis.findings.find((f) => f.service_id === id)!;

test("source summaries and pipeline stages agree with the analysis", () => {
  const sources = sourceSummaries(DATASET);
  assert.deepStrictEqual(
    sources.map((s) => s.rows),
    [155, 80, 48, 229],
  );
  const run = runPipeline(DATASET);
  assert.deepStrictEqual(run.analysis, analysis);
  const fact = (stage: string, label: string) => run.stages.find((s) => s.id === stage)?.facts.find((f) => f.label === label)?.value;
  assert.equal(fact("load", "Total raw records"), "512");
  assert.equal(fact("publish", "Total findings"), "63");
  assert.equal(fact("publish", "Financial findings"), "17");
  assert.equal(fact("reconcile", "Potential duplicate patient candidates"), "3");
});

test("ENC-0011 unified view links lab and pharmacy and shows no charge lines", () => {
  const view = encounterView(DATASET, analysis, "enc_0011")!;
  assert.equal(view.encounter.encounter_id, "ENC-0011");
  assert.equal(view.patient?.patient_id, "PAT-0011");
  assert.deepStrictEqual(view.labs.map((l) => l.order.lab_order_id), ["LAB-0011"]);
  assert.deepStrictEqual(view.dispenses.map((d) => d.dispense.dispense_id), ["DSP-0011"]);
  assert.equal(view.dispenses[0].link.raw, " enc_0011 ");
  assert.equal(view.dispenses[0].link.normalized, "ENC0011");
  assert.equal(view.lines.length, 0);
  const kinds = view.findings.map((f) => f.kind).sort();
  assert.deepStrictEqual(kinds, ["lab_turnaround_delay", "missing_invoice", "missing_invoice", "outpatient_wait_delay"]);
});

test("evidence shows the arithmetic behind a missing charge", () => {
  const f = byService("LAB-0011");
  const ev = evidenceFor(DATASET, index, f);
  assert.ok(ev.items.every((i) => i.record !== null));
  const diff = ev.calculation.find((c) => c.strong);
  assert.equal(diff?.value, naira(9500));
  assert.equal(encounterFor(DATASET, index, f), "ENC-0011");
});

test("every finding resolves at least one source record and an explanation", () => {
  for (const f of analysis.findings) {
    const ev = evidenceFor(DATASET, index, f);
    assert.ok(ev.items.some((i) => i.record), `${f.finding_id} has no resolvable evidence`);
  }
});

test("review actions update status, assignee and the activity log", () => {
  const f = byService("LAB-0011");
  const assign = actionsFor(f, "open").find((a) => a.id === "assign")!;
  const s1 = applyAction(EMPTY_REVIEW, f, assign, new Date("2026-12-22T10:00:00Z"));
  assert.equal(statusOf(s1, f.finding_id), "assigned");
  assert.equal(s1.assignees[f.finding_id], "Finance reviewer");
  assert.equal(s1.activity.length, 1);
  assert.equal(s1.activity[0].at, "2026-12-22T10:00:00.000Z");
  const reconcile = actionsFor(f, "assigned").find((a) => a.id === "reconcile")!;
  const s2 = applyAction(s1, f, reconcile, new Date());
  assert.deepStrictEqual(summarize(s2, analysis.findings), { open: 62, in_review: 0, closed: 1 });
  // A disallowed action is ignored.
  assert.equal(applyAction(s2, f, assign, new Date()), s2);
  // The original analysis is untouched.
  assert.equal(analysis.findings.find((x) => x.finding_id === f.finding_id)?.status, "OPEN");
});

test("duplicate-patient findings offer 'Reject proposed match', never a merge", () => {
  const dup = analysis.findings.find((f) => f.kind === "potential_duplicate_patient")!;
  const ids = actionsFor(dup, "open").map((a) => a.id);
  assert.ok(ids.includes("reject_match"));
  assert.ok(!ids.includes("reconcile"));
});

test("saved review state is sanitized", () => {
  const ids = new Set(analysis.findings.map((f) => f.finding_id));
  const parsed = parseSavedReview({ statuses: { "F-001": "assigned", "F-999": "assigned", "F-002": "hacked" }, activity: [{ findingId: "F-999", at: "x" }] }, ids);
  assert.deepStrictEqual(parsed.statuses, { "F-001": "assigned" });
  assert.equal(parsed.activity.length, 0);
  assert.deepStrictEqual(parseSavedReview("garbage", ids), EMPTY_REVIEW);
});

test("the simulated assistant answers from the data and declines unsupported questions", () => {
  const amount = answer("How is the unreconciled amount calculated?", ctx, EMPTY_REVIEW);
  assert.match(amount.text[0], /₦97,000 = ₦93,000/);
  const tat = answer("Which results exceeded the demo turnaround target?", ctx, EMPTY_REVIEW);
  assert.equal(tat.findingIds.length, 18);
  const why = answer("Why was ENC-0011 flagged?", ctx, EMPTY_REVIEW);
  assert.equal(why.findingIds.length, 4);
  const labs = answer("Which completed tests are awaiting invoice reconciliation?", ctx, EMPTY_REVIEW);
  assert.ok(labs.findingIds.length > 0);
  assert.ok(labs.findingIds.every((id) => analysis.findings.find((f) => f.finding_id === id)?.service_type === "LAB"));
  const unknown = answer("What is the weather?", ctx, EMPTY_REVIEW);
  assert.equal(unknown.unsupported, true);
  const missing = answer("Why was ENC-9999 flagged?", ctx, EMPTY_REVIEW);
  assert.match(missing.text[0], /No record/);
});
