// pressline gen: write a seeded batch of records as NDJSON plus a summary.
//
//   node dist/src/gen/cli.js --profile full --out out/records.ndjson --summary out/summary.json
//   node dist/src/gen/cli.js --from 1000000 --count 5000 --kind policy
//
// Any slice (--from/--count) matches the same lines of a full run.

import { createWriteStream } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { intFlag, parseFlags, strFlag } from "../cliargs.js";
import { generateRecord, KINDS, PROFILES, type Kind } from "./records.js";
import { Summariser } from "./summary.js";

async function main(): Promise<void> {
  const flags = parseFlags(process.argv.slice(2), ["profile", "seed", "from", "count", "kind", "out", "summary"]);
  const profile = PROFILES[strFlag(flags, "profile", "dev")];
  if (!profile) throw new Error(`unknown profile; use one of ${Object.keys(PROFILES).join(", ")}`);
  const seed = intFlag(flags, "seed", 1);
  const from = intFlag(flags, "from", 0);
  const count = intFlag(flags, "count", profile.count);
  const kindName = strFlag(flags, "kind", "mixed");
  if (kindName !== "mixed" && !KINDS.includes(kindName as Kind)) throw new Error(`unknown kind ${kindName}`);
  const kind = kindName as Kind | "mixed";
  const outPath = strFlag(flags, "out", "");
  const summaryPath = strFlag(flags, "summary", "");

  const sum = new Summariser(seed, from, kind);
  const started = performance.now();
  let out: ReturnType<typeof createWriteStream> | null = null;
  if (outPath) {
    await mkdir(dirname(outPath), { recursive: true });
    out = createWriteStream(outPath, { highWaterMark: 1 << 20 });
  }
  for (let i = from; i < from + count; i++) {
    const rec = generateRecord(seed, i, kind === "mixed" ? undefined : kind);
    const line = JSON.stringify(rec) + "\n";
    sum.add(rec, line);
    if (out && !out.write(line)) {
      await new Promise<void>((resolve) => out!.once("drain", resolve));
    }
  }
  if (out) await new Promise<void>((resolve, reject) => out!.end((err?: Error | null) => (err ? reject(err) : resolve())));
  const summary = { ...sum.finish(), elapsedMs: Math.round(performance.now() - started) };
  const text = JSON.stringify(summary, null, 2) + "\n";
  if (summaryPath) {
    await mkdir(dirname(summaryPath), { recursive: true });
    await writeFile(summaryPath, text);
  }
  process.stdout.write(text);
}

main().catch((err: unknown) => {
  process.stderr.write(`gen: ${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(1);
});
