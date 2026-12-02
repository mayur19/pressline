import { test } from "node:test";
import assert from "node:assert/strict";
import { literal, num } from "../src/pdf/format.js";
import { writeSinglePagePdf } from "../src/pdf/writer.js";
import { renderPlainText } from "../src/render/plain.js";
import { isNotImplemented } from "../src/notimpl.js";

const latin1 = (b: Uint8Array) => Buffer.from(b).toString("latin1");

test("numbers are written the same way everywhere", () => {
  assert.equal(num(0), "0");
  assert.equal(num(-0.0001), "0");
  assert.equal(num(12), "12");
  assert.equal(num(12.5), "12.5");
  assert.equal(num(595.2756), "595.276");
  assert.equal(num(-3.1), "-3.1");
  assert.equal(num(1e21), "1000000000000000000000");
  assert.throws(() => num(Number.NaN), RangeError);
});

test("literal strings escape delimiters and non-ASCII", () => {
  assert.equal(latin1(literal("a(b)c\\d")), "(a\\(b\\)c\\\\d)");
  assert.equal(latin1(literal("café")), "(caf\\351)");
  assert.throws(() => literal("€"), RangeError);
});

test("cross-reference offsets point at their objects", () => {
  const pdf = latin1(writeSinglePagePdf({ widthPt: 200, heightPt: 100, runs: [{ x: 10, y: 50, sizePt: 12, text: "Hello" }] }));
  const startxref = Number(/startxref\n(\d+)\n%%EOF\n$/.exec(pdf)![1]);
  assert.ok(pdf.startsWith("xref\n", startxref));
  const entries = pdf.slice(startxref).split("\n").slice(3, 8);
  entries.forEach((e, i) => {
    const off = Number(e.slice(0, 10));
    assert.ok(pdf.startsWith(`${i + 1} 0 obj\n`, off), `object ${i + 1} at ${off}`);
  });
  const len = Number(/\/Length (\d+)/.exec(pdf)![1]);
  const streamAt = pdf.indexOf("stream\n") + 7;
  assert.equal(pdf.slice(streamAt + len, streamAt + len + 10), "\nendstream");
});

test("the same input gives the same bytes", () => {
  const a = renderPlainText("Same text\n\nSame bytes");
  const b = renderPlainText("Same text\n\nSame bytes");
  assert.deepEqual(a, b);
  assert.ok(!latin1(a).includes("CreationDate"));
});

test("text longer than a page stops at the pagination task", () => {
  const long = Array.from({ length: 200 }, (_, i) => `Paragraph ${i}`).join("\n\n");
  assert.throws(() => renderPlainText(long), (err: unknown) => isNotImplemented(err) && err.task === "PL-701");
});
