// Local review state for the demo. Review decisions are kept apart from the raw
// records and the computed analysis; they never touch any live system.

import type { Finding, FindingCategory } from "./types";

export type ReviewStatus = "open" | "assigned" | "verification_requested" | "reconciled" | "reviewed" | "match_rejected";

export const STATUS_LABEL: Record<ReviewStatus, string> = {
  open: "Open",
  assigned: "Assigned for review",
  verification_requested: "Verification requested",
  reconciled: "Confirmed as reconciled",
  reviewed: "Reviewed",
  match_rejected: "Proposed match rejected",
};

export type StatusGroup = "open" | "in_review" | "closed";

export function statusGroup(status: ReviewStatus): StatusGroup {
  if (status === "open") return "open";
  if (status === "assigned" || status === "verification_requested") return "in_review";
  return "closed";
}

export type ActionId = "assign" | "verify" | "reconcile" | "review" | "reject_match" | "reopen";

export type ReviewAction = { id: ActionId; label: string; to: ReviewStatus };

const REVIEWER: Record<FindingCategory, string> = {
  finance: "Finance reviewer",
  operations: "Operations manager",
  data_quality: "Health information manager",
};

export function reviewerFor(finding: Finding): string {
  return REVIEWER[finding.category];
}

export function actionsFor(finding: Finding, status: ReviewStatus): ReviewAction[] {
  if (statusGroup(status) === "closed") return [{ id: "reopen", label: "Reopen", to: "open" }];
  const list: ReviewAction[] = [];
  if (status !== "assigned") list.push({ id: "assign", label: "Assign for review", to: "assigned" });
  if (status !== "verification_requested") list.push({ id: "verify", label: "Request verification", to: "verification_requested" });
  if (finding.kind === "potential_duplicate_patient") list.push({ id: "reject_match", label: "Reject proposed match", to: "match_rejected" });
  else if (finding.category === "finance") list.push({ id: "reconcile", label: "Confirm as reconciled", to: "reconciled" });
  else list.push({ id: "review", label: "Mark as reviewed", to: "reviewed" });
  if (status !== "open") list.push({ id: "reopen", label: "Reopen", to: "open" });
  return list;
}

export type ActivityEntry = {
  id: number;
  at: string;
  findingId: string;
  action: string;
  from: ReviewStatus;
  to: ReviewStatus;
  assignee: string | null;
};

export type ReviewState = {
  statuses: Record<string, ReviewStatus>;
  assignees: Record<string, string>;
  activity: ActivityEntry[];
};

export const EMPTY_REVIEW: ReviewState = { statuses: {}, assignees: {}, activity: [] };

export function statusOf(state: ReviewState, findingId: string): ReviewStatus {
  return state.statuses[findingId] ?? "open";
}

export function applyAction(state: ReviewState, finding: Finding, action: ReviewAction, at: Date): ReviewState {
  const from = statusOf(state, finding.finding_id);
  const allowed = actionsFor(finding, from).some((a) => a.id === action.id);
  if (!allowed) return state;
  const assignees = { ...state.assignees };
  if (action.id === "assign") assignees[finding.finding_id] = reviewerFor(finding);
  if (action.id === "reopen") delete assignees[finding.finding_id];
  const entry: ActivityEntry = {
    id: (state.activity[0]?.id ?? 0) + 1,
    at: at.toISOString(),
    findingId: finding.finding_id,
    action: action.label,
    from,
    to: action.to,
    assignee: assignees[finding.finding_id] ?? null,
  };
  return {
    statuses: { ...state.statuses, [finding.finding_id]: action.to },
    assignees,
    activity: [entry, ...state.activity],
  };
}

export function summarize(state: ReviewState, findings: Finding[]): Record<StatusGroup, number> {
  const out: Record<StatusGroup, number> = { open: 0, in_review: 0, closed: 0 };
  for (const f of findings) out[statusGroup(statusOf(state, f.finding_id))] += 1;
  return out;
}

/** Accept only well-formed saved state; anything else falls back to a clean start. */
export function parseSavedReview(value: unknown, findingIds: Set<string>): ReviewState {
  if (!value || typeof value !== "object") return EMPTY_REVIEW;
  const v = value as Partial<ReviewState>;
  const valid = new Set<ReviewStatus>(Object.keys(STATUS_LABEL) as ReviewStatus[]);
  const statuses: Record<string, ReviewStatus> = {};
  for (const [k, s] of Object.entries(v.statuses ?? {})) if (findingIds.has(k) && valid.has(s as ReviewStatus)) statuses[k] = s as ReviewStatus;
  const assignees: Record<string, string> = {};
  for (const [k, a] of Object.entries(v.assignees ?? {})) if (findingIds.has(k) && typeof a === "string") assignees[k] = a;
  const activity = Array.isArray(v.activity)
    ? v.activity.filter((e): e is ActivityEntry => !!e && typeof e === "object" && findingIds.has((e as ActivityEntry).findingId) && typeof (e as ActivityEntry).at === "string").slice(0, 500)
    : [];
  return { statuses, assignees, activity };
}
