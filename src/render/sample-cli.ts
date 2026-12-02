// Writes a handful of single-page sample PDFs for the Chrome check:
//   node dist/src/render/sample-cli.js out/chrome [count]
// Each file gets a sidecar JSON with the page count Chrome should show.

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { letterOpening } from "../determinism/plainset.js";
import { renderPlainText } from "./plain.js";

async function main(): Promise<void> {
  const dir = process.argv[2] ?? "out/chrome";
  const count = Number(process.argv[3] ?? 12);
  if (!Number.isSafeInteger(count) || count <= 0) throw new Error("count must be a positive integer");
  await mkdir(dir, { recursive: true });
  for (let i = 0; i < count; i++) {
    const name = `letter-${String(i).padStart(4, "0")}`;
    await writeFile(join(dir, `${name}.pdf`), renderPlainText(letterOpening(i)));
    await writeFile(join(dir, `${name}.json`), JSON.stringify({ pages: 1 }) + "\n");
  }
  console.log(`wrote ${count} sample PDFs to ${dir}`);
}

main().catch((err: unknown) => {
  console.error(`samples: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
