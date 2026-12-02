// Layout failures that are the document's fault, not the engine's: a row
// taller than a page, rules that cannot be satisfied. Each has a stable
// code so conformance fixtures and the designer can match on it.

export type LayoutErrorCode = "ROW_TOO_TALL" | "BLOCK_TOO_TALL" | "BAD_RULES" | "OVERFULL";

export class LayoutError extends Error {
  readonly code: LayoutErrorCode;

  constructor(code: LayoutErrorCode, message: string) {
    super(`${code}: ${message}`);
    this.name = "LayoutError";
    this.code = code;
  }
}
