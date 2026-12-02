import { test } from "node:test";
import assert from "node:assert/strict";
import { MONO, measure, MissingGlyphError } from "../src/font/metrics.js";
import { breakGreedy } from "../src/layout/greedy.js";
import { buildItems, defaultStyle } from "../src/layout/items.js";

const style = defaultStyle(MONO, 10);
const lines = (text: string, measurePt: number) => breakGreedy(buildItems(text, style), measurePt);

test("monospace metrics: 6pt per character at 10pt", () => {
  assert.equal(measure(MONO, "abcde", 10), 30);
  assert.throws(() => measure(MONO, "snow☃", 10), MissingGlyphError);
});

test("fills each line as far as it goes", () => {
  assert.deepEqual(lines("aaa bbb ccc ddd", 42).map((l) => l.text), ["aaa bbb", "ccc ddd"]);
});

test("exact fit stays on the line", () => {
  const out = lines("aaaa bbbb", 54);
  assert.equal(out.length, 1);
  assert.equal(out[0]!.width, 54);
  assert.equal(out[0]!.overfull, false);
});

test("an over-long word gets its own overfull line", () => {
  const out = lines("hi Notwithstanding yes", 60);
  assert.deepEqual(out.map((l) => l.text), ["hi", "Notwithstanding", "yes"]);
  assert.deepEqual(out.map((l) => l.overfull), [false, true, false]);
});

test("newlines force breaks and the last line is marked forced", () => {
  const out = lines("one\ntwo three", 600);
  assert.deepEqual(out.map((l) => l.text), ["one", "two three"]);
  assert.deepEqual(out.map((l) => l.forced), [true, true]);
});

test("rejects a non-positive measure", () => {
  assert.throws(() => lines("a b", 0), RangeError);
});
