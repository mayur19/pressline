// pressline conform: run every layout fixture and print pass/total per
// suite. Failing cases are listed; blocked cases name the task that will
// unblock them. Exits 0 unless --strict is given and anything is short.

import { mkdir, writeFile } from "node:fs/promises";
import { parseFlags, strFlag } from "../cliargs.js";
import { runSuite, SUITES } from "./fixtures.js";

async function main(): Promise<void> {
  const flags = parseFlags(process.argv.slice(2), ["dir", "out", "strict", "verbose"]);
  const dir = strFlag(flags, "dir", "tests/layout");
  const out = strFlag(flags, "out", "results/conformance.json");
  const results = [];
  let pass = 0;
  let total = 0;
  for (const suite of SUITES) {
    const r = await runSuite(dir, suite);
    results.push(r);
    pass += r.pass;
    total += r.total;
    const blocked = new Map<string, number>();
    for (const c of r.cases) if (c.status === "blocked") blocked.set(c.detail, (blocked.get(c.detail) ?? 0) + 1);
    const note = [...blocked].map(([task, n]) => `${n} blocked by ${task}`).join(", ");
    console.log(`${suite.padEnd(12)} ${String(r.pass).padStart(3)} / ${String(r.total).padEnd(3)} ${note}`);
    for (const c of r.cases) {
      if (c.status === "fail" || (flags.verbose && c.status !== "pass")) console.log(`  ${c.status.toUpperCase()} ${c.id} ${c.detail}`);
    }
  }
  console.log(`${"total".padEnd(12)} ${String(pass).padStart(3)} / ${total}`);
  await mkdir("results", { recursive: true });
  await writeFile(out, JSON.stringify({ pass, total, suites: results }, null, 1) + "\n");
  if (flags.strict && pass < total) process.exit(1);
}

main().catch((err: unknown) => {
  console.error(`conform: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(2);
});
