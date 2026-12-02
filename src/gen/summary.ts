// Ground truth for a generated batch: how many of each kind, how much
// table and prose material, and a SHA-256 over the exact NDJSON bytes.
// The renderer's page counts and the determinism runner both check
// against this file.

import { createHash, type Hash } from "node:crypto";
import { generateRecord, KINDS, type DocRecord, type Kind } from "./records.js";

export interface Summary {
  seed: number;
  from: number;
  count: number;
  kind: Kind | "mixed";
  byKind: Record<Kind, number>;
  transactions: number;
  coverages: number;
  clauses: number;
  catalogueItems: number;
  paragraphs: number;
  bytes: number;
  sha256: string;
}

export class Summariser {
  private readonly hash: Hash = createHash("sha256");
  private readonly s: Summary;

  constructor(seed: number, from: number, kind: Kind | "mixed") {
    this.s = {
      seed, from, count: 0, kind,
      byKind: Object.fromEntries(KINDS.map((k) => [k, 0])) as Record<Kind, number>,
      transactions: 0, coverages: 0, clauses: 0, catalogueItems: 0, paragraphs: 0, bytes: 0, sha256: "",
    };
  }

  add(rec: DocRecord, line: string): void {
    const s = this.s;
    s.count++;
    s.byKind[rec.kind]++;
    s.bytes += Buffer.byteLength(line);
    this.hash.update(line);
    switch (rec.kind) {
      case "statement":
        s.transactions += rec.transactions.length;
        s.paragraphs += rec.notices.length;
        break;
      case "letter":
        s.paragraphs += rec.paragraphs.length;
        break;
      case "policy":
        s.coverages += rec.coverages.length;
        s.clauses += rec.clauses.length;
        s.paragraphs += rec.clauses.reduce((n, c) => n + c.text.length, 0);
        break;
      case "catalogue":
        s.catalogueItems += rec.sections.reduce((n, sec) => n + sec.items.length, 0);
        s.paragraphs += rec.sections.length;
        break;
    }
  }

  finish(): Summary {
    return { ...this.s, byKind: { ...this.s.byKind }, sha256: this.hash.digest("hex") };
  }
}

/** Generate records [from, from+count) and feed each NDJSON line to `sink`. */
export function generateRange(seed: number, from: number, count: number, kind: Kind | "mixed", sink?: (line: string) => void): Summary {
  const sum = new Summariser(seed, from, kind);
  for (let i = from; i < from + count; i++) {
    const rec = generateRecord(seed, i, kind === "mixed" ? undefined : kind);
    const line = JSON.stringify(rec) + "\n";
    sum.add(rec, line);
    sink?.(line);
  }
  return sum.finish();
}
