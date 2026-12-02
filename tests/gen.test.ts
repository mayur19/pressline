import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generateRecord, kindOf, PROFILES } from "../src/gen/records.js";
import { generateRange } from "../src/gen/summary.js";
import { Rng } from "../src/gen/prng.js";

test("rng is a pure function of seed, stream and index", () => {
  const a = new Rng(1, 2, 3_000_000_000);
  const b = new Rng(1, 2, 3_000_000_000);
  for (let i = 0; i < 100; i++) assert.equal(a.next(), b.next());
  assert.notEqual(new Rng(1, 2, 3).next(), new Rng(1, 2, 4).next());
});

test("record i does not depend on earlier records", () => {
  const direct = JSON.stringify(generateRecord(5, 123_456));
  generateRange(5, 0, 50, "mixed");
  assert.equal(JSON.stringify(generateRecord(5, 123_456)), direct);
});

test("kind mix is roughly as specified", () => {
  const counts: Record<string, number> = {};
  for (let i = 0; i < 20_000; i++) counts[kindOf(3, i)] = (counts[kindOf(3, i)] ?? 0) + 1;
  assert.ok(Math.abs(counts.statement! / 20_000 - 0.51) < 0.02);
  assert.ok(Math.abs(counts.catalogue! / 20_000 - 0.01) < 0.005);
});

test("the full profile is millions of documents", () => {
  assert.ok(PROFILES.full!.count >= 5_000_000);
});

test("the first 2,000 records of seed 1 match the pinned summary", () => {
  const pinned = JSON.parse(readFileSync("tests/gen/pinned-2000.json", "utf8"));
  const got = generateRange(1, 0, 2000, "mixed");
  assert.deepEqual(got, pinned);
});
