// Made-up names and ordinary business prose. Names are built from
// syllables so no record ever describes a real person or address. The
// prose vocabulary deliberately includes long words, because hyphenation
// and line breaking are where the layout engine earns its keep.

import type { Rng } from "./prng.js";

const ONSETS = ["b", "br", "c", "ch", "d", "dr", "f", "fl", "g", "gr", "h", "k", "l", "m", "n", "p", "pr", "r", "s", "sh", "st", "t", "th", "tr", "v", "w", "z"];
const VOWELS = ["a", "e", "i", "o", "u", "ai", "ea", "ou", "io", "ae"];
const CODAS = ["", "", "", "n", "r", "l", "s", "th", "nd", "rt", "m", "x", "ck", "ld"];

const COMMON = [
  "the", "of", "and", "to", "in", "for", "on", "with", "as", "by", "at", "from", "this", "that", "your", "our",
  "we", "you", "it", "is", "are", "be", "will", "may", "any", "all", "not", "or", "an", "a", "which", "under",
  "each", "such", "within", "after", "before", "per", "until", "during", "between", "where", "when", "please",
];

const BUSINESS = [
  "account", "balance", "payment", "statement", "period", "charge", "interest", "service", "policy", "cover",
  "premium", "renewal", "notice", "agreement", "schedule", "customer", "provider", "transfer", "deposit",
  "withdrawal", "reference", "document", "contract", "invoice", "credit", "debit", "amount", "date", "terms",
  "conditions", "insurance", "liability", "property", "vehicle", "claim", "excess", "benefit", "member",
  "information", "arrangements", "requirements", "responsibilities", "circumstances", "documentation",
  "administration", "reconciliation", "notwithstanding", "indemnification", "telecommunications",
  "authorisation", "confirmation", "correspondence", "establishment", "implementation", "particularly",
  "corresponding", "unfortunately", "satisfactorily", "comprehensive", "consideration", "representative",
  "international", "subsequently", "approximately", "environmental", "manufacturer", "specification",
  "availability", "independently", "characteristics", "notification", "discontinuation", "interpretation",
  "jurisdiction", "termination", "cancellation", "supplementary", "acknowledgement", "proportionately",
  "warehouse", "catalogue", "delivery", "shipment", "quantity", "discount", "stainless", "aluminium",
  "adjustable", "replacement", "compatible", "heavy-duty", "weatherproof", "rechargeable", "lightweight",
];

const SHORT_BUSINESS = BUSINESS.filter((w) => w.length < 12);

const PRODUCT_NOUNS = ["bracket", "valve", "fitting", "hinge", "bearing", "cable", "panel", "filter", "pump", "clamp", "sensor", "gasket", "coupling", "fastener", "enclosure", "connector"];
const STREET_KINDS = ["Road", "Street", "Lane", "Way", "Close", "Avenue", "Row", "Court", "Place", "Gardens"];

export function syllableWord(rng: Rng, minSyl: number, maxSyl: number): string {
  const n = rng.int(minSyl, maxSyl);
  let w = "";
  for (let i = 0; i < n; i++) {
    w += rng.pick(ONSETS) + rng.pick(VOWELS);
    if (i === n - 1 || rng.chance(0.3)) w += rng.pick(CODAS);
  }
  return w;
}

export function capitalise(w: string): string {
  return w.length === 0 ? w : w[0]!.toUpperCase() + w.slice(1);
}

export function personName(rng: Rng): { first: string; last: string } {
  return { first: capitalise(syllableWord(rng, 1, 3)), last: capitalise(syllableWord(rng, 2, 4)) };
}

export function address(rng: Rng): { lines: string[]; postcode: string } {
  const lines = [
    `${rng.int(1, 480)} ${capitalise(syllableWord(rng, 2, 3))} ${rng.pick(STREET_KINDS)}`,
    capitalise(syllableWord(rng, 2, 4)),
  ];
  if (rng.chance(0.3)) lines.splice(1, 0, `Unit ${rng.int(1, 90)}`);
  const letters = "ABCDEFGHJKLMNPRSTUWXYZ";
  const postcode = `${letters[rng.int(0, letters.length - 1)]}${letters[rng.int(0, letters.length - 1)]}${rng.int(1, 99)} ${rng.int(0, 9)}${letters[rng.int(0, letters.length - 1)]}${letters[rng.int(0, letters.length - 1)]}`;
  return { lines, postcode };
}

export function sentence(rng: Rng, minWords: number, maxWords: number): string {
  const n = rng.int(minWords, maxWords);
  const words: string[] = [];
  for (let i = 0; i < n; i++) {
    const r = rng.float();
    words.push(r < 0.5 ? rng.pick(COMMON) : r < 0.97 ? rng.pick(BUSINESS) : syllableWord(rng, 3, 5));
    if (i > 2 && i < n - 2 && rng.chance(0.06)) words[words.length - 1] += ",";
  }
  return capitalise(words.join(" ")) + ".";
}

export function paragraph(rng: Rng, minSentences: number, maxSentences: number): string {
  const n = rng.int(minSentences, maxSentences);
  const out: string[] = [];
  for (let i = 0; i < n; i++) out.push(sentence(rng, 6, 26));
  return out.join(" ");
}

export function productName(rng: Rng): string {
  return `${capitalise(rng.pick(SHORT_BUSINESS))} ${rng.pick(PRODUCT_NOUNS)} ${capitalise(syllableWord(rng, 1, 2))}-${rng.int(10, 999)}`;
}
