// Front end of the template language: lexer, parser, checker. Errors must
// carry exact line and column so the designer can underline them.

import { notImplemented } from "../notimpl.js";
import type { Template } from "./ast.js";

export interface TemplateError {
  readonly code: string;
  readonly message: string;
  readonly line: number;
  readonly col: number;
}

export function parseTemplate(_source: string, _file = "<template>"): Template {
  return notImplemented("PL-102", "template parser");
}

/** Check a parsed template against a record schema: every path resolves, every type lines up. */
export function checkTemplate(_template: Template, _schema: unknown): TemplateError[] {
  return notImplemented("PL-110", "template type checker");
}

/** Print a template back to source; parse(print(t)) must equal t and untouched text must round-trip byte for byte. */
export function printTemplate(_template: Template): string {
  return notImplemented("PL-108", "template printer with exact round-trip");
}
