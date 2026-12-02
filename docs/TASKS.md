# Pressline tasks

This is the full list of work between today's starter and a Pressline that meets
every bar in docs/SPEC.md §11. Tasks are grouped by milestone, and each task has
a size:

| Size | Meaning |
|---|---|
| S | contained change in one area |
| M | a feature with its tests |
| L | a subsystem, or a feature with tricky correctness or performance |
| XL | a hard subsystem that cuts across the engine |

"Done when" is the acceptance test. A task is not done because code exists.
It is done when its acceptance test passes and `npm test`, `npm run conform` and
`npm run determinism` show no regressions.

Some ground rules:
- Keep every fixture answer hand-checkable. Add fixtures freely, but never edit
  an expected answer to match the engine. If you think a fixture is wrong, prove
  it from the SPEC rules in the commit message.
- Budget numbers in `budgets/budgets.json` may be tightened, never loosened.
- Generated data only. No real names, addresses or documents in fixtures.

---

## M01 Template language

### PL-101 Lexer with exact positions (M)
Tokenise §3.1: identifiers, strings with escapes, lengths with units, numbers, comments, braces and interpolation segments inside paragraph strings. Every token carries a line/column span. Done when: golden token dumps for the four templates in `templates/` match, and each lexical error (unterminated string, bad unit, stray character) reports the exact position.

### PL-102 Recursive-descent parser (L)
Parse the §3.2 grammar into the AST in `src/template/ast.ts`, including expression precedence, interpolated strings and nested `if`/`for`/`table`. Done when: all four example templates parse, and 40 malformed templates each fail with the expected error code at the expected line and column.

### PL-103 Error recovery in the parser (M)
After an error, resynchronise at the next node keyword so one pass reports every independent error. Done when: a template with five separate mistakes reports exactly those five, in order, with no cascade errors.

### PL-104 Record schema format (M)
Define a schema format (field names, types, lists, optional fields) and write schemas for the four generated record kinds. Done when: each schema validates 10,000 generated records of its kind, and a mutated record (missing field, wrong type) is rejected with a path to the bad field.

### PL-105 Schema inference from samples (M)
Infer a schema from a sample of NDJSON records, marking fields optional when absent from some records. Done when: inference over 5,000 generated records of each kind gives a schema equal to the hand-written one from PL-104.

### PL-106 Expression evaluator (M)
Evaluate checked expressions against a record: paths, arithmetic on integers and decimals, comparisons, boolean logic, function calls. Done when: a table-driven test of 150 expressions against generated records passes, including integer overflow beyond 2^53 rejected at check time for money paths.

### PL-107 Interpolation and text assembly (S)
Build paragraph text from literal segments and expression results using the §4 formatting rules. Done when: interpolated strings with escapes `\{` and `\}` round-trip, and missing optional fields render as empty without error.

### PL-108 Template printer with exact round-trip (L)
Keep trivia (comments, whitespace) attached to the AST so printing an unedited template reproduces it byte for byte, and printing after an edit changes only the edited nodes. Done when: round-trip holds for every template in the repo plus 500 generated templates (PL-116), and a single property edit yields a one-hunk text diff.

### PL-109 Type system for the checker (M)
Types for strings, integers, money (minor units), dates, booleans, lists and records, with the conversions allowed by §4. Done when: the type rules are written up as a table in SPEC §3.3 and unit tests cover each allowed and forbidden conversion.

### PL-110 Template type checker (L)
Check a template against its schema per §3.3: path resolution, list/boolean/function typing, style existence, `row`/`page`/`pages` scoping, table width feasibility. Done when: the four templates check clean, and 60 broken templates each give the expected error code and position.

### PL-111 Style resolution and inheritance (M)
Resolve style properties with defaults, and allow `style x from y` inheritance without cycles. Done when: a cycle is reported with both style names, and resolved styles for the example templates match a golden file.

### PL-112 Compile templates to a render plan (L)
Lower a checked template into a flat plan of instructions that the renderer runs per record, with constant folding and per-template caching of fonts and measured literals. Done when: rendering 10,000 letters from the plan does no AST walking, as shown by a profile, and plans are equal for equal sources.

### PL-113 Template versioning and identity (S)
Give each template a content hash covering source, fonts and schema, written into each output bundle's metadata. Done when: changing any input changes the hash, and nothing else does.

### PL-114 Include and partials (M)
Allow `include "address-block.ptl"` with its own parameters, checked once and expanded at compile time, with no recursion. Done when: an include cycle is a check error naming the chain, and the letter template rewritten with a shared address partial renders identically.

### PL-115 Conditional page masters (M)
Let a template declare first-page and continuation-page layouts (different margins, header/footer) chosen per page. Done when: a statement whose first page has a letterhead area and whose later pages do not paginates correctly in a hand-checked fixture.

### PL-116 Template fuzzer (M)
Generate random valid and invalid templates from the grammar for parser, checker and printer testing. Done when: 100,000 generated templates run through parse → print → parse without a crash or round-trip mismatch.

