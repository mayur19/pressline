// Total-fit paragraph breaking: choose all the breaks of a paragraph at
// once so the sum of line demerits is smallest. The scoring rules
// (adjustment ratio, badness, fitness classes, demerits, tie-break) are
// fixed in docs/SPEC.md §5.3 and the conformance fixtures in
// tests/layout/totalfit.json were computed from them.

import { notImplemented } from "../notimpl.js";
import type { Item, Line } from "./items.js";

export interface TotalFitOptions {
  /** Added to every line's badness before squaring (SPEC default 10). */
  readonly linePenalty: number;
  /** Extra demerits for two flagged (hyphen) breaks in a row (SPEC default 3000). */
  readonly doubleHyphenDemerits: number;
  /** Extra demerits when adjacent lines are more than one fitness class apart (SPEC default 100). */
  readonly fitnessDemerits: number;
  /** Largest badness a line may have before it is infeasible (SPEC default 10000). */
  readonly tolerance: number;
  /** Lines to add (+) or remove (-) from the optimum, SPEC §5.3.6. */
  readonly looseness: number;
}

export const DEFAULT_TOTAL_FIT: TotalFitOptions = Object.freeze({
  linePenalty: 10,
  doubleHyphenDemerits: 3000,
  fitnessDemerits: 100,
  tolerance: 10000,
  looseness: 0,
});

export interface BrokenLine extends Line {
  /** Adjustment ratio: how far the line's glue was stretched (+) or shrunk (-). */
  readonly ratio: number;
}

export function breakTotalFit(_items: readonly Item[], _measurePt: number | readonly number[], _opts: TotalFitOptions = DEFAULT_TOTAL_FIT): BrokenLine[] {
  return notImplemented("PL-503", "total-fit paragraph breaking");
}
