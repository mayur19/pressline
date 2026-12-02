// Font metrics as the layout engine sees them: advance widths in font
// units, plus the numbers a paragraph needs (space, stretch, shrink,
// hyphen). The only font that works today is the built-in monospace
// face, which maps to the PDF standard Courier font and needs no
// embedding. Real fonts come from the TrueType reader (PL-301 onwards).

export interface FontMetrics {
  /** Name used in PDF resources and error messages. */
  readonly name: string;
  readonly unitsPerEm: number;
  /** Advance width of a code point in font units, or null if the font has no glyph. */
  advance(codePoint: number): number | null;
  readonly ascent: number;
  readonly descent: number;
}

/** Width of a string in points at the given size. Throws on a missing glyph. */
export function measure(font: FontMetrics, text: string, sizePt: number): number {
  let units = 0;
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    const adv = font.advance(cp);
    if (adv === null) {
      throw new MissingGlyphError(font.name, cp);
    }
    units += adv;
  }
  return (units * sizePt) / font.unitsPerEm;
}

export class MissingGlyphError extends Error {
  readonly codePoint: number;

  constructor(fontName: string, codePoint: number) {
    super(`font ${fontName} has no glyph for U+${codePoint.toString(16).toUpperCase().padStart(4, "0")}`);
    this.name = "MissingGlyphError";
    this.codePoint = codePoint;
  }
}

/**
 * The built-in monospace face. Every printable Latin-1 character is 600
 * units wide on a 1000-unit em, which is what the PDF standard Courier
 * font uses, so measurements here match what a viewer draws.
 */
export const MONO: FontMetrics = Object.freeze({
  name: "Courier",
  unitsPerEm: 1000,
  ascent: 629,
  descent: -157,
  advance(cp: number): number | null {
    if (cp >= 0x20 && cp <= 0x7e) return 600;
    if (cp >= 0xa0 && cp <= 0xff) return 600;
    return null;
  },
});
