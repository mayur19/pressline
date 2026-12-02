// Tables that break across pages: repeated headers, rows that must not
// split, and carried-forward subtotals at the bottom of each page and the
// top of the next. SPEC §8.

import { notImplemented } from "../notimpl.js";

export interface TableRow {
  readonly height: number;
  /** Amount in minor units (cents) summed into the carried-forward subtotal. */
  readonly amount: number;
  readonly keepWithNext: boolean;
}

export interface TableSplitInput {
  readonly headerHeight: number;
  readonly repeatHeader: boolean;
  /** Height reserved for the "carried forward" line on every page but the last, 0 for none. */
  readonly carryLineHeight: number;
  /** Space available on the first page, then on every later page. */
  readonly firstPageHeight: number;
  readonly pageHeight: number;
  readonly rows: readonly TableRow[];
}

export interface TablePage {
  readonly rows: readonly number[];
  /** Running total of `amount` up to and including the last row on this page. */
  readonly carried: number;
}

export function splitTable(_input: TableSplitInput): TablePage[] {
  return notImplemented("PL-803", "table splitting with repeated headers and carried-forward totals");
}
