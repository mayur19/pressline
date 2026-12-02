// Seeded randomness with random access: the generator for record i can be
// built without generating records 0..i-1, so any slice of a 5-million
// record batch can be produced on its own and still match a full run.

export function mix32(input: number): number {
  let x = input >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d);
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b);
  x ^= x >>> 16;
  return x >>> 0;
}

/** xoshiro128** seeded from (seed, stream, index) through mix32. */
export class Rng {
  private a: number;
  private b: number;
  private c: number;
  private d: number;

  constructor(seed: number, stream: number, index: number) {
    const lo = index >>> 0;
    const hi = Math.floor(index / 0x100000000) >>> 0;
    this.a = mix32(seed ^ 0x9e3779b9) ^ mix32(lo + 0x6a09e667);
    this.b = mix32(stream ^ 0xbb67ae85) ^ mix32(hi + 0x3c6ef372);
    this.c = mix32(this.a ^ 0xa54ff53a) ^ mix32(stream + lo);
    this.d = mix32(this.b ^ 0x510e527f) ^ mix32(seed + hi) || 1;
    for (let i = 0; i < 4; i++) this.next();
  }

  next(): number {
    const result = Math.imul(rotl(Math.imul(this.b, 5), 7), 9) >>> 0;
    const t = this.b << 9;
    this.c ^= this.a;
    this.d ^= this.b;
    this.b ^= this.c;
    this.a ^= this.d;
    this.c ^= t;
    this.d = rotl(this.d, 11);
    return result;
  }

  /** Uniform in [0, 1). */
  float(): number {
    return this.next() / 0x100000000;
  }

  /** Uniform integer in [lo, hi], inclusive. */
  int(lo: number, hi: number): number {
    return lo + Math.floor(this.float() * (hi - lo + 1));
  }

  chance(p: number): boolean {
    return this.float() < p;
  }

  pick<T>(items: readonly T[]): T {
    if (items.length === 0) throw new RangeError("pick from an empty list");
    return items[Math.floor(this.float() * items.length)]!;
  }
}

function rotl(x: number, k: number): number {
  return ((x << k) | (x >>> (32 - k))) >>> 0;
}
