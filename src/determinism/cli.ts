// pressline determinism: run the byte-identical output checks.

import { mkdir, writeFile } from "node:fs/promises";
import { isNotImplemented } from "../notimpl.js";
import { CHECKS } from "./cases.js";

async function main(): Promise<void> {
  const results = [];
  for (const c of CHECKS) {
    let status: "pass" | "fail" | "blocked";
    let detail = "";
    try {
      const why = await c.run();
      status = why === null ? "pass" : "fail";
      detail = why ?? "";
    } catch (err) {
      if (isNotImplemented(err)) {
        status = "blocked";
        detail = err.task;
      } else {
        status = "fail";
        detail = err instanceof Error ? err.message : String(err);
      }
    }
    results.push({ id: c.id, title: c.title, status, detail });
    console.log(`${status === "pass" ? "ok     " : status === "blocked" ? "blocked" : "FAIL   "} ${c.id} ${c.title}${detail ? ` (${detail})` : ""}`);
  }
  const pass = results.filter((r) => r.status === "pass").length;
  console.log(`\ndeterminism: ${pass} / ${results.length}`);
  await mkdir("results", { recursive: true });
  await writeFile("results/determinism.json", JSON.stringify({ pass, total: results.length, checks: results }, null, 1) + "\n");
}

main().catch((err: unknown) => {
  console.error(`determinism: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(2);
});
