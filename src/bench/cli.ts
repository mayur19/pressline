// pressline bench: measure every budget in budgets/budgets.json.
//
//   node dist/src/bench/cli.js --scale dev     quick, never eligible
//   node dist/src/bench/cli.js --scale full    the real thing (hours)
//   node dist/src/bench/cli.js --only B10

import { mkdir, writeFile } from "node:fs/promises";
import { parseFlags, strFlag } from "../cliargs.js";
import { isNotImplemented } from "../notimpl.js";
import { loadBudgets, meets } from "./budgets.js";
import { WORKLOADS, type Scale } from "./workloads.js";

async function main(): Promise<void> {
  const flags = parseFlags(process.argv.slice(2), ["scale", "only"]);
  const scale = strFlag(flags, "scale", "dev");
  if (scale !== "dev" && scale !== "full") throw new Error("--scale must be dev or full");
  const only = strFlag(flags, "only", "");
  const budgets = (await loadBudgets()).filter((b) => !only || b.id === only);
  const rows = [];
  for (const b of budgets) {
    const work = WORKLOADS[b.id];
    let verdict: string;
    let value: number | null = null;
    let note = "";
    if (!work) {
      verdict = "NO WORKLOAD";
    } else {
      try {
        const m = await work(scale as Scale);
        value = m.value;
        note = m.note;
        verdict = !m.fullScale ? "NOT ELIGIBLE" : meets(b, m.value) ? "MET" : "MISSED";
      } catch (err) {
        if (!isNotImplemented(err)) throw err;
        verdict = "BLOCKED";
        note = `needs ${err.task}`;
      }
    }
    rows.push({ id: b.id, title: b.title, target: `${b.op} ${b.target} ${b.metric}`, value, verdict, note });
    const shown = value === null ? "-" : `${value} ${b.metric}`;
    console.log(`${b.id} ${b.title.padEnd(28)} target ${b.op} ${b.target} ${b.metric}; measured ${shown}; ${verdict}${note ? ` (${note})` : ""}`);
  }
  const met = rows.filter((r) => r.verdict === "MET").length;
  console.log(`\nbudgets met: ${met} / ${rows.length}`);
  await mkdir("results", { recursive: true });
  await writeFile(`results/bench-${scale}.json`, JSON.stringify({ scale, met, total: rows.length, rows }, null, 1) + "\n");
}

main().catch((err: unknown) => {
  console.error(`bench: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(2);
});
