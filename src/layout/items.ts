// The paragraph model shared by every line breaker: a paragraph is a
// list of boxes (unbreakable material), glue (stretchable space where a
// line may break) and penalties (places where a break is allowed or
// forbidden at a cost). docs/SPEC.md §5.1 defines the numbers.

import { measure, type FontMetrics } from "../font/metrics.js";

export const FORCED_BREAK = -10000;
export const NO_BREAK = 10000;

export interface Box {
  readonly kind: "box";
  readonly width: number;
  readonly text: string;
}

export interface Glue {
  readonly kind: "glue";
  readonly width: number;
  readonly stretch: number;
  readonly shrink: number;
}

export interface Penalty {
  readonly kind: "penalty";
  readonly width: number;
  readonly penalty: number;
  /** Flagged penalties are hyphen breaks; two in a row cost extra in total-fit breaking. */
  readonly flagged: boolean;
  /** Text drawn at the end of the line when the break is taken (a hyphen, usually). */
  readonly text: string;
}

export type Item = Box | Glue | Penalty;

export interface ParagraphStyle {
  readonly font: FontMetrics;
  readonly sizePt: number;
  /** Stretch of an inter-word space as a fraction of its width (SPEC default 1/2). */
  readonly stretchRatio: number;
  /** Shrink of an inter-word space as a fraction of its width (SPEC default 1/3). */
  readonly shrinkRatio: number;
}

export function defaultStyle(font: FontMetrics, sizePt: number): ParagraphStyle {
  return Object.freeze({ font, sizePt, stretchRatio: 1 / 2, shrinkRatio: 1 / 3 });
}

/** A very large stretch used for the glue that ends a paragraph or forced line. */
export const FILL = 1e9;

/**
 * Turn paragraph text into items. Runs of spaces collapse to one glue,
 * a newline is a forced break, and the paragraph ends with fill glue and
 * a forced break. Hyphenation points are not inserted here; that is the
 * hyphenator's job (PL-601) and it will add flagged penalties inside boxes.
 */
export function buildItems(text: string, style: ParagraphStyle): Item[] {
  const items: Item[] = [];
  const spaceWidth = measure(style.font, " ", style.sizePt);
  const space: Glue = Object.freeze({
    kind: "glue",
    width: spaceWidth,
    stretch: spaceWidth * style.stretchRatio,
    shrink: spaceWidth * style.shrinkRatio,
  });
  const lines = text.split("\n");
  lines.forEach((line) => {
    const words = line.split(/ +/).filter((w) => w.length > 0);
    words.forEach((word, i) => {
      if (i > 0) items.push(space);
      items.push(Object.freeze({ kind: "box", width: measure(style.font, word, style.sizePt), text: word }));
    });
    {
      items.push(Object.freeze({ kind: "glue", width: 0, stretch: FILL, shrink: 0 }));
      items.push(Object.freeze({ kind: "penalty", width: 0, penalty: FORCED_BREAK, flagged: false, text: "" }));
    }
  });
  return items;
}

/** One line of a broken paragraph: items [start, end) plus what it measured. */
export interface Line {
  readonly start: number;
  readonly end: number;
  readonly text: string;
  /** Natural width in points, without the glue at the break. */
  readonly width: number;
  /** True when the line is wider than the measure (an unbreakable word). */
  readonly overfull: boolean;
  /** True when the line ends at a forced break. */
  readonly forced: boolean;
}

/** Render items [start, end) as text, with one space per glue and the break penalty's text appended. */
export function lineText(items: readonly Item[], start: number, end: number): string {
  let out = "";
  for (let i = start; i < end; i++) {
    const it = items[i]!;
    if (it.kind === "box") out += it.text;
    else if (it.kind === "glue" && it.stretch < FILL) out += " ";
  }
  const brk = items[end];
  if (brk && brk.kind === "penalty" && brk.penalty !== FORCED_BREAK) out += brk.text;
  return out.trimEnd();
}

export function naturalWidth(items: readonly Item[], start: number, end: number): number {
  let w = 0;
  for (let i = start; i < end; i++) {
    const it = items[i]!;
    if (it.kind === "box") w += it.width;
    else if (it.kind === "glue" && it.stretch < FILL) w += it.width;
  }
  // Glue right before the break is discarded with the break.
  let j = end - 1;
  while (j >= start && items[j]!.kind === "glue") {
    const g = items[j] as Glue;
    if (g.stretch < FILL) w -= g.width;
    j--;
  }
  const brk = items[end];
  if (brk && brk.kind === "penalty") w += brk.width;
  return w;
}
