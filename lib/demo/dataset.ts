// The synthetic case-study dataset used by the public demo.
//
// To replace it, drop new extracts with the same schema into
// fixtures/case-study-v1/data (or point these imports at a new folder).
// Raw records are frozen so no part of the app can change them.

import metadata from "@/fixtures/case-study-v1/data/metadata.json";
import registry from "@/fixtures/case-study-v1/data/hospital_registry.json";
import laboratory from "@/fixtures/case-study-v1/data/laboratory.json";
import pharmacy from "@/fixtures/case-study-v1/data/pharmacy.json";
import finance from "@/fixtures/case-study-v1/data/finance.json";
import type { Dataset } from "./types";

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value as Record<string, unknown>)) deepFreeze(child);
  }
  return value;
}

/** The name the demo hospital is shown under. */
export const DEMO_HOSPITAL = "Demo Hospital";

// Presentation labels only: patient display names drop the dataset's internal prefix.
// Identifiers, timestamps and amounts are untouched, so every calculation is unchanged.
const presented = {
  ...(registry as unknown as Dataset["registry"]),
  patients: (registry as unknown as Dataset["registry"]).patients.map((p) => ({
    ...p,
    display_label: p.display_label.replace(/^Synthetic\s+/i, ""),
  })),
};

export const DATASET: Readonly<Dataset> = deepFreeze({
  metadata,
  registry: presented,
  laboratory,
  pharmacy,
  finance,
} as unknown as Dataset);

/** A mutable deep copy, for tests that check the pipeline reacts to changed inputs. */
export function cloneDataset(source: Readonly<Dataset> = DATASET): Dataset {
  return JSON.parse(JSON.stringify(source)) as Dataset;
}
