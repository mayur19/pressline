// The batch engine: read records, render them on a pool of workers, write
// print files in input order no matter how many workers ran. The output
// for a batch must not depend on worker count, timing, time zone or
// locale (SPEC §10).

import { notImplemented } from "../notimpl.js";

export interface BatchOptions {
  readonly template: string;
  readonly input: string;
  readonly outDir: string;
  readonly workers: number;
  /** Documents per output bundle (one PDF per bundle). */
  readonly bundleSize: number;
  /** Resume from the last checkpoint after a crash instead of starting over. */
  readonly resume: boolean;
}

export interface BatchReport {
  readonly documents: number;
  readonly pages: number;
  readonly bundles: readonly { readonly file: string; readonly sha256: string }[];
  readonly elapsedMs: number;
}

export async function runBatch(opts: BatchOptions): Promise<BatchReport> {
  if (opts.resume) {
    return notImplemented("PL-1108", "checkpointed resume after a crash");
  }
  return notImplemented("PL-1101", "worker-pool batch engine with ordered output");
}
