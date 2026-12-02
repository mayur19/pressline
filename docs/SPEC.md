# Pressline specification

This is the contract the engine is built against. Where the code and
this document disagree, this document wins and the code has a bug. Where
this document is silent, open an issue before guessing.

## 1. What Pressline does

Pressline takes a **template** (a `.ptl` file) and a stream of **records**
(NDJSON, one document per line). For each record it produces a typeset,
print-ready PDF. The engine is made of:

1. a template language with static checking (§3),
2. data binding and formatting (§4),
3. paragraph composition: shaping, total-fit line breaking, hyphenation (§5),
4. fonts: TrueType reading, subsetting and embedding (§6),
5. page composition: blocks, keeps, widows and orphans, columns (§7),
6. tables that split across pages (§8),
7. a PDF writer (§9),
8. a batch engine with byte-identical output (§10),
9. a visual designer (§12).

No third-party PDF, font, layout or hyphenation code is used. Node 22's
standard library is allowed, including `node:zlib` for Flate and
`node:worker_threads` for the pool.

## 2. Records and scale

`src/gen` generates records of four kinds: `statement`, `letter`,
`policy` and `catalogue`. Record `i` depends only on `(seed, i)`, so any
slice of a batch can be produced alone (`--from`, `--count`).

| Profile | Documents | Use |
|---|---|---|
| `dev` | 20,000 | everyday work |
| `ci` | 200,000 | pre-merge runs |
| `full` | 5,000,000 | budgets (§11) |

A mixed batch is 51% statements, 32% letters, 16% policies and 1%
catalogues. Sizes are heavy-tailed on purpose. A statement has 5–30
transactions three times in four, and up to 1,200 in 3% of cases. A
catalogue has up to 4,000 items. The full profile is about 35 GB as NDJSON.
Runs should therefore generate on the fly rather than store it.

`tests/gen/pinned-2000.json` pins the first 2,000 records of seed 1. Any
change to the generator that alters it is a breaking change and needs
the pin, the fixtures that depend on it, and this section updated
together.

## 3. Template language

### 3.1 Lexical rules

* Source is UTF-8. A `#` outside a string starts a comment to end of line.
* Identifiers: `[A-Za-z_][A-Za-z0-9_]*`.
* Strings use double quotes, or single quotes inside expressions. Escapes
  are `\"`, `\'`, `\\`, `\n`, `\{` and `\}`.
* Lengths are a number followed by a unit: `pt`, `mm`, `cm`, `in`. Bare numbers in
  length positions are an error.
* Inside a double-quoted paragraph string, `{expr}` interpolates an
  expression.

### 3.2 Grammar

```
template   = "template" ident "schema" ident page style* section*
page       = "page" ("A4" | "Letter") "margins" len len len len
             ("columns" int "gap" len)?
style      = "style" ident prop*
prop       = "font" string | "size" len | "leading" len
           | "align" ("left" | "right" | "centre" | "justify")
           | "hyphenate" | "keep-with-next" | "keep-together"
           | "space-before" len | "space-after" len
section    = ("header" | "footer" | "body") "{" node* "}"
node       = "para" ident string
           | "heading" int string
           | "table" expr tableopt* "{" column+ "}"
           | "if" expr "{" node* "}" ("else" "{" node* "}")?
           | "for" ident "in" expr "{" node* "}"
           | "image" expr "width" len
           | "barcode" ("code128" | "qr") expr
           | "pagebreak"
tableopt   = "repeat-header" | "zebra" | "carry-forward" expr
column     = "column" string "width" (len | "*" int? | "auto")
             ("left" | "right" | "centre" | "decimal")? "value" expr
expr       = or ; usual precedence: or < and < not < comparison < + - < * / < unary < call/path
path       = ident ("." ident)*
call       = ident "(" (expr ("," expr)*)? ")"
```

Inside a `table`, the name `row` is bound to the current element.
Inside headers and footers, `page` and `pages` are bound to the page
number and total pages.

### 3.3 Static checking

Every template is checked against the record schema named by `schema`
before it can render or be published from the designer:

