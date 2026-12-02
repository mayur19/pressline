// Pattern-based hyphenation. A pattern is letters with digits between
// them ("he2n", ".hy1p"); every pattern that matches inside the dotted
// word votes at each gap, the highest digit wins, and odd winners are
// allowed hyphen points. Exceptions override patterns. SPEC §5.4 has the
// exact rules, including minimum fragment lengths.

import { notImplemented } from "../notimpl.js";

export interface HyphenationRules {
  readonly patterns: readonly string[];
  readonly exceptions: readonly string[];
  /** Fewest letters allowed before the first hyphen (SPEC default 2). */
  readonly leftMin: number;
  /** Fewest letters allowed after the last hyphen (SPEC default 3). */
  readonly rightMin: number;
}

export interface Hyphenator {
  /** Offsets inside the word where a hyphen may go, ascending. */
  points(word: string): number[];
}

export function compileHyphenator(_rules: HyphenationRules): Hyphenator {
  return notImplemented("PL-601", "pattern trie and hyphenation point search");
}
