// TrueType reading, subsetting and generation. All of it is still to be
// built; the shapes below are what the rest of the engine will code
// against. See docs/SPEC.md §6 for the required behaviour.

import { notImplemented } from "../notimpl.js";
import type { FontMetrics } from "./metrics.js";

export interface TrueTypeFont extends FontMetrics {
  /** Glyph id for a code point via the cmap, 0 when absent. */
  glyphId(codePoint: number): number;
  /** Pair kerning adjustment in font units (kern table or GPOS pair positioning). */
  kerning(left: number, right: number): number;
  readonly glyphCount: number;
  /** The raw file bytes, kept for subsetting. */
  readonly bytes: Uint8Array;
}

/** Parse the table directory and the tables layout needs (head, hhea, maxp, cmap, hmtx, loca, glyf, post, OS/2). */
export function parseTrueType(_bytes: Uint8Array): TrueTypeFont {
  return notImplemented("PL-301", "TrueType table directory and core tables");
}

/** Build a subset font holding only the given glyphs plus composite dependencies, renumbered densely. */
export function subsetTrueType(_font: TrueTypeFont, _glyphs: ReadonlySet<number>): Uint8Array {
  return notImplemented("PL-310", "TrueType subsetting with composite glyph closure");
}

/**
 * Generate the licence-clean house faces (Pressline Sans and Pressline
 * Serif) from the outline descriptions in fonts/src. The repo must never
 * depend on a font file it cannot redistribute.
 */
export function generateHouseFont(_family: "sans" | "serif", _weight: "regular" | "bold"): Uint8Array {
  return notImplemented("PL-318", "programmatic house font generation");
}
