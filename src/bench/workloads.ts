// What each budget actually runs. A workload returns its measurement and
// whether it ran at full scale. Workloads for engine parts that do not
// exist yet throw NotImplementedError, which the harness reports as
// blocked with the budget's task.

import { generateRange } from "../gen/summary.js";
import { PROFILES } from "../gen/records.js";
import { notImplemented } from "../notimpl.js";

export type Scale = "dev" | "full";

export interface Measurement {
  readonly value: number;
  readonly fullScale: boolean;
  readonly note: string;
}

type Workload = (scale: Scale) => Promise<Measurement>;

/** B10: generation time for the full profile. At dev scale it runs 1% and projects. */
const generation: Workload = async (scale) => {
  const full = PROFILES.full!.count;
  const count = scale === "full" ? full : full / 100;
  const started = performance.now();
  generateRange(1, 0, count, "mixed", () => {});
  const seconds = (performance.now() - started) / 1000;
  const projected = (seconds * full) / count;
  return {
    value: Math.round(projected * 10) / 10,
    fullScale: scale === "full",
    note: scale === "full" ? `${count} records, one thread (parallel generation is PL-1409)` : `${count} records in ${seconds.toFixed(2)} s, projected to ${full}`,
  };
};

const blocked = (task: string, what: string): Workload => async () => notImplemented(task, what);

export const WORKLOADS: Readonly<Record<string, Workload>> = {
  B01: blocked("PL-901", "template rendering pipeline"),
  B02: blocked("PL-901", "template rendering pipeline"),
  B03: blocked("PL-901", "template rendering pipeline"),
  B04: blocked("PL-803", "table splitting"),
  B05: blocked("PL-707", "multi-column flow"),
  B06: blocked("PL-1101", "batch engine"),
  B07: blocked("PL-1101", "batch engine"),
  B08: blocked("PL-102", "template parser"),
  B09: blocked("PL-503", "total-fit paragraph breaking"),
  B10: generation,
  B11: blocked("PL-1301", "designer canvas"),
  B12: blocked("PL-310", "font subsetting"),
};