## M02 Binding and formatting

### PL-201 Money formatting (S)
Implement `money(cents, currency)` exactly as §4, including negative amounts and large values. Done when: a table of 80 hand-written cases passes.

### PL-202 Date formatting (S)
Implement `date(iso)` without touching the process time zone or locale. Done when: tests pass under three different `TZ` settings, and invalid dates are check-time errors where the input is literal and render-time errors with the record id otherwise.

### PL-203 Decimal arithmetic for template expressions (M)
Exact decimal arithmetic for rates and percentages shown in policies, with banker's rounding only where SPEC says so. Done when: 200 arithmetic cases match hand-computed answers, and no expression path ever uses binary floating point for money.

### PL-204 Record streaming reader (M)
Read NDJSON from a file or stdin with bounded memory, exact line numbers in errors, and BOM and CRLF handling. Done when: a 2 GB generated file streams with flat memory, and a malformed line reports its line number and byte offset.

### PL-205 Per-record validation in the batch (M)
Validate each record against the schema before rendering and route failures to a reject file with reasons, without stopping the batch. Done when: a batch with 1% corrupted records renders the rest and writes a reject file listing exactly the corrupted ones.

### PL-206 Field-level fallbacks (S)
Support `value x or "n/a"` style fallbacks for optional fields in the language and checker. Done when: checker accepts fallbacks only for optional fields, and rendering matches fixtures.

### PL-207 Sorting and grouping in tables (M)
Allow `table ... sort by row.date` and `group by row.category` with group subtotals that interact correctly with page splits. Done when: grouped catalogue tables produce hand-checked subtotals, and carried-forward totals still match §8.3.

### PL-208 Number and percentage formatting (S)
Add `number(x, decimals)` and `percent(x, decimals)` with fixed separators. Done when: 60 table cases pass.

### PL-209 Text transforms and truncation (M)
`upper`, `lower`, `truncate(s, n)` working on grapheme clusters rather than code units, so combining marks are never split. Done when: tests with combining sequences and emoji pass.

### PL-210 Binding performance (M)
Make binding allocation-light: precompiled path accessors, no per-record closures. Done when: binding 1,000,000 statements without layout takes under 6 seconds on one core.

## M03 Fonts

### PL-301 TrueType table directory and core tables (L)
Parse the offset table and `head`, `hhea`, `maxp`, `hmtx`, `post`, `name` and `OS/2`, validating every offset and length against the file size. Done when: the generated house fonts (PL-318) and 20 deliberately truncated or corrupted variants either parse correctly or fail with a clear error, never with an out-of-range read.

### PL-302 cmap formats 4 and 12 (M)
Look up glyphs for BMP and supplementary code points, preferring the Windows Unicode subtables. Done when: every code point mapped in the house fonts resolves to the right glyph, and fuzzed cmaps never crash.

### PL-303 loca and glyf reading (M)
Read simple and composite glyph outlines, bounding boxes and component references, supporting both short and long `loca`. Done when: outlines for all glyphs in the house fonts decode, and composite glyph component lists match a golden file.

### PL-304 Pair kerning from kern and GPOS (L)
Read the `kern` format 0 table and `GPOS` lookup type 2 (formats 1 and 2, with class definitions and coverage), and expose `kerning(left, right)`. Done when: kerning pairs from a generated test font with known pairs come back exactly, including class-based pairs.

### PL-305 Font metrics adapter for layout (S)
Wrap a parsed font in the `FontMetrics` interface with kerning-aware measurement. Done when: measuring strings matches hand sums of advances plus kerning for 50 strings.

### PL-306 Font registry and fallback chains (M)
Map family/style names used in templates to font files, with a fallback chain per style for missing glyphs. Done when: a paragraph mixing Latin, Greek and Cyrillic picks the right face per character and the choice is reported in a debug dump.

### PL-307 Glyph usage tracking per document (M)
Record which glyphs each document uses, per font, during layout, cheaply enough to leave on in batch runs. Done when: tracking costs under 3% of render time on the statement benchmark.

### PL-308 Font cache shared across workers (M)
Parse each font once per worker and share immutable parsed tables. Done when: worker start-up with four fonts takes under 40 ms and memory per worker for fonts is under 8 MiB.

### PL-309 Composite glyph closure (M)
Compute the transitive set of glyphs needed for a subset, including composite components and `.notdef`. Done when: closure on a generated font with nested composites matches a hand-made answer.

### PL-310 TrueType subsetting with composite glyph closure (L)
Write a subset font with densely renumbered glyphs, rewritten `loca`, `glyf` (updating component glyph ids), `hmtx`, `cmap` and `post`, plus recomputed checksums and `checkSumAdjustment`. Done when: subsets reopen in the PL-301 reader with identical outlines for kept glyphs, Chrome renders a PDF using them correctly, and the same glyph set always gives identical bytes.

### PL-311 Subset naming and tags (S)
Generate the six-letter subset tag from a hash of the glyph set so it is deterministic. Done when: tags are stable across runs and differ for different glyph sets.

