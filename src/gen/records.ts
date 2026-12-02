// Seeded generator for the four document kinds Pressline prints:
// statements, letters, policies and catalogues. Record i depends only on
// (seed, i), never on earlier records. Sizes are skewed on purpose: most
// statements fit on a page or two, a few run to dozens of pages, and the
// odd catalogue has thousands of items. The long tail is what breaks
// pagination and table splitting.

import { Rng } from "./prng.js";
import { address, capitalise, paragraph, personName, productName, sentence, syllableWord } from "./words.js";

export type Kind = "statement" | "letter" | "policy" | "catalogue";
export const KINDS: readonly Kind[] = ["statement", "letter", "policy", "catalogue"];

/** Share of each kind in a mixed batch, in per-mille. */
const MIX: readonly [Kind, number][] = [["statement", 510], ["letter", 320], ["policy", 160], ["catalogue", 10]];

const STREAM_KIND = 1;
const STREAM_BODY = 2;

const CURRENCIES = ["EUR", "GBP", "USD", "CHF", "SEK"];
const SALUTATIONS = ["Mx", "Ms", "Mr", "Dr"];
const EPOCH_DAY = Date.UTC(2026, 0, 1) / 86400000;

export interface Profile {
  readonly name: string;
  readonly count: number;
}

export const PROFILES: Readonly<Record<string, Profile>> = Object.freeze({
  dev: { name: "dev", count: 20_000 },
  ci: { name: "ci", count: 200_000 },
  full: { name: "full", count: 5_000_000 },
});

export function isoDate(dayOffset: number): string {
  return new Date((EPOCH_DAY + dayOffset) * 86400000).toISOString().slice(0, 10);
}

export function kindOf(seed: number, index: number): Kind {
  const roll = new Rng(seed, STREAM_KIND, index).int(0, 999);
  let acc = 0;
  for (const [kind, share] of MIX) {
    acc += share;
    if (roll < acc) return kind;
  }
  return "statement";
}

/** Heavy-tailed count: mostly small, sometimes large. */
function skewed(rng: Rng, small: [number, number], medium: [number, number], large: [number, number]): number {
  const r = rng.float();
  if (r < 0.75) return rng.int(small[0], small[1]);
  if (r < 0.97) return rng.int(medium[0], medium[1]);
  return rng.int(large[0], large[1]);
}

function party(rng: Rng) {
  const name = personName(rng);
  const addr = address(rng);
  return {
    salutation: rng.pick(SALUTATIONS),
    firstName: name.first,
    lastName: name.last,
    address: addr.lines,
    postcode: addr.postcode,
  };
}

function digits(rng: Rng, n: number): string {
  let s = "";
  for (let i = 0; i < n; i++) s += String(rng.int(0, 9));
  return s;
}

function statement(rng: Rng, index: number) {
  const start = rng.int(0, 300);
  const n = skewed(rng, [5, 30], [31, 150], [151, 1200]);
  let day = start;
  const transactions = [];
  for (let i = 0; i < n; i++) {
    if (rng.chance(0.3)) day += 1;
    const credit = rng.chance(0.2);
    const amount = credit ? rng.int(1000, 500000) : -rng.int(50, 60000);
    transactions.push({ date: isoDate(day), description: capitalise(sentence(rng, 2, 7).slice(0, -1)), amountCents: amount });
  }
  return {
    kind: "statement" as const,
    id: `ST-${String(index).padStart(9, "0")}`,
    customer: party(rng),
    account: digits(rng, 12),
    currency: rng.pick(CURRENCIES),
    period: { from: isoDate(start), to: isoDate(day) },
    openingBalanceCents: rng.int(-200000, 2000000),
    overdue: rng.chance(0.08),
    transactions,
    notices: Array.from({ length: rng.int(0, 3) }, () => paragraph(rng, 1, 4)),
  };
}

function letter(rng: Rng, index: number) {
  return {
    kind: "letter" as const,
    id: `LT-${String(index).padStart(9, "0")}`,
    recipient: party(rng),
    date: isoDate(rng.int(0, 364)),
    subject: sentence(rng, 3, 9).slice(0, -1),
    paragraphs: Array.from({ length: rng.int(2, 8) }, () => paragraph(rng, 2, 6)),
    signOff: `${capitalise(syllableWord(rng, 1, 2))} ${capitalise(syllableWord(rng, 2, 3))}`,
    attachments: Array.from({ length: rng.int(0, 2) }, () => `${capitalise(sentence(rng, 2, 4).slice(0, -1))}.pdf`),
  };
}

function policy(rng: Rng, index: number) {
  const coverages = Array.from({ length: skewed(rng, [3, 12], [13, 30], [31, 120]) }, (_, i) => ({
    code: `C${String(i + 1).padStart(3, "0")}`,
    description: capitalise(sentence(rng, 3, 14).slice(0, -1)),
    limitCents: rng.int(1, 5000) * 10000,
    excessCents: rng.int(0, 100) * 2500,
    premiumCents: rng.int(500, 250000),
  }));
  const clauses = Array.from({ length: skewed(rng, [5, 15], [16, 40], [41, 120]) }, (_, i) => ({
    number: `${Math.floor(i / 10) + 1}.${(i % 10) + 1}`,
    heading: capitalise(sentence(rng, 2, 6).slice(0, -1)),
    text: Array.from({ length: rng.int(1, 3) }, () => paragraph(rng, 1, 5)),
  }));
  return {
    kind: "policy" as const,
    id: `PO-${String(index).padStart(9, "0")}`,
    holder: party(rng),
    policyNumber: `${digits(rng, 3)}-${digits(rng, 7)}`,
    effectiveFrom: isoDate(rng.int(0, 364)),
    currency: rng.pick(CURRENCIES),
    coverages,
    clauses,
  };
}

function catalogue(rng: Rng, index: number) {
  const sectionCount = rng.int(2, 20);
  const budget = skewed(rng, [40, 200], [201, 800], [801, 4000]);
  const perSection = Math.max(1, Math.floor(budget / sectionCount));
  const sections = Array.from({ length: sectionCount }, () => ({
    title: capitalise(sentence(rng, 1, 3).slice(0, -1)),
    intro: paragraph(rng, 1, 3),
    items: Array.from({ length: rng.int(Math.max(1, perSection >> 1), perSection + (perSection >> 1)) }, () => ({
      sku: `${syllableWord(rng, 1, 1).toUpperCase()}-${digits(rng, 6)}`,
      name: productName(rng),
      description: sentence(rng, 6, 30),
      priceCents: rng.int(99, 250000),
      unit: rng.pick(["each", "box of 10", "pack of 50", "metre", "kg", "pair"]),
    })),
  }));
  return {
    kind: "catalogue" as const,
    id: `CA-${String(index).padStart(9, "0")}`,
    region: capitalise(syllableWord(rng, 2, 3)),
    title: capitalise(sentence(rng, 2, 5).slice(0, -1)),
    currency: rng.pick(CURRENCIES),
    sections,
  };
}

export type DocRecord = ReturnType<typeof statement> | ReturnType<typeof letter> | ReturnType<typeof policy> | ReturnType<typeof catalogue>;

export function generateRecord(seed: number, index: number, only?: Kind): DocRecord {
  const kind = only ?? kindOf(seed, index);
  const rng = new Rng(seed, STREAM_BODY + KINDS.indexOf(kind), index);
  switch (kind) {
    case "statement": return statement(rng, index);
    case "letter": return letter(rng, index);
    case "policy": return policy(rng, index);
    case "catalogue": return catalogue(rng, index);
  }
}
