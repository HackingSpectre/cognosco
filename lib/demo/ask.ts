// A simulated, rule-based assistant. It answers a small set of questions directly
// from the synthetic dataset and the current review state. No AI model is used.

import { CATEGORY_LABEL, KIND_LABEL, minutes, naira, percent, reasonText } from "./format";
import { encounterView, findingsTouching, resolve, TABLE_LABEL, type RecordIndex } from "./records";
import { STATUS_LABEL, statusGroup, statusOf, type ReviewState } from "./review";
import type { AnalysisResult, Dataset } from "./types";

export type Answer = { text: string[]; findingIds: string[]; unsupported?: boolean };

export function suggestedQuestions(analysis: AnalysisResult): string[] {
  return [
    "Which completed tests are awaiting invoice reconciliation?",
    "Which results exceeded the demo turnaround target?",
    "Which outpatient waits exceeded the target?",
    `How is the ${naira(analysis.finance.total.positive_unreconciled_amount_ngn)} unreconciled amount calculated?`,
    "Which patient records might be duplicates?",
    "Why was ENC-0011 flagged?",
  ];
}

const ID_PATTERN = /\b(pat|enc|lab|dsp|inv|line|pay)[\s_-]*\d{1,5}\b/i;

export type AskContext = { data: Readonly<Dataset>; analysis: AnalysisResult; index: RecordIndex };

export function answer(question: string, { data, analysis, index }: AskContext, review: ReviewState): Answer {
  const graceHours = data.metadata.billing_grace_hours;
  const q = question.trim().toLowerCase();
  if (!q) return { text: ["Type a question, or choose one of the examples."], findingIds: [] };
  const openCount = (ids: string[]) => ids.filter((id) => statusGroup(statusOf(review, id)) !== "closed").length;

  const idMatch = ID_PATTERN.exec(question);
  if (idMatch) {
    const hit = resolve(index, idMatch[0]);
    if (!hit) return { text: [`No record with the identifier ${idMatch[0].trim()} exists in the dataset.`], findingIds: [] };
    // An encounter's findings include those on its linked lab orders, dispenses and charges.
    const related = hit.table === "encounters" ? (encounterView(data, analysis, hit.id)?.findings ?? []) : findingsTouching(analysis, [hit.id]);
    if (!related.length) return { text: [`${hit.id} (${TABLE_LABEL[hit.table].toLowerCase()}) is not part of any finding. Its records reconciled under the demo rules.`], findingIds: [] };
    return {
      text: [
        `${hit.id} appears in ${related.length} finding${related.length === 1 ? "" : "s"}:`,
        ...related.map((f) => `${f.finding_id} · ${KIND_LABEL[f.kind]}: ${reasonText(f)} Status: ${STATUS_LABEL[statusOf(review, f.finding_id)]}.`),
        "Separate findings on the same encounter are independent; one does not imply the other caused it.",
      ],
      findingIds: related.map((f) => f.finding_id),
    };
  }

  if (/duplicate|same (person|patient)|identity|merge/.test(q)) {
    const list = analysis.findings.filter((f) => f.kind === "potential_duplicate_patient");
    return {
      text: [
        `${list.length} pairs of registry rows share an identity token but have different patient IDs:`,
        ...list.map((f) => `${f.finding_id}: ${f.source_ids.join(" and ")}, ${STATUS_LABEL[statusOf(review, f.finding_id)]}.`),
        "None were merged. A reviewer decides whether each pair is the same person.",
      ],
      findingIds: list.map((f) => f.finding_id),
    };
  }

  if (/\bhow\b|calculat|total|amount|97/.test(q) && /unreconciled amount|amount|total|calculat/.test(q)) {
    const t = analysis.finance.total;
    return {
      text: [
        `${naira(t.positive_unreconciled_amount_ngn)} = ${naira(t.missing_invoice_amount_ngn)} for ${t.missing_invoice_count} eligible completed services with no posted charge + ${naira(t.underbilled_difference_ngn)} across ${t.underbilled_count} services charged below the tariff.`,
        `Eligible means COMPLETED, STANDARD billing policy, linked to a valid encounter and past the ${graceHours}-hour grace period at the analysis cutoff: ${t.eligible} of ${t.completed} completed services. ${t.exempt_or_deferred} with documented exception policies are excluded.`,
        `${naira(t.overbilled_difference_ngn)} above expected (${t.overbilled_count} services) is reported separately and not offset. It requires review; it is not confirmed lost revenue.`,
      ],
      findingIds: analysis.findings.filter((f) => f.kind === "missing_invoice" || f.kind === "underbilled_service").map((f) => f.finding_id),
    };
  }

  if (/turnaround|lab result|results? exceed|exceeded the demo/.test(q)) {
    const m = analysis.operations.lab_turnaround;
    const list = analysis.findings.filter((f) => f.kind === "lab_turnaround_delay");
    return {
      text: [
        `${m.delayed_count} of ${m.valid_durations} completed lab results with valid timestamps (${percent(m.delayed_count, m.valid_durations)}) took longer than the ${minutes(m.target_minutes)} target, measured from specimen collection to result release.`,
        `${m.invalid_or_missing} completed orders were excluded for missing or invalid timestamps (${m.excluded_ids.join(", ")}). ${openCount(list.map((f) => f.finding_id))} of these findings are still open or in review.`,
      ],
      findingIds: list.map((f) => f.finding_id),
    };
  }

  if (/\bwait(s|ing)?\b|outpatient|arrival/.test(q)) {
    const m = analysis.operations.outpatient_wait;
    const list = analysis.findings.filter((f) => f.kind === "outpatient_wait_delay");
    return {
      text: [
        `${m.delayed_count} of ${m.valid_durations} encounters with valid timestamps (${percent(m.delayed_count, m.valid_durations)}) waited longer than the ${minutes(m.target_minutes)} target from arrival to first service.`,
        `${m.invalid_or_missing} encounters were excluded for missing or invalid timestamps (${m.excluded_ids.join(", ")}).`,
      ],
      findingIds: list.map((f) => f.finding_id),
    };
  }

  if (/invoice|reconcil|charge|bill|awaiting/.test(q)) {
    const lab = /test|lab/.test(q);
    const list = analysis.findings.filter((f) => f.category === "finance" && (!lab || f.service_type === "LAB"));
    const pending = list.filter((f) => statusGroup(statusOf(review, f.finding_id)) !== "closed");
    return {
      text: [
        `${pending.length} ${lab ? "completed lab tests" : "completed services"} are awaiting invoice reconciliation (${list.length} flagged in total):`,
        ...pending.map((f) => `${f.service_id} on ${f.encounter_id}, ${KIND_LABEL[f.kind]}: expected ${naira(f.expected_ngn ?? 0)}, posted ${naira(f.posted_ngn ?? 0)}.`),
      ],
      findingIds: pending.map((f) => f.finding_id),
    };
  }

  if (/data.quality|missing|invalid|unmatched/.test(q)) {
    const list = analysis.findings.filter((f) => f.category === "data_quality");
    const kinds = Object.entries(analysis.data_quality.by_kind).map(([k, n]) => `${KIND_LABEL[k as keyof typeof KIND_LABEL]}: ${n}`);
    return { text: [`${list.length} ${CATEGORY_LABEL.data_quality.toLowerCase()} findings.`, ...kinds], findingIds: list.map((f) => f.finding_id) };
  }

  return {
    text: [
      "That question isn't supported yet. It answers a fixed set of questions about charge reconciliation, lab turnaround, outpatient waits, duplicate patient records and why a specific record (for example ENC-0011) was flagged.",
    ],
    findingIds: [],
    unsupported: true,
  };
}
