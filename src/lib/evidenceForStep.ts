/**
 * Returns only the EvidenceMap keys relevant to the given appraisal step.
 *
 * Sending the full evidence map on every analyze call wastes tokens and dilutes
 * model attention. Each step only needs the domain keys it was designed to
 * evaluate. We always include `meta` (article identity) when present.
 */

import type { EvidenceMap, JournalClubStepId } from "./types";

type EvidenceSubset = Partial<EvidenceMap>;

const STEP_KEY_MAP: Record<JournalClubStepId, (keyof EvidenceMap)[]> = {
  "pico": ["meta", "pico"],
  "study-design": ["meta", "pico", "design"],
  "methods-bias": ["meta", "pico", "design", "methods"],
  "statistics": ["meta", "design", "methods", "statistics"],
  "precision-power": ["meta", "statistics", "power_precision", "results"],
  "results-believability": ["meta", "results", "statistics", "bias_and_limitations"],
  "external-validity": ["meta", "pico", "design", "results", "external_validity"],
  "future-directions": [
    "meta",
    "design",
    "methods",
    "statistics",
    "power_precision",
    "results",
    "bias_and_limitations",
  ],
  "discussion-questions": [
    "meta",
    "design",
    "methods",
    "statistics",
    "results",
    "external_validity",
    "bias_and_limitations",
  ],
};

/**
 * Returns a shallow copy of `map` containing only the keys relevant to
 * `stepId`. Keys whose value is `undefined` or `null` are omitted to minimise
 * token usage while still communicating "not available" via absence.
 */
export function getEvidenceSubset(
  stepId: JournalClubStepId,
  map: EvidenceMap
): EvidenceSubset {
  const keys = STEP_KEY_MAP[stepId] ?? (Object.keys(map) as (keyof EvidenceMap)[]);
  const subset: EvidenceSubset = {};

  for (const key of keys) {
    const value = map[key];
    if (value !== undefined && value !== null) {
      // Type assertion is safe: we're copying from EvidenceMap to Partial<EvidenceMap>
      (subset as Record<string, unknown>)[key] = value;
    }
  }

  return subset;
}
