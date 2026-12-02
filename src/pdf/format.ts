// Number and string formatting for PDF content. Output must be identical
// on every machine and every run, so numbers are written with a fixed
// rule and never through locale-aware formatting.

/** Up to three decimals, trailing zeros trimmed, never exponent form, never "-0". */
export function num(n: number): string {
  if (!Number.isFinite(n)) {
    throw new RangeError(`cannot write ${n} to a PDF`);
  }
  const rounded = Math.round(n * 1000) / 1000;
  if (rounded === 0) return "0";
  const neg = rounded < 0;
  const abs = Math.abs(rounded);
  const whole = Math.floor(abs);
  const frac = Math.round((abs - whole) * 1000);
  let s = whole < 1e21 ? String(whole) : BigInt(whole).toString();
  if (frac > 0) {
    s += "." + String(frac).padStart(3, "0").replace(/0+$/, "");
  }
  return neg ? "-" + s : s;
}

/**
 * A PDF literal string for text in a simple font with WinAnsi encoding.
 * Only Latin-1 is supported here; anything else needs an embedded font
 * with a ToUnicode map (PL-1005).
 */
export function literal(text: string): Uint8Array {
  const out: number[] = [0x28];
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    if (cp > 0xff) {
      throw new RangeError(`U+${cp.toString(16).toUpperCase()} needs an embedded font`);
    }
    if (cp === 0x28 || cp === 0x29 || cp === 0x5c) {
      out.push(0x5c, cp);
    } else if (cp < 0x20 || cp > 0x7e) {
      const oct = cp.toString(8).padStart(3, "0");
      out.push(0x5c, oct.charCodeAt(0), oct.charCodeAt(1), oct.charCodeAt(2));
    } else {
      out.push(cp);
    }
  }
  out.push(0x29);
  return Uint8Array.from(out);
}