### PL-312 Width arrays for CID fonts (M)
Build compact `W` arrays (ranges and runs) from used glyphs. Done when: the arrays round-trip to the same widths, and their size is within 10% of an optimal encoding on the statement corpus.

### PL-313 ToUnicode CMap generation (M)
Emit a ToUnicode CMap mapping glyph ids back to text, handling ligatures as multi-character mappings. Done when: text copied from Chrome's viewer on 20 sample documents equals the source text.

### PL-314 Font file validation report (S)
A CLI that checks a font for the tables and features Pressline needs and prints what is missing. Done when: it flags each of 10 deliberately broken fonts correctly.

### PL-315 Hinting removal and table pruning (M)
Drop hinting instructions and tables not needed for print (`fpgm`, `prep`, `cvt `, `hdmx`, `VDMX`) from subsets. Done when: average subset size on statements falls by at least 25% with identical rendering in Chrome.

### PL-316 Outline description format for house fonts (L)
Design a compact source format for glyph outlines (contours of on- and off-curve points, advance, side bearings, composites) and write the parser. Done when: the format can describe Latin-1 glyphs, and a round trip from description to glyf to description is exact.

### PL-317 House font glyph set (XL)
Author outline descriptions for Pressline Sans and Pressline Serif, regular and bold, covering Latin-1, the euro sign, dashes and quotes, the fi/fl ligatures and tabular figures, with kerning classes. Done when: all four faces render a specimen sheet legibly in Chrome, and every character used by the generator has a glyph.

### PL-318 Programmatic house font generation (L)
Assemble complete TrueType files from the outline descriptions: all required tables, `cmap` 4 and 12, `GPOS` kerning, and valid checksums. Done when: the generated fonts pass PL-314, load in Chrome via a test page, and are byte-identical across runs.

### PL-319 Bold and italic synthesis fallback (M)
When a template asks for a weight or slant that is missing, synthesise it (stroke emboldening and shear) and warn. Done when: synthesised text measures consistently with what is drawn, and a warning names the template and style.

### PL-320 Font licensing guard (S)
Refuse to embed a font whose `OS/2.fsType` forbids embedding, with a clear error. Done when: test fonts with each fsType setting behave per the OpenType rules.

## M04 Shaping and text

### PL-401 Line-break opportunities (L)
Find break opportunities for the item builder following the core of the Unicode line breaking algorithm: spaces, hyphens, slashes, punctuation, non-breaking spaces and numbers with separators. Done when: 300 hand-checked strings, including money amounts, dates and references like `AB-1234/56`, break only where they should.

### PL-402 Ligatures fi, fl, ffi (M)
Substitute ligature glyphs when the font has them and the style allows, keeping text extraction correct. Done when: measured widths account for ligatures, and ToUnicode maps ligatures back to their letters.

### PL-403 Kerning in measurement and output (M)
Apply pair kerning in item widths and emit it in content streams with `TJ` adjustments. Done when: drawn glyph positions in Chrome match layout positions within 0.01pt on test documents.

### PL-404 Soft hyphens and non-breaking spaces (S)
Honour U+00AD as a hyphenation point and U+00A0 as unbreakable glue. Done when: fixtures with both pass.

### PL-405 Tab stops and leaders (M)
Support left, right, centre and decimal tab stops with dot leaders for tables of contents and price lists. Done when: catalogue index lines align in hand-checked fixtures.

### PL-406 Mixed styles inside a paragraph (L)
Allow inline spans with different fonts, sizes and weights in one paragraph, with correct baselines and line heights. Done when: a paragraph mixing 9pt, 12pt and bold spans lays out with hand-checked line heights.

### PL-407 Unicode normalisation (M)
Normalise text to NFC before shaping, using tables generated into the repo from a pinned data file the project produces. Done when: decomposed and composed input render identically.

### PL-408 Grapheme cluster segmentation (M)
Segment text into grapheme clusters for truncation, hyphenation and cursor movement in the designer. Done when: 200 segmentation cases with combining marks and emoji sequences pass.

### PL-409 Superscript, subscript and small caps (M)
Font-driven where available, synthesised otherwise, for footnote marks and policy references. Done when: positions and sizes match the SPEC numbers in fixtures.

### PL-410 Text decoration (S)
Underline and strike-through using font metrics for position and thickness. Done when: lines are drawn at the font's `post` underline position in output.

## M05 Paragraph breaking

### PL-501 Item builder with hyphenation and spans (M)
Extend `buildItems` to insert flagged hyphen penalties from the hyphenator, handle inline spans and break opportunities from PL-401. Done when: item dumps for 30 paragraphs match golden files.

### PL-502 Active-node search core (L)
Data structures for total-fit breaking: the active list, break candidates, cumulative widths, stretch and shrink sums, so each line's ratio is computed in O(1). Done when: a property test shows the computed ratios equal brute-force sums on 10,000 random paragraphs.

