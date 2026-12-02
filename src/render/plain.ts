// The one end-to-end path that works today: a block of plain text set
// first-fit in Courier on a single A4 page. It exists so the PDF writer,
// the determinism runner and the Chrome check have something real to
// chew on before templates exist. Anything longer than a page stops at
// the pagination task.

import { MONO } from "../font/metrics.js";
import { breakGreedy } from "../layout/greedy.js";
import { buildItems, defaultStyle } from "../layout/items.js";
import { notImplemented } from "../notimpl.js";
import { writeSinglePagePdf, type TextRun } from "../pdf/writer.js";

export const A4 = Object.freeze({ widthPt: 595.276, heightPt: 841.89 });

export interface PlainOptions {
  readonly sizePt: number;
  readonly leadingPt: number;
  readonly marginPt: number;
}

export const DEFAULT_PLAIN: PlainOptions = Object.freeze({ sizePt: 10, leadingPt: 12, marginPt: 72 });

export function renderPlainText(text: string, opts: PlainOptions = DEFAULT_PLAIN): Uint8Array {
  const style = defaultStyle(MONO, opts.sizePt);
  const measurePt = A4.widthPt - 2 * opts.marginPt;
  const runs: TextRun[] = [];
  let y = A4.heightPt - opts.marginPt - opts.sizePt;
  for (const para of text.split("\n\n")) {
    const lines = breakGreedy(buildItems(para, style), measurePt);
    for (const line of lines) {
      if (y < opts.marginPt) {
        return notImplemented("PL-701", "pagination (text runs past one page)");
      }
      if (line.text.length > 0) runs.push({ x: opts.marginPt, y, sizePt: opts.sizePt, text: line.text });
      y -= opts.leadingPt;
    }
    y -= opts.leadingPt;
  }
  return writeSinglePagePdf({ ...A4, runs });
}
