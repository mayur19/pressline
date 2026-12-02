// First-fit line breaking: put as many words on a line as fit, then
// break at the last space. This is the only breaker that works today.
// It never hyphenates and ignores unforced penalties (SPEC §5.2). It is
// the fallback and the baseline the total-fit breaker is measured against.

import { FILL, FORCED_BREAK, lineText, naturalWidth, type Item, type Line } from "./items.js";

/** Tolerance for floating-point comparisons against the measure, in points. */
const EPS = 1e-9;

export function breakGreedy(items: readonly Item[], measurePt: number): Line[] {
  if (!(measurePt > 0)) {
    throw new RangeError(`measure must be positive, got ${measurePt}`);
  }
  const lines: Line[] = [];
  let start = skipGlue(items, 0);
  let width = 0;
  let candidate = -1; // index of the last glue we could break at

  const emit = (end: number, forced: boolean) => {
    const w = naturalWidth(items, start, end);
    lines.push(Object.freeze({
      start,
      end,
      text: lineText(items, start, end),
      width: w,
      overfull: w > measurePt + EPS,
      forced,
    }));
  };

  for (let i = start; i < items.length; i++) {
    const it = items[i]!;
    if (it.kind === "box") {
      width += it.width;
      if (width > measurePt + EPS && candidate >= 0) {
        emit(candidate, false);
        start = skipGlue(items, candidate + 1);
        i = start - 1;
        width = 0;
        candidate = -1;
      }
    } else if (it.kind === "glue") {
      if (it.stretch >= FILL) continue;
      if (width > measurePt + EPS) {
        // An unbreakable word longer than the line: it gets a line of its own.
        emit(i, false);
        start = skipGlue(items, i + 1);
        i = start - 1;
        width = 0;
        candidate = -1;
        continue;
      }
      candidate = i;
      width += it.width;
    } else if (it.penalty === FORCED_BREAK) {
      emit(i, true);
      start = skipGlue(items, i + 1);
      i = start - 1;
      width = 0;
      candidate = -1;
    }
  }
  return lines;
}

function skipGlue(items: readonly Item[], from: number): number {
  let i = from;
  while (i < items.length && items[i]!.kind === "glue") i++;
  return i;
}