### PL-503 Total-fit paragraph breaking (XL)
Implement §5.3 in full: badness, fitness classes, demerits, flagged-penalty demerits, tie-breaking, tolerance and the fill line. Done when: all of `tests/layout/totalfit.json` passes with the listed demerits, and a brute-force cross-check agrees on 5,000 random short paragraphs.

### PL-504 Looseness (M)
Support positive and negative looseness per §5.3.6. Done when: fixtures where looseness ±1 changes the line count pass, and impossible looseness falls back to the closest feasible count.

### PL-505 Emergency stretch and overfull fallback (M)
Second pass with emergency stretch, then first-fit with `OVERFULL` reports, as in §5.3.7. Done when: a paragraph with an unbreakable 40-character reference in a narrow column breaks as specified and the report lists the overfull line.

### PL-506 Variable measures per line (M)
Accept a list of line widths for text flowing around floats and drop caps. Done when: fixtures with a three-line indent pass.

### PL-507 Ragged and centred setting (M)
Ragged-right, ragged-left and centred modes using total-fit with ragged-specific glue so lines are evened out without justification. Done when: ragged fixtures pass and no line is stretched.

### PL-508 Justification output (M)
Turn chosen breaks into positioned glyph runs with distributed glue, using word spacing operators where possible to keep content streams small. Done when: text extracted from Chrome matches source, and justified lines end exactly at the measure.

### PL-509 Active-node pruning for long paragraphs (L)
Keep total-fit fast for very long paragraphs (policy clauses of 400+ words) by pruning hopeless active nodes without changing results. Done when: results are identical to the unpruned version on 10,000 paragraphs and a 2,000-word paragraph breaks in under 5 ms.

### PL-510 Paragraph layout cache (M)
Cache broken paragraphs by (text, style, measure) for repeated boilerplate. Done when: rendering 100,000 letters hits the cache for repeated paragraphs and output bytes are unchanged.

### PL-511 Line-breaking debug view (S)
A CLI that prints each line's ratio, badness and demerits for a paragraph. Done when: output for the fixture paragraphs matches their recorded demerits.

### PL-512 Last-line and first-line rules (M)
Minimum last-line length (avoid a single short word on its own line, using looseness) and first-line indent. Done when: hand-checked fixtures pass.

### PL-513 Hanging punctuation (M)
Optional margin protrusion of quotes, hyphens and full stops for justified text. Done when: protrusion amounts follow the SPEC table and break choice accounts for them.

### PL-514 Paragraph breaking throughput (L)
Optimise total-fit with hyphenation to meet budget B09 at full scale. Done when: B09 is MET in `npm run bench -- --scale full --only B09`.

## M06 Hyphenation

### PL-601 Pattern trie and hyphenation point search (M)
Compile patterns into a trie and find points per §5.4, including exceptions, leftMin and rightMin, and case handling. Done when: all of `tests/layout/hyphenation.json` passes.

### PL-602 Pattern file format and loader (S)
A plain text format for patterns and exceptions with comments, validated on load. Done when: malformed lines are reported with line numbers.

### PL-603 Project word list (L)
Write a hyphenated English word list of at least 8,000 words covering business, legal and product vocabulary, entirely authored for the project. Done when: the list is in the repo with a short note on how it was made, and every word in the generator vocabulary is in it.

### PL-604 Pattern generation from the word list (XL)
Build a pattern learner that derives patterns from the hyphenated word list over several levels, trading pattern count against accuracy. Done when: the generated patterns find at least 95% of the listed hyphen points with under 0.5% bad points, and generation is deterministic.

### PL-605 Hyphenation quality report (M)
Compare hyphenator output with the word list and print good, bad and missed points. Done when: the report runs in CI and its numbers are pinned in a test.

### PL-606 Compound and suffix rules (M)
Avoid breaks that leave confusing fragments (for example breaking right after a prefix that changes meaning) through an exceptions file and minimum fragment lengths per style. Done when: fixtures of awkward breaks pass.

### PL-607 Hyphenation in the item builder (M)
Insert flagged penalties of 50 with hyphen width at hyphen points, but not in words shorter than five letters, capitalised words when the style says so, or URLs and references. Done when: item dumps for 30 paragraphs match golden files.

### PL-608 Consecutive hyphen limit (S)
Allow at most N hyphenated lines in a row (default 2) via demerits and a hard check. Done when: a fixture paragraph that would hyphenate three lines in a row hyphenates only two.

### PL-609 Hyphenation cache (S)
Memoise hyphenation per word across a batch with bounded memory. Done when: cache hit rate on statements is reported and memory stays under 20 MiB.

### PL-610 Second language pattern set (L)
Add a second language using the same learner and a project-authored word list, selectable per style. Done when: per-style language selection works and the quality report meets the same thresholds.

## M07 Page composition

### PL-701 Pagination (L)
Lay out the body block by block into pages, with headers and footers per page and correct vertical spacing (space-before and space-after collapse rules). Done when: hand-checked page break positions for 20 generated letters and statements match.

