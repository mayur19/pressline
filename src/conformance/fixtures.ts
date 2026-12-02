// Loading and running the layout conformance fixtures in tests/layout.
// Expected answers were worked out from the rules in docs/SPEC.md and
// checked by hand; the engine must match them exactly.

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { MONO } from "../font/metrics.js";
import { LayoutError } from "../layout/errors.js";
import { breakGreedy } from "../layout/greedy.js";
import { compileHyphenator } from "../layout/hyphenate.js";
import { buildItems, defaultStyle } from "../layout/items.js";
import { paginateBlocks, splitParagraph, type Block } from "../layout/keep.js";
import { splitTable, type TableSplitInput } from "../layout/table.js";
import { breakTotalFit } from "../layout/totalfit.js";
import { isNotImplemented } from "../notimpl.js";

export const SUITES = ["greedy", "totalfit", "hyphenation", "table", "keep"] as const;
export type Suite = (typeof SUITES)[number];

export interface CaseResult {
  readonly id: string;
  readonly status: "pass" | "fail" | "blocked";
  /** Task id when blocked, a short diff when failed. */
  readonly detail: string;
}

export interface SuiteResult {
  readonly suite: Suite;
  readonly pass: number;
  readonly total: number;
  readonly cases: readonly CaseResult[];
}

type Json = Record<string, unknown>;

export async function loadSuite(dir: string, suite: Suite): Promise<Json[]> {
  const raw = JSON.parse(await readFile(join(dir, `${suite}.json`), "utf8")) as { kind: string; cases: Json[] };
  if (raw.kind !== suite || !Array.isArray(raw.cases)) {
    throw new Error(`${suite}.json: expected kind "${suite}" and a cases array`);
  }
  return raw.cases;
}

function lines(c: Json, breaker: "greedy" | "totalfit"): unknown {
  const style = defaultStyle(MONO, c.sizePt as number);
  const items = buildItems(c.text as string, style);
  const out = breaker === "greedy" ? breakGreedy(items, c.measurePt as number) : breakTotalFit(items, c.measurePt as number);
  return out.map((l) => l.text);
}

function hyphenation(c: Json): unknown {
  const h = compileHyphenator({
    patterns: c.patterns as string[],
    exceptions: c.exceptions as string[],
    leftMin: c.leftMin as number,
    rightMin: c.rightMin as number,
  });
  return (c.word as string)
    .split("-")
    .map((part) => {
      let s = "";
      let prev = 0;
      for (const p of h.points(part)) {
        s += part.slice(prev, p) + "-";
        prev = p;
      }
      return s + part.slice(prev);
    })
    .join("-");
}

function withErrors(fn: () => unknown): unknown {
  try {
    return fn();
  } catch (err) {
    if (err instanceof LayoutError) return { error: err.code };
    throw err;
  }
}

function keep(c: Json): unknown {
  const rules = { orphans: c.orphans as number, widows: c.widows as number };
  if (c.kind === "paragraph") {
    return withErrors(() => splitParagraph(c.lines as number, c.fitsOnPage as number, c.pageLines as number, rules));
  }
  return withErrors(() => ({ pages: paginateBlocks(c.blocks as Block[], c.firstPageLines as number, c.pageLines as number, rules) }));
}

function actual(suite: Suite, c: Json): unknown {
  switch (suite) {
    case "greedy": return lines(c, "greedy");
    case "totalfit": return lines(c, "totalfit");
    case "hyphenation": return hyphenation(c);
    case "table": return withErrors(() => ({ pages: splitTable(c.input as TableSplitInput) }));
    case "keep": return keep(c);
  }
}

/** Canonical JSON so key order never decides a comparison. */
export function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).join(",")}]`;
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o).sort().map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`).join(",")}}`;
  }
  return JSON.stringify(v);
}

export function runCase(suite: Suite, c: Json): CaseResult {
  const id = String(c.id);
  try {
    const got = canonical(actual(suite, c));
    const want = canonical(c.expect);
    if (got === want) return { id, status: "pass", detail: "" };
    return { id, status: "fail", detail: `want ${want.slice(0, 160)} got ${got.slice(0, 160)}` };
  } catch (err) {
    if (isNotImplemented(err)) return { id, status: "blocked", detail: err.task };
    return { id, status: "fail", detail: err instanceof Error ? err.message : String(err) };
  }
}

export async function runSuite(dir: string, suite: Suite): Promise<SuiteResult> {
  const cases = (await loadSuite(dir, suite)).map((c) => runCase(suite, c));
  return { suite, pass: cases.filter((r) => r.status === "pass").length, total: cases.length, cases };
}