* every path resolves to a field of the schema;
* `for` and `table` sources are lists; `if` tests are booleans;
* function arguments have the right types (§4);
* style names used by `para` exist;
* table column widths can be satisfied on the page (fixed widths fit).

Every error has a stable code, a message, and a 1-based line and column
pointing at the first character of the offending token. A template that
type-checks cannot fail at render time for type reasons. Templates are
total: no recursion, no unbounded loops, no I/O. That is what makes it
safe to let business users edit them in the designer.

### 3.4 Round-trip

`print(parse(src))` must reproduce `src` byte for byte, including
comments and whitespace, when the template was not edited. After an edit
in the designer, only the edited nodes may change in the text.

## 4. Binding and formatting

| Function | Result |
|---|---|
| `money(cents, currency)` | Fixed 2 decimals, thousands separator `,`, minus sign before the symbol: `-€1,234.50`. Symbols: EUR `€`, GBP `£`, USD `$`, CHF `CHF `, SEK `SEK `. |
| `date(iso)` | `31 Mar 2026`. English month abbreviations, no locale lookup. |
| `count(list)` | Integer length. |
| `plural(n, one, many)` | `one` when `n == 1`, otherwise `many`. |
| `upper(s)`, `lower(s)` | ASCII-only case mapping. Other characters are unchanged. |

Formatting never consults the process locale or time zone. All money is
integer minor units. Floating point never touches money.

## 5. Paragraph composition

### 5.1 Item model

A paragraph is a list of **boxes** (unbreakable material), **glue**
(stretchable space) and **penalties** (possible breaks with a cost).
An inter-word space in font size *s* has width *w* equal to the font's space
advance. Stretch is *w*/2 and shrink is *w*/3. A paragraph ends with glue of
width 0, stretch "fill" and shrink 0, then a forced break (penalty
−10000). A newline in the text is the same thing mid-paragraph. Runs of
spaces collapse to one.

### 5.2 First-fit breaking (`src/layout/greedy.ts`)

This is the baseline, and the only breaker that works today. Words go onto the line while the
natural width stays ≤ the measure. A word that is wider than the measure on its own
goes on a line by itself, and that line is marked overfull. First-fit never
hyphenates and ignores unforced penalties.

### 5.3 Total-fit breaking

The breaker chooses all of a paragraph's breaks at once to minimise the sum of
line demerits.

1. **Adjustment ratio.** For a line with natural width *W*, total stretch *Y*,
   total shrink *Z* and measure *L*:
   * r = (L − W)/Y when W < L,
   * r = (L − W)/Z when W > L,
   * r = 0 when W = L.

   A line with W < L and no stretch has r = ∞. Glue at a break is discarded,
   as is glue at the start of a line. A line ending at the paragraph's fill
   glue has r = 0 when W ≤ L, and otherwise shrinks like any other line.
2. **Badness.** b = min(10000, ⌊100·|r|³ + 0.5⌋). r = ∞ gives 10000. A line
   with r < −1 is infeasible, and so is a line whose badness exceeds the
   tolerance (default 10000).
3. **Fitness class.** r < −0.5 is tight (0), −0.5 ≤ r ≤ 0.5 is decent (1),
   0.5 < r ≤ 1 is loose (2), and r > 1 is very loose (3). The class before
   the first line counts as decent.
4. **Demerits per line.** (l + b)², with line penalty l = 10.
   * A break at a penalty p ≥ 0 adds p².
   * A break at a penalty −10000 < p < 0 subtracts p².
   * Two flagged breaks in a row add 3000.
   * Adjacent lines whose fitness classes differ by more than 1 add 100.
5. **Choice.** The breaker picks the feasible break sequence with the smallest
   total. Ties go to fewer lines. If still tied, the first break that differs
   should come later.
6. **Looseness.** A non-zero looseness asks for the feasible solution whose
   line count differs from the optimum by that amount, as close as possible.
   It is used to pull a widow back.
7. **No feasible solution.** The breaker reruns with emergency stretch (an
   extra 3pt of stretch per line). If that also fails, it falls back to
   first-fit and reports `OVERFULL` lines to the caller.
8. **Measures.** The measure may be a list of measures, one per line, with the
   last repeating. This is used for text that flows around a floated element.

