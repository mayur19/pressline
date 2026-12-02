// The PDF writer. What works today is the smallest useful case: one page,
// text runs in the standard Courier font, an uncompressed content stream
// and a classic cross-reference table. Output is byte-identical for the
// same input: no dates, no random IDs, fixed number formatting.
//
// Multi-page documents, embedded subset fonts, compression, images and
// print marks are still to come (PL-1001 onwards).

import { notImplemented } from "../notimpl.js";
import { literal, num } from "./format.js";

export interface TextRun {
  readonly x: number;
  readonly y: number;
  readonly sizePt: number;
  readonly text: string;
}

export interface SinglePage {
  readonly widthPt: number;
  readonly heightPt: number;
  readonly runs: readonly TextRun[];
}

const enc = new TextEncoder();

class Assembler {
  private readonly chunks: Uint8Array[] = [];
  private length = 0;
  readonly offsets: number[] = [];

  get position(): number {
    return this.length;
  }

  write(data: string | Uint8Array): void {
    const bytes = typeof data === "string" ? enc.encode(data) : data;
    this.chunks.push(bytes);
    this.length += bytes.length;
  }

  object(num: number, body: string | Uint8Array[]): void {
    this.offsets[num] = this.length;
    this.write(`${num} 0 obj\n`);
    if (typeof body === "string") this.write(body);
    else for (const part of body) this.write(part);
    this.write("\nendobj\n");
  }

  bytes(): Uint8Array {
    const out = new Uint8Array(this.length);
    let at = 0;
    for (const c of this.chunks) {
      out.set(c, at);
      at += c.length;
    }
    return out;
  }
}

export function contentStream(runs: readonly TextRun[]): Uint8Array {
  const parts: Uint8Array[] = [];
  for (const r of runs) {
    if (!(r.sizePt > 0)) throw new RangeError(`font size must be positive, got ${r.sizePt}`);
    parts.push(enc.encode(`BT /F1 ${num(r.sizePt)} Tf 1 0 0 1 ${num(r.x)} ${num(r.y)} Tm `));
    parts.push(literal(r.text));
    parts.push(enc.encode(" Tj ET\n"));
  }
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

export function writeSinglePagePdf(page: SinglePage): Uint8Array {
  if (!(page.widthPt > 0 && page.heightPt > 0)) {
    throw new RangeError("page size must be positive");
  }
  const a = new Assembler();
  a.write("%PDF-1.7\n");
  a.write(Uint8Array.from([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
  a.object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  a.object(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  a.object(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(page.widthPt)} ${num(page.heightPt)}] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>`);
  const content = contentStream(page.runs);
  a.object(4, [enc.encode(`<< /Length ${content.length} >>\nstream\n`), content, enc.encode("\nendstream")]);
  a.object(5, "<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>");
  const xrefAt = a.position;
  const count = 6;
  a.write(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let i = 1; i < count; i++) {
    a.write(`${String(a.offsets[i]).padStart(10, "0")} 00000 n \n`);
  }
  a.write(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`);
  return a.bytes();
}

export interface DocumentPage {
  readonly widthPt: number;
  readonly heightPt: number;
  /** Already-encoded content stream operators. */
  readonly content: Uint8Array;
  readonly fonts: readonly string[];
}

export interface DocumentOptions {
  /** Compress content streams with Flate. */
  readonly compress: boolean;
  /** Pack non-stream objects into object streams with a cross-reference stream. */
  readonly objectStreams: boolean;
}

/** Write a full document: many pages, shared resources, embedded fonts, outlines. */
export function writeDocument(_pages: readonly DocumentPage[], _opts: DocumentOptions): Uint8Array {
  return notImplemented("PL-1001", "multi-page PDF writer with shared resources");
}

/** Stream a document to disk page by page so a 10,000-page catalogue never sits in memory. */
export function openStreamingWriter(_path: string, _opts: DocumentOptions): never {
  return notImplemented("PL-1008", "streaming PDF writer");
}
