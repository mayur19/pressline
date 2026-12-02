// A fixed set of single-page renders used to check byte-identical output
// before templates exist: the opening of the first 200 generated letters,
// set first-fit on one page each.

import { createHash } from "node:crypto";
import { generateRecord } from "../gen/records.js";
import { renderPlainText } from "../render/plain.js";

export const PLAIN_SEED = 7;
export const PLAIN_COUNT = 200;

export function letterOpening(index: number): string {
  const rec = generateRecord(PLAIN_SEED, index, "letter");
  if (rec.kind !== "letter") throw new Error("expected a letter");
  const r = rec.recipient;
  const head = [`${r.salutation} ${r.firstName} ${r.lastName}`, ...r.address, r.postcode, "", rec.date, "", `Re: ${rec.subject}`].join("\n");
  return `${head}\n\n${rec.paragraphs.slice(0, 2).join("\n\n")}`;
}

/** SHA-256 over every render in order, plus the total byte count. */
export function plainSetDigest(): { sha256: string; bytes: number } {
  const h = createHash("sha256");
  let bytes = 0;
  for (let i = 0; i < PLAIN_COUNT; i++) {
    const pdf = renderPlainText(letterOpening(i));
    h.update(pdf);
    bytes += pdf.length;
  }
  return { sha256: h.digest("hex"), bytes };
}
