# Pressline

Pressline turns a template and a pile of data into personalised documents:
bank statements, insurance policies, letters and product catalogues,
millions at a time, as print-ready PDFs.

Most tools in this space either hand the layout to a browser or lean on a
PDF library and accept whatever line breaks fall out. Pressline does its own
typesetting:
- **Line breaking:** it chooses the breaks for a whole paragraph at once,
  rather than one line at a time.
- **Hyphenation:** it hyphenates from patterns the project writes itself.
- **Tables:** they split across pages, repeat their headers and carry
  running totals forward.
- **Page breaks:** it never leaves a lonely line at the top or bottom of a
  page.
- **PDF output:** it writes the PDF itself, with subset fonts embedded.

There is also a visual designer, so the people who own the wording of a
letter can change it without breaking the template.

**This is an early starter.** About 5–10% of it is built. The rest is
planned in [docs/TASKS.md](docs/TASKS.md) and specified in
[docs/SPEC.md](docs/SPEC.md).

## Where things stand

| Area | Done | Pending |
|---|---|---|
| Template language (§3) | AST types, four example templates | lexer, parser, error recovery, checker, printer with exact round-trip, compile to render plan (PL-101 to PL-116) |
| Binding and formatting (§4) | – | money, dates, decimals, streaming reader, per-record validation, grouping (PL-201 to PL-210) |
| Fonts (§6) | built-in monospace metrics (standard Courier) | TrueType reader, kerning, subsetting, embedding, generated house fonts (PL-301 to PL-320) |
| Shaping (§5) | – | line-break opportunities, ligatures, kerning, tabs, mixed styles, normalisation (PL-401 to PL-410) |
| Paragraph breaking (§5) | item model; first-fit breaker, passing 13/13 fixtures | total-fit breaking, looseness, emergency stretch, ragged modes, pruning, throughput (PL-501 to PL-514) |
| Hyphenation (§5.4) | – | pattern trie, project word list, pattern learner, quality report (PL-601 to PL-610) |
| Page composition (§7) | – | pagination, widows and orphans, keeps, page x of y, columns, floats, footnotes, barcodes, images (PL-701 to PL-714) |
| Tables (§8) | – | widths, cells, splitting with carried totals, spans, tall rows, streaming (PL-801 to PL-814) |
| PDF writer (§9) | single-page writer: Courier, classic xref, byte-identical | multi-page, compression, object streams, embedded fonts, images, outlines, streaming, bundles (PL-1001 to PL-1016) |
| Render pipeline | plain text on one page, first-fit | the real template → PDF pipeline (PL-901 to PL-910) |
| Batch engine (§10) | – | worker pool with ordered output, checkpoints, resume, sharding (PL-1101 to PL-1112) |
| Designer (§12) | server, template list, source view, plain sample preview | canvas, editing, binding, live preview, undo, validation, versions (PL-1301 to PL-1318) |
| Data | seeded generator for 5,000,000 mixed records, random access, pinned summary | parallel generation (PL-1409) |
| Bars | all four runners in place (below) | getting them to pass |

### The bars, today

| Bar | How to run | Result |
|---|---|---|
| Layout conformance, hand-checked fixtures | `npm run conform` | **13 / 69** (first-fit 13/13; total-fit 0/16, hyphenation 0/16, tables 0/10, keeps 0/14) |
| Byte-identical output | `npm run determinism` | **4 / 9** (generator and single-page renders pass; templates, batch, resume and streaming are blocked) |
| Batch speed and size budgets, 4 cores | `npm run bench -- --scale full` | **0 / 12 met** (B10 projects to 418 s against 60 s; the other 11 are blocked) |
| Output opens in Chrome with the right page count | `make chrome` | 6 / 6 single-page samples; real documents need PL-901 |

Every conformance answer in `tests/layout/` was worked out from the rules
in SPEC §5, §7 and §8 and checked by hand. The engine has to match them
exactly. Budgets only count at full scale on the reference machine;
anything smaller prints NOT ELIGIBLE.

## Stack

- **Language:** TypeScript on Node 22, ES modules, strict mode. `tsc` is the
  only build tool.
- **Engine libraries:** none. There is no PDF library, font library, layout
  engine or hyphenation package. The engine uses only Node's standard
  library, including `node:zlib` for Flate and `node:worker_threads` for the
  batch pool.
- **Designer:** plain TypeScript and DOM, no framework, served by a small
  `node:http` server.
- **Tests:** `node:test` for unit tests, and Playwright with Chrome for the
  viewer check and designer robots.
- **Storage (planned):** SQLite through `node:sqlite` for the template store.

## Getting started

```sh
npm install          # typescript, @types/node, playwright
npm run build
npm test             # unit tests
npm run conform      # layout fixtures
npm run determinism  # byte-identical output checks
npm run bench        # budgets at dev scale (never eligible)
make chrome          # render samples and open them in Chrome
npm run serve        # designer on http://127.0.0.1:4180/
```

Generate records:

```sh
node dist/src/gen/cli.js --profile dev --out out/records.ndjson --summary out/summary.json
node dist/src/gen/cli.js --from 2500000 --count 1000 --kind policy   # any slice, same bytes as a full run
```

The full profile is 5,000,000 documents, about 35 GB of NDJSON, so the
batch is meant to generate records on the fly rather than store them.

## Layout of the repo

```
src/gen            seeded record generator (statements, letters, policies, catalogues)
src/template       template language (AST today; parser, checker, printer to come)
src/font           font metrics; TrueType reading and subsetting to come
src/layout         item model, first-fit breaker; total-fit, hyphenation, keeps, tables to come
src/pdf            PDF writer (single page today)
src/render         template → PDF pipeline; plain-text path used by the checks
src/batch          worker-pool batch engine
src/conformance    fixture runner
src/determinism    byte-identical output checks
src/bench          budget harness
src/server, web    designer
templates          example templates
tests/layout       hand-checked conformance fixtures
budgets            budgets.json
docs               SPEC.md, TASKS.md
```

## Contributing

Pick a task from [docs/TASKS.md](docs/TASKS.md) and read the SPEC section
it points to. A task is done when its acceptance test passes and nothing
else regresses. Never change a fixture's expected answer to match the
code, and never loosen a budget.

## Licence

MIT. See [LICENSE](LICENSE).