`tests/layout/totalfit.json` lists the expected lines and the minimum
total demerits for each case. The values were computed exhaustively from these rules
on monospace text, where a character is 6pt at 10pt size, a space 6pt, stretch 3pt
and shrink 2pt.

### 5.4 Pattern-based hyphenation

* Words are matched lower-case and wrapped in dots: `.word.`.
* A pattern is a string of letters with optional digits between them. A
  digit between letters votes for the gap at that position.
* Every pattern that occurs in the dotted word applies its digits, and each
  gap keeps the highest value. Odd values allow a hyphen and even values
  forbid one.
* Points closer than `leftMin` (default 2) to the start or `rightMin`
  (default 3) to the end are dropped.
* An exception (`pro-ject`) replaces the pattern result for that word and
  matches ignoring case.
* A word containing anything other than letters is not hyphenated. The
  exception is an existing hyphen: each part is then hyphenated on its own,
  and the hyphen itself is always a break.
* Output keeps the original case.
* The patterns shipped with Pressline are written by the project. A tool
  builds them from a word list the project also writes. No third-party
  pattern files are used.

In the item list, a hyphen point becomes a flagged penalty of 50 with the
width of a hyphen.

## 6. Fonts

* **Reading.** The reader handles TrueType outlines (`glyf`) using the tables
  `head`, `hhea`, `maxp`, `cmap` (formats 4 and 12), `hmtx`, `loca`, `glyf`,
  `post`, `name`, `OS/2`, `kern`, and pair adjustment from `GPOS` lookup type 2.
* **Subsetting.** A subset keeps the glyphs used plus every component of
  composite glyphs, transitively, and renumbers them densely with `.notdef` at
  0. It rewrites `loca` and `glyf` and recomputes table checksums and
  `checkSumAdjustment`. The same glyph set gives the same bytes.
* **Embedding.** Fonts are embedded as Type 0 / CIDFontType2 with Identity-H
  encoding, a `W` widths array and a ToUnicode CMap, so text can be copied
  and searched.
* **Font sources.** The repo ships no font file that it cannot redistribute.
  The house faces, Pressline Sans and Pressline Serif in regular and bold,
  are generated by `generateHouseFont` from outline descriptions kept in
  the repo. Until they exist, the standard Courier font, not embedded, is the
  only face.

## 7. Page composition

### 7.1 Blocks

The body is laid out as a sequence of blocks into the page's content area,
one column at a time. Headers and footers are laid out per page, after
pagination is known, because they can show `page` and `pages`. Settling
`pages` may take a second pass, and must converge within 3.

### 7.2 Widows, orphans and keeps

Widows and orphans work in whole lines, with defaults orphans = 2 and widows = 2.

**Splitting a paragraph** of *n* lines, when *k* lines fit on the current page and
*C* lines fit on each later page:

1. If n ≤ k, the whole paragraph stays.
2. Otherwise the current page takes min(k, n − widows) lines. If that is
   fewer than `orphans`, it takes 0 and the paragraph starts on the next page.
3. While more than *C* lines remain, each page takes min(C, remaining − widows).
4. The last page takes the rest.
5. C < orphans + widows is `BAD_RULES`.

**Keep-with-next blocks** (headings) are never split.

* Before placing a chain of keep-with-next blocks, the engine measures the chain
  plus the first `orphans` lines of the block after it, or all of that block if
  it is keep-together. If that does not fit in the remaining space and the
  current page already holds something, it starts a new page.
* A keep-with-next block taller than the remaining space on an empty page is
  `BLOCK_TOO_TALL`.

**Keep-together blocks** no taller than a page start a new page rather than split.
A taller one splits like a paragraph.

**General rule:** the engine never starts a new page while the current page is
empty.

`tests/layout/keep.json` holds worked examples of all of these.

### 7.3 Columns

With `columns N gap G` the content area is split into N equal columns.
Blocks fill column 1 top to bottom, then column 2, and so on. Keeps apply
per column.

## 8. Tables

### 8.1 Column widths

Widths are resolved in this order:

1. Fixed widths are allocated first.
2. `auto` columns get their widest unbreakable content, but no more than their
   longest line.
