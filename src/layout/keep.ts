// Widow and orphan control and the keep rules (keep-with-next,
// keep-together). Given a paragraph's line count and the space left,
// decide how many lines stay on this page. SPEC §7.2.

import { notImplemented } from "../notimpl.js";

export interface KeepRules {
  /** Fewest lines of a paragraph allowed alone at the bottom of a page. */
  readonly orphans: number;
  /** Fewest lines of a paragraph allowed alone at the top of a page. */
  readonly widows: number;
}

/**
 * Split a paragraph of `lines` lines when `fitsOnPage` lines fit on the
 * current page and `pageLines` fit on each following page. Returns the
 * number of lines on each page in order; a leading 0 means the whole
 * paragraph moves to the next page.
 */
export function splitParagraph(_lines: number, _fitsOnPage: number, _pageLines: number, _rules: KeepRules): number[] {
  return notImplemented("PL-702", "widow and orphan control");
}

export interface Block {
  readonly id: string;
  readonly lines: number;
  readonly keepWithNext: boolean;
  readonly keepTogether: boolean;
}

/** Assign blocks (headings, paragraphs) to pages honouring all keep rules. Returns line counts per block per page. */
export function paginateBlocks(_blocks: readonly Block[], _firstPageLines: number, _pageLines: number, _rules: KeepRules): Array<Array<{ id: string; lines: number }>> {
  return notImplemented("PL-704", "keep-with-next and keep-together pagination");
}
