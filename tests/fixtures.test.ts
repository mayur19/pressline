import { test } from "node:test";
import assert from "node:assert/strict";
import { loadSuite, runSuite, SUITES } from "../src/conformance/fixtures.js";

test("every fixture file loads and ids are unique", async () => {
  const seen = new Set<string>();
  for (const s of SUITES) {
    for (const c of await loadSuite("tests/layout", s)) {
      assert.ok(typeof c.id === "string" && !seen.has(c.id), `duplicate or missing id ${String(c.id)}`);
      seen.add(c.id as string);
      assert.ok("expect" in c, `${c.id} has no expected answer`);
    }
  }
  assert.ok(seen.size >= 60);
});

test("first-fit breaking passes all of its fixtures", async () => {
  const r = await runSuite("tests/layout", "greedy");
  assert.equal(r.pass, r.total, JSON.stringify(r.cases.filter((c) => c.status !== "pass")));
});

test("no fixture fails outright; unfinished parts report their task", async () => {
  for (const s of SUITES) {
    const r = await runSuite("tests/layout", s);
    for (const c of r.cases) {
      assert.notEqual(c.status, "fail", `${c.id}: ${c.detail}`);
      if (c.status === "blocked") assert.match(c.detail, /^PL-\d{3,4}$/);
    }
  }
});