### PL-702 Widow and orphan control (M)
Implement `splitParagraph` per §7.2. Done when: all `WO-*` cases in `tests/layout/keep.json` pass.

### PL-703 Widow fixing by looseness (M)
Before splitting, try looseness ±1 on the paragraph to avoid moving lines between pages. Done when: fixtures where looseness removes a widow pass.

### PL-704 Keep-with-next and keep-together pagination (L)
Implement `paginateBlocks` per §7.2. Done when: all `KP-*` cases pass, and 100,000 random block sequences never put a heading at the bottom of a page unless the page was empty.

### PL-705 Page x of y with convergence (M)
Two-pass layout for `pages`, re-running when the page count changes the header width. Done when: convergence happens within 3 passes on all generated documents, and a crafted case that would oscillate is detected and reported.

### PL-706 Page masters and margins (M)
Support A4 and Letter, margins, first and continuation masters (PL-115) and mirrored margins for duplex. Done when: content areas match hand-computed rectangles.

### PL-707 Multi-column flow (L)
Columns per §7.3, with balancing of the last page's columns and keeps per column. Done when: catalogue fixtures with two columns pass and balanced columns differ by at most one line.

### PL-708 Floats and images in flow (L)
Place images at the top of the current or next column, with text flowing around side floats using variable measures. Done when: hand-checked float positions pass and no float is placed out of order.

### PL-709 Footnotes (L)
Footnotes at the bottom of the page where they are referenced, splitting long footnotes across pages. Done when: policy clauses with footnotes paginate per fixtures.

### PL-710 Running headers from content (M)
Headers that show the current section title or the first and last item on the page (for catalogues). Done when: fixtures with section marks pass.

### PL-711 Vertical justification (M)
Optionally stretch inter-paragraph space so pages end flush at the bottom margin. Done when: pages in a justified policy end within 0.1pt of the margin.

### PL-712 Barcodes (M)
Code 128 and QR as vector paths, with a quiet zone and size checks. Done when: generated barcodes decode correctly with a decoder written for the test suite.

### PL-713 Image decoding (L)
Decode PNG (all colour types, 8 and 16 bit, interlaced) using `node:zlib`, and baseline JPEG passthrough. Done when: 40 generated test images decode to the expected pixels and JPEGs pass through unchanged.

### PL-714 Layout tree debug output (S)
Dump the page/block/line tree as JSON for any document. Done when: dumps are stable across runs and used by at least three tests.

## M08 Tables

### PL-801 Column width resolution (M)
Resolve fixed, auto and star widths per §8.1, with check-time errors for impossible tables. Done when: 30 width cases pass.

### PL-802 Cell layout and row heights (M)
Lay out cell paragraphs, padding and vertical alignment, and compute row heights. Done when: fixtures with wrapped cells pass.

### PL-803 Table splitting with repeated headers and carried-forward totals (L)
Implement `splitTable` per §8.3. Done when: all `TB-*` cases pass, and a 1,200-row statement paginates with correct carried totals on every page.

### PL-804 Carry-forward lines in output (M)
Draw "brought forward" and "carried forward" lines with the running total, formatted per §4. Done when: totals printed on each page of 1,000 generated statements equal the sum of rows above, as checked by text extraction.

### PL-805 Decimal alignment (M)
Align decimal points across a column, including negative amounts and currency symbols. Done when: drawn decimal points line up within 0.01pt.

### PL-806 Row and column spans (L)
Support rowspan and colspan, with spans never split across pages. Done when: span fixtures pass, including a rowspan that forces a page break.

### PL-807 Borders and shading (M)
Collapsed borders with defined precedence, zebra striping and header shading. Done when: fixtures render as specified in Chrome screenshots.

### PL-808 Splitting very tall rows (L)
Optionally allow a row to split between lines of its cells when it cannot fit on a page, with the cut aligned across cells. Done when: fixtures with long policy clauses in table cells pass.

### PL-809 Table footers and per-page subtotals (M)
Final footer rows plus optional per-page subtotal rows that interact correctly with carry lines. Done when: hand-checked totals pass.

### PL-810 Keep rules inside tables (M)
Keep-with-next on rows, keep a group header with its first rows, and minimum rows before and after a split. Done when: fixtures pass.

### PL-811 Streaming very long tables (L)
Lay out tables of 100,000 rows without holding them all in memory. Done when: memory stays flat on a generated 100,000-row statement and output matches the in-memory path.

### PL-812 Auto width performance (M)
Measure auto columns without laying out every cell twice. Done when: catalogue tables with auto columns render within 10% of fixed-width tables.

### PL-813 Table header continuation labels (S)
Optional "continued" label in repeated headers. Done when: the label appears on every page after the first and not on the first.

### PL-814 Table conformance fixtures, second set (M)
Write 30 more hand-checked table cases covering spans, tall rows, groups and footers. Done when: the fixtures are in `tests/layout/` with a worked explanation for each.

## M09 Render pipeline

