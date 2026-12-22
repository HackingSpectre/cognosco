// Types and constants shared by the demo shell and its panels.

export type TabId = "overview" | "sources" | "findings" | "records" | "ask" | "activity";

export type Journey = { viewedFindings: boolean; viewedRecord: boolean; openedEvidence: boolean };

/** Number of processing stages; the pipeline is complete when the stage index reaches it. */
export const STAGE_COUNT = 5;
