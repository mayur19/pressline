import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

function files(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) files(p, out);
    else if (/\.(ts|json|mjs|html)$/.test(name)) out.push(p);
  }
  return out;
}

const tasks = readFileSync("docs/TASKS.md", "utf8");
const defined = new Set([...tasks.matchAll(/^### (PL-\d{3,4}) /gm)].map((m) => m[1]!));

test("docs/TASKS.md defines enough work", () => {
  assert.ok(defined.size >= 150, `only ${defined.size} tasks`);
});

test("every task id mentioned in code, web, budgets or scripts exists", () => {
  const missing: string[] = [];
  for (const f of [...files("src"), ...files("web/src"), ...files("budgets"), ...files("scripts"), "web/index.html"]) {
    for (const m of readFileSync(f, "utf8").matchAll(/PL-\d{3,4}/g)) {
      if (!defined.has(m[0])) missing.push(`${f}: ${m[0]}`);
    }
  }
  assert.deepEqual(missing, []);
});