### PL-901 Template rendering pipeline (XL)
Connect plan, binding, shaping, paragraph breaking, pagination, tables and the writer so `renderRecord` produces a full PDF for each template kind. Done when: each example template renders 1,000 generated records, all open in Chrome with the expected page counts, and determinism check D06 passes.

### PL-902 Page count prediction (M)
Report page counts per document cheaply for print-room planning without writing PDFs. Done when: predicted counts equal actual counts for 10,000 documents.

### PL-903 Render diagnostics (M)
Per document, collect warnings (overfull lines, synthesised fonts, missing glyphs) with record ids. Done when: a batch summary lists warnings by kind and the first 10 records for each.

### PL-904 Preflight checks (M)
Before writing, check for text outside the trim box, images below a resolution threshold and missing fonts. Done when: crafted bad templates trigger each check.

### PL-905 Render plan for the browser (L)
Build the engine for the browser so the designer runs the exact same layout code. Done when: designer previews and batch output for the same record give identical layout trees.

### PL-906 Document assembly hooks (M)
Insert, per document, inserts like terms pages or return slips chosen by record fields. Done when: fixtures with conditional inserts paginate correctly.

### PL-907 Duplex and blank page handling (M)
For duplex printing, pad each document to an even page count with marked blank pages. Done when: bundle page counts are even and blank pages carry the mark.

### PL-908 Address block positioning for windowed envelopes (S)
Place the address block in a fixed window area and check it fits. Done when: overlong addresses fail preflight with the record id.

### PL-909 Render error isolation (M)
A render failure for one record must not affect others in the same worker. Done when: injected failures in 1% of records leave all other output byte-identical to a clean run.

### PL-910 Golden document set (M)
Pin 40 rendered documents (layout tree and PDF hash) across the four templates as regression goldens. Done when: goldens are in the repo and checked by `npm test`.

## M10 PDF writer

### PL-1001 Multi-page PDF writer with shared resources (L)
Pages tree, shared fonts and images, per-page content streams. Done when: a 500-page generated document opens in Chrome with the right page count and text.

### PL-1002 Flate compression of streams (S)
Compress content and font streams with `node:zlib` at a fixed level so output is deterministic. Done when: compressed output is byte-identical across runs and smaller than uncompressed by at least 60% on statements.

### PL-1003 Object streams and cross-reference streams (M)
Pack non-stream objects into object streams and write a cross-reference stream. Done when: Chrome and the repo's own reader (written for tests) open the files.

### PL-1004 Content stream builder (M)
A builder for text, paths, images and graphics state with minimal redundant operators. Done when: content size on statements is within 10% of a hand-optimised version for fixtures.

### PL-1005 Embedded subset fonts (L)
Embed Type 0 / CIDFontType2 fonts from PL-310 with `W` and ToUnicode. Done when: Chrome renders text from embedded fonts and copy-paste returns the source text.

### PL-1006 Images in PDF (M)
Write decoded PNGs as Flate images with `SMask`, and pass JPEGs through with DCTDecode. Done when: images display correctly in Chrome.

### PL-1007 Outlines and links (M)
Bookmarks from headings and per document in bundles, and link annotations. Done when: outlines appear in Chrome's viewer with the right targets.

### PL-1008 Streaming PDF writer (L)
Write pages to disk as they are produced, keeping only the cross-reference data in memory. Done when: determinism check D09 passes and a 2,000-page catalogue never holds more than one page's content in memory.

### PL-1009 Bundles (M)
Concatenate many documents into one PDF with shared fonts where possible and an outline entry per document. Done when: bundles of 500 statements open in Chrome with correct total pages.

### PL-1010 Deterministic document IDs (S)
`/ID` from the content hash per §9. Done when: IDs are stable and differ for different content.

### PL-1011 Trim, bleed and crop marks (M)
Optional TrimBox and BleedBox, with crop marks drawn outside the trim. Done when: boxes are written as specified and marks are drawn at the right positions.

### PL-1012 CMYK and spot colours (M)
DeviceCMYK and Separation colour spaces from template styles. Done when: colour operators in output match style definitions in fixtures.

### PL-1013 Metadata (S)
Title and producer in the document information dictionary and XMP, without dates. Done when: metadata appears in Chrome's document properties.

### PL-1014 PDF reader for tests (L)
A small reader that parses Pressline's own output (cross-reference tables and streams, object streams, Flate) to let tests inspect pages, fonts and text. Done when: it reads every file the writer produces and extracts text that matches the source.

### PL-1015 Tagged structure for accessibility (L)
Optional tagged PDF with headings, paragraphs and table structure. Done when: the structure tree for a statement matches the layout tree in a golden file.

### PL-1016 Writer fuzzing (M)
Fuzz the writer with random page content and check every output with PL-1014 and Chrome. Done when: 10,000 random documents open without error.

## M11 Batch engine

### PL-1101 Worker-pool batch engine with ordered output (XL)
Read records, render on `worker_threads`, and write bundles in input order regardless of worker count or timing. Done when: determinism check D07 passes for 1, 2, 3 and 4 workers on 10,000 mixed documents.