3. Star columns share what remains in proportion to their weights.

If the fixed widths plus the minimum auto widths exceed the measure, that is a
check-time error.

### 8.2 Cells

Cells are laid out as paragraphs inside their column width. A row's height is
its tallest cell plus padding. `decimal` alignment lines up the decimal points
of every cell in the column.

### 8.3 Splitting across pages

Rows are never split. The algorithm `splitTable` runs is:

* **Space per page.** Page 0 has `firstPageHeight`. Every later page has
  `pageHeight`.
* **Header.** The header takes `headerHeight` on page 0, and on later pages
  too when `repeatHeader` is set.
* **Carry lines.** When `carryLineHeight` > 0, every page after the first
  begins with a "brought forward" line of that height. Every page that is
  not the last ends with a "carried forward" line of that height.
* **Placing rows.** Rows are placed in order. A run of rows joined by
  keep-with-next, ending at the first row without it, is placed as one
  chain. The chain fits when used + chain height + (carry line unless the
  chain ends the table) ≤ space.
* **A chain that doesn't fit:**
  * On page 0 it moves to the next page. If that leaves page 0 with no rows,
    the result still lists page 0 with no rows.
  * On any later page with no rows yet, the chain is broken and rows are
    placed one at a time.
  * A single row that does not fit on an empty later page is `ROW_TOO_TALL`.
* **Carried total.** Each page reports the running total of the rows' `amount`
  through its last row. This is the figure printed on the carry lines.
  Amounts are integers.

`tests/layout/table.json` holds worked examples.

## 9. PDF output

* **Version.** PDF 1.7, binary comment on line 2.
* **Single-page writer (exists).** Classic cross-reference table, standard
  Courier, uncompressed content.
* **Full writer:**
  * Shared resources and Flate-compressed content.
  * Object streams with a cross-reference stream.
  * Embedded subset fonts as described in §6.
  * Images: PNG decoded and re-encoded as Flate with an `SMask` for alpha.
  * Outlines from headings, and link annotations.
  * Optional trim and bleed boxes with crop marks.
  * Optional CMYK and spot colours.
* **Streaming.** A document can be written page by page to disk. A
  2,000-page catalogue must never hold more than one page's content in
  memory. The streaming and in-memory writers must produce identical bytes.
* **Bundles.** A bundle is many documents concatenated into one PDF for the
  print room, with an outline entry per document.
* **No dates, no random IDs.** `/ID`, when written, is the SHA-256 of the
  content (first 16 bytes, twice). There is no `CreationDate` unless the
  template supplies one from the record.
* **Fixed number formatting.** At most 3 decimals, trailing zeros trimmed,
  no exponents, never `-0`.

## 10. Determinism

The same template, records, fonts and options must give the same bytes:

* on every run;
* under any time zone and locale;
* with 1, 2, 3 or 4 workers;
* when a batch is killed at any point and resumed with `--resume`;
* from the streaming and in-memory writers.

`src/determinism` checks each of these. A check that needs a missing piece
of the engine reports the task that blocks it.

## 11. Bars

| Bar | Where | Today |
|---|---|---|
| Layout conformance fixtures, hand-checked | `tests/layout/*.json`, `npm run conform` | see README |
| Byte-identical output | `npm run determinism` | see README |
| Batch speed and size budgets on 4 cores | `budgets/budgets.json`, `npm run bench` | see README |
| Output opens in Chrome's viewer with the right page count | `scripts/chrome-check.mjs` | see README |

Budgets count only at full scale on the reference machine (4 cores,
16 GB, Linux, Node 22). Runs at a smaller scale print NOT ELIGIBLE.

## 12. Designer

The designer is a browser app served by `src/server`.

* **Editing.** Business users place and edit elements on a page canvas,
  bind text to schema fields picked from a list, and see a live preview
  produced by the same layout engine compiled for the browser.
* **Publishing.** Publishing requires a clean static check (§3.3). Edits go
  through the template printer so the text diff stays minimal (§3.4).
* **Safety.** There is no way to enter free-form code. Expressions are built
  from fields, literals and the §4 functions.
* **History.** Undo and redo cover every edit. Each published version is
  kept and can be diffed.
