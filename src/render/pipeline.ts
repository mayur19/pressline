// Template + record -> PDF bytes. This is the heart of the product and
// none of it exists yet: binding (PL-2xx), shaping (PL-4xx), paragraph
// breaking (PL-5xx), pagination (PL-7xx), tables (PL-8xx) and the full
// writer (PL-10xx).

import { notImplemented } from "../notimpl.js";
import type { Template } from "../template/ast.js";

export interface RenderResult {
  readonly pdf: Uint8Array;
  readonly pages: number;
}

export function renderRecord(_template: Template, _record: unknown): RenderResult {
  return notImplemented("PL-901", "template rendering pipeline");
}