### PL-1102 Backpressure and memory limits (M)
Bound in-flight documents and buffered output per worker. Done when: memory stays under budget B07 on a batch dominated by 1,200-transaction statements.

### PL-1103 Record sharding (M)
Split input into shards for workers by record index, so generation can also be sharded (`--from/--count`). Done when: sharded and unsharded runs give identical bundles.

### PL-1104 Bundle splitting policies (M)
Split output by document count, page count or a record field (such as region). Done when: each policy produces the expected bundles for generated batches.

### PL-1105 Progress reporting (S)
Documents per second, pages per second, ETA and warnings, on stderr and as JSON lines. Done when: progress output is stable and parseable.

### PL-1106 Batch manifest (M)
Write a manifest listing each document's id, bundle, page range and hash. Done when: the manifest matches the bundles for a 100,000-document run.

### PL-1107 Checkpoints (L)
Periodically record which bundles are complete and fsynced, with enough state to resume. Done when: checkpoints are written atomically and survive kill -9 at any point in tests.

### PL-1108 Checkpointed resume after a crash (XL)
Resume from the last checkpoint so the final output is byte-identical to an uninterrupted run. Done when: determinism check D08 passes with kills at 50 random points.

### PL-1109 Generator-to-renderer streaming (M)
Feed generated records straight into the batch engine without an intermediate file, for the full profile. Done when: B06 runs end to end without writing NDJSON to disk.

### PL-1110 Worker crash isolation (M)
A crashed worker is restarted and its in-flight documents are retried once, then rejected. Done when: injected worker crashes do not change other documents' output.

### PL-1111 Output file safety (S)
Write bundles to temporary names and rename on completion. Done when: no partial bundle is ever visible under its final name.

### PL-1112 Batch CLI (M)
`pressline batch --template ... --input ... --out ... --workers 4 [--resume]` with clear errors. Done when: the CLI drives all batch tests.

## M12 Determinism and conformance tooling

### PL-1201 Determinism runner coverage (M)
Extend `src/determinism` as features land so every check in SPEC §10 runs for real. Done when: all nine checks pass.

### PL-1202 Environment independence harness (S)
Run renders under several time zones, locales and Node flags and compare hashes. Done when: the harness covers at least four environments.

### PL-1203 Visual comparison via Chrome (L)
Render PDFs to images through Playwright and Chrome and compare against goldens with a stated tolerance. Done when: a single moved glyph is detected and unchanged output always matches.

### PL-1204 Conformance fixtures: paragraphs with hyphenation (M)
Add 20 total-fit cases with hyphenation penalties, worked by hand from §5.3 and §5.4. Done when: the fixtures are in the repo with worked explanations.

### PL-1205 Conformance fixtures: pagination (M)
Add 20 multi-page cases mixing headings, paragraphs and tables. Done when: the fixtures are in the repo with worked explanations.

### PL-1206 Chrome check at scale (M)
Run the Chrome check over a 5,000-document sample from each template with expected page counts. Done when: all open with the right page counts.

### PL-1207 Text extraction check (M)
Extract text from output (PL-1014) and compare with what the template should print for each record. Done when: 10,000 documents match.

### PL-1208 Conformance dashboard in the designer (S)
Show conformance, determinism and budget results in a designer panel. Done when: the panel reads the `results/*.json` files.

### PL-1209 Brute-force cross-check for total-fit (M)
An exhaustive breaker for short paragraphs used as a test oracle. Done when: it agrees with the fixtures and runs as a property test against PL-503.

### PL-1210 Fixture explanation format (S)
Each fixture carries a short worked explanation, and a CLI prints it for a failing case. Done when: all existing fixtures have explanations.

## M13 Visual designer

### PL-1301 Designer page canvas (L)
Draw pages from the layout tree on a canvas at any zoom, with element outlines and selection. Done when: the canvas matches Chrome's rendering of the same document within a stated pixel tolerance at 100% zoom.

### PL-1302 Selection and properties panel (M)
Select an element on the canvas or in an outline tree and edit its properties with validation. Done when: Playwright tests edit style, size and alignment and see the canvas update.

### PL-1303 Adding and moving elements (L)
Add paragraphs, headings, tables, images, barcodes and page breaks from the palette; drag to reorder. Done when: Playwright tests build the letter template from an empty template and the saved text equals `templates/letter.ptl` apart from comments.

### PL-1304 Live preview through the layout engine (XL)
Re-lay out only what changed and redraw affected pages. Done when: budget B11 is met in a Playwright measurement.

### PL-1305 Text editing on the canvas (L)
Edit paragraph text in place, with cursor movement by grapheme cluster and interpolation tokens shown as chips that cannot be broken. Done when: Playwright tests type, delete and move through mixed text and chips.

### PL-1306 Schema field list and binding picker (M)
Show the record schema as a field tree and bind by drag or picker, filtered by type. Done when: binding a list field to a paragraph is refused, and binding it to a table works.

### PL-1307 Expression builder (L)
Build conditions and computed values from fields, literals and §4 functions without free-form code. Done when: every expression in the example templates can be built in the UI.

