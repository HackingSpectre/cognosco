// Derived, read-only demo model. Computed once from the frozen synthetic dataset.

import { DATASET } from "@/lib/demo/dataset";
import { runPipeline, sourceSummaries } from "@/lib/demo/pipeline";
import { buildIndex, encounterFor, findingsTouching, resolve, type SystemId } from "@/lib/demo/records";
import type { Finding } from "@/lib/demo/types";

export const DATA = DATASET;
export const SOURCES = sourceSummaries(DATASET);
export const RUN = runPipeline(DATASET);
export const ANALYSIS = RUN.analysis;
export const INDEX = buildIndex(DATASET);
export const FINDINGS: Finding[] = ANALYSIS.findings;
export const FINDING_BY_ID = new Map(FINDINGS.map((f) => [f.finding_id, f]));
export const FINDING_IDS = new Set(FINDINGS.map((f) => f.finding_id));
export const RAW_TOTAL = SOURCES.reduce((s, x) => s + x.rows, 0);

/** Source systems whose records are cited by each finding. */
export const FINDING_SYSTEMS = new Map<string, Set<SystemId>>(
  FINDINGS.map((f) => {
    const systems = new Set<SystemId>();
    for (const id of f.source_ids) {
      const hit = resolve(INDEX, id);
      if (hit) systems.add(hit.system);
    }
    return [f.finding_id, systems];
  }),
);

export const FINDING_ENCOUNTER = new Map<string, string | null>(FINDINGS.map((f) => [f.finding_id, encounterFor(DATASET, INDEX, f)]));

export const ENCOUNTER_ROWS = DATASET.registry.encounters.map((e) => {
  const patient = resolve(INDEX, e.patient_ref);
  const related = findingsTouching(ANALYSIS, [e.encounter_id]);
  const fromServices = FINDINGS.filter((f) => FINDING_ENCOUNTER.get(f.finding_id) === e.encounter_id);
  const ids = new Set([...related, ...fromServices].map((f) => f.finding_id));
  return {
    id: e.encounter_id,
    patientLabel: patient ? String(patient.record["display_label"]) : "Unresolved patient",
    date: e.arrival_at,
    findingCount: ids.size,
  };
});

export const GUIDE_ENCOUNTER = "ENC-0011";
export const GUIDE_FINDING = FINDINGS.find((f) => f.kind === "missing_invoice" && f.service_id === "LAB-0011")?.finding_id ?? FINDINGS[0]?.finding_id ?? "";
