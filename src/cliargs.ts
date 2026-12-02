// Tiny flag parser shared by the command-line tools: --name value and
// --flag. Unknown flags are an error so typos never silently change a run.

export type Flags = Record<string, string | true>;

export function parseFlags(argv: readonly string[], known: readonly string[]): Flags {
  const out: Flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (!a.startsWith("--")) throw new Error(`unexpected argument ${a}`);
    const name = a.slice(2);
    if (!known.includes(name)) throw new Error(`unknown flag --${name} (known: ${known.map((k) => "--" + k).join(" ")})`);
    const next = argv[i + 1];
    if (next !== undefined && !next.startsWith("--")) {
      out[name] = next;
      i++;
    } else {
      out[name] = true;
    }
  }
  return out;
}

export function intFlag(flags: Flags, name: string, fallback: number): number {
  const v = flags[name];
  if (v === undefined) return fallback;
  const n = Number(v);
  if (typeof v !== "string" || !Number.isSafeInteger(n) || n < 0) throw new Error(`--${name} needs a non-negative integer`);
  return n;
}

export function strFlag(flags: Flags, name: string, fallback: string): string {
  const v = flags[name];
  if (v === undefined) return fallback;
  if (typeof v !== "string") throw new Error(`--${name} needs a value`);
  return v;
}
