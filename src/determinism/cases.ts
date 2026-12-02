// Byte-identical output checks (SPEC §10). The same inputs must give the
// same bytes on every run, in every time zone and locale, for any number
// of workers, and after a crash and resume. Checks that need parts of the
// engine that do not exist yet report the task that blocks them.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { generateRange } from "../gen/summary.js";
import { runBatch } from "../batch/pool.js";
import { openStreamingWriter } from "../pdf/writer.js";
import { renderRecord } from "../render/pipeline.js";
import { parseTemplate } from "../template/parse.js";
import { plainSetDigest } from "./plainset.js";

export interface Check {
  readonly id: string;
  readonly title: string;
  run(): Promise<string | null>; // null = pass, otherwise the reason it failed
}

function sliceDigest(seed: number, from: number, count: number): string {
  const h = createHash("sha256");
  generateRange(seed, from, count, "mixed", (line) => h.update(line));
  return h.digest("hex");
}

export const CHECKS: readonly Check[] = [
  {
    id: "D01",
    title: "generator: two runs of 2,000 records give identical bytes",
    async run() {
      const a = generateRange(11, 0, 2000, "mixed").sha256;
      const b = generateRange(11, 0, 2000, "mixed").sha256;
      return a === b ? null : `run 1 ${a} != run 2 ${b}`;
    },
  },
  {
    id: "D02",
    title: "generator: records 1000-1999 made on their own match the same slice of a full run",
    async run() {
      const h = createHash("sha256");
      let i = 0;
      generateRange(11, 0, 3000, "mixed", (line) => {
        if (i >= 1000 && i < 2000) h.update(line);
        i++;
      });
      const inFull = h.digest("hex");
      const alone = sliceDigest(11, 1000, 1000);
      return inFull === alone ? null : "slice differs from full run";
    },
  },
  {
    id: "D03",
    title: "single-page render: 200 letters rendered twice give identical bytes",
    async run() {
      const a = plainSetDigest();
      const b = plainSetDigest();
      return a.sha256 === b.sha256 ? null : "renders differ between runs";
    },
  },
  {
    id: "D04",
    title: "single-page render: same bytes under another time zone and locale",
    async run() {
      const here = plainSetDigest();
      const child = fileURLToPath(new URL("./child.js", import.meta.url));
      const out = execFileSync(process.execPath, [child], {
        env: { ...process.env, TZ: "Pacific/Chatham", LANG: "de_DE.UTF-8", LC_ALL: "de_DE.UTF-8" },
        encoding: "utf8",
      });
      const there = JSON.parse(out) as { sha256: string };
      return there.sha256 === here.sha256 ? null : "output depends on time zone or locale";
    },
  },
  {
    id: "D05",
    title: "templates: 1,000 letters from templates/letter.ptl rendered twice give identical bytes",
    async run() {
      parseTemplate("", "templates/letter.ptl");
      return "unreachable";
    },
  },
  {
    id: "D06",
    title: "multi-page statements with embedded subset fonts are identical across runs",
    async run() {
      renderRecord({} as never, {});
      return "unreachable";
    },
  },
  {
    id: "D07",
    title: "batch: 10,000 mixed documents give identical bundles with 1, 2 and 4 workers",
    async run() {
      await runBatch({ template: "templates/statement.ptl", input: "", outDir: "", workers: 1, bundleSize: 500, resume: false });
      return "unreachable";
    },
  },
  {
    id: "D08",
    title: "batch: killed at a random document and resumed, bundles match an uninterrupted run",
    async run() {
      await runBatch({ template: "templates/statement.ptl", input: "", outDir: "", workers: 4, bundleSize: 500, resume: true });
      return "unreachable";
    },
  },
  {
    id: "D09",
    title: "a 2,000-page catalogue written by the streaming writer matches the in-memory writer byte for byte",
    async run() {
      openStreamingWriter("", { compress: true, objectStreams: true });
      return "unreachable";
    },
  },
];