### PL-1308 Table editor (L)
Edit columns, widths, alignment and carry-forward settings, with a preview of a split. Done when: Playwright tests recreate the statement table.

### PL-1309 Undo and redo (M)
Full undo history for every edit, including multi-step drags. Done when: 200 random edit sequences undo back to the original text exactly.

### PL-1310 Validate a template before publishing (M)
Run the checker on the edited template and list errors linked to their elements. Done when: publishing is blocked with errors, and clicking an error selects the element.

### PL-1311 Minimal-diff saving (M)
Save through the template printer so the text diff covers only edited nodes. Done when: a single edit in the designer produces a one-hunk diff.

### PL-1312 Template versions and diff view (M)
Keep published versions and show a side-by-side diff of source and of rendered sample pages. Done when: Playwright tests publish two versions and see both diffs.

### PL-1313 Sample record browser (M)
Pick sample records by kind and size (for example the longest statement) to preview edge cases. Done when: the browser can jump to the record with the most transactions in the dev profile.

### PL-1314 Style editor (M)
Edit named styles with live preview and warnings when a change pushes text to overflow. Done when: Playwright tests change a font size and see warnings for overfull lines.

### PL-1315 Keyboard and accessibility (M)
Full keyboard operation and screen reader labels for the designer. Done when: Playwright tests complete the letter build without a mouse.

### PL-1316 Designer robot test suite (L)
Playwright scripts covering the main editing flows, run headless. Done when: the suite runs in under five minutes and covers every M13 feature.

### PL-1317 Concurrent editing guard (S)
Detect when the template changed on disk since it was opened and refuse to overwrite. Done when: a test with two tabs shows the guard.

### PL-1318 Designer performance with large templates (M)
Stay responsive with a 200-element template and a 50-page preview. Done when: selection and property edits respond in under 50 ms in a Playwright measurement.

## M14 Performance and budgets

### PL-1401 Statement batch throughput (L)
Profile and optimise the statement path to meet budgets B01 and B02 at full scale. Done when: both are MET in a full-scale bench run.

### PL-1402 Letter batch throughput (L)
Meet budget B03 at full scale. Done when: B03 is MET.

### PL-1403 Policy batch throughput (L)
Meet budget B04 at full scale, which needs table splitting and keeps to be fast. Done when: B04 is MET.

### PL-1404 Catalogue page rate (L)
Meet budget B05 at full scale with two-column flow, barcodes and streaming output. Done when: B05 is MET.

### PL-1405 Full mixed batch (XL)
Meet budget B06: 5,000,000 mixed documents, generated on the fly, in 180 minutes on 4 cores. Done when: B06 is MET and the determinism checks still pass on a sample of the output.

### PL-1406 Worker memory (M)
Meet budget B07 during the full batch. Done when: B07 is MET.

### PL-1407 Cold start (M)
Meet budget B08 for compiling a template, loading fonts and rendering the first statement. Done when: B08 is MET.

### PL-1408 Paragraph breaking budget (M)
Benchmark harness for B09 with generated paragraphs at a 90mm measure. Done when: the harness runs at full scale and reports a real measurement.

### PL-1409 Parallel record generation (M)
Shard generation across workers and speed up serialisation to meet budget B10. Done when: B10 is MET.

### PL-1410 Designer preview benchmark (M)
Playwright harness for B11. Done when: the harness reports p95 over 200 edits.

### PL-1411 Output size (M)
Meet budget B12 through subsetting, compression and operator economy. Done when: B12 is MET.

### PL-1412 Profiling guide and tooling (S)
Scripts to capture CPU profiles of a batch and summarise hot functions. Done when: profiles of each benchmark can be captured with one command.

## M15 Server, CLI and operations

### PL-1501 Unified CLI (M)
One `pressline` entry point with subcommands for gen, check, render, batch, conform, bench and serve. Done when: every subcommand has help text and tests.

### PL-1502 Template check CLI (S)
`pressline check template.ptl --schema statement` printing errors in a compiler-style format. Done when: error output matches goldens.

### PL-1503 Template store with history (M)
Store templates and published versions in SQLite through `node:sqlite`, with the file system as the export format. Done when: publish, list, diff and restore work through the API.

### PL-1504 Render API (M)
POST a template name and a record, get a PDF, with limits on size and time. Done when: API tests cover success, check errors and limit violations.

### PL-1505 Batch jobs API (M)
Submit, monitor and cancel batch jobs from the designer. Done when: a job can be followed to completion and cancelled mid-run in tests.

### PL-1506 Configuration file (S)
A config file for font paths, output directories and defaults, validated on start. Done when: invalid configs fail with clear messages.

### PL-1507 Structured logs (S)
JSON logs with job and record ids. Done when: logs from a batch can be filtered by record id.

### PL-1508 Operator documentation (M)
Docs for running batches, resuming, reading manifests and diagnosing failures. Done when: a new operator can run the full benchmark from the docs alone.
