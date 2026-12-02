// Syntax tree for the Pressline template language (.ptl). docs/SPEC.md §3
// has the grammar; these types are the agreed shape for the parser,
// checker, printer and designer.

export interface Span {
  readonly line: number;
  readonly col: number;
  readonly endLine: number;
  readonly endCol: number;
}

export type Expr =
  | { readonly kind: "path"; readonly parts: readonly string[]; readonly span: Span }
  | { readonly kind: "number"; readonly value: string; readonly span: Span }
  | { readonly kind: "string"; readonly value: string; readonly span: Span }
  | { readonly kind: "bool"; readonly value: boolean; readonly span: Span }
  | { readonly kind: "unary"; readonly op: "-" | "not"; readonly arg: Expr; readonly span: Span }
  | { readonly kind: "binary"; readonly op: string; readonly left: Expr; readonly right: Expr; readonly span: Span }
  | { readonly kind: "call"; readonly fn: string; readonly args: readonly Expr[]; readonly span: Span };

export type Node =
  | { readonly kind: "para"; readonly style: string | null; readonly parts: readonly (string | Expr)[]; readonly span: Span }
  | { readonly kind: "heading"; readonly level: number; readonly parts: readonly (string | Expr)[]; readonly span: Span }
  | { readonly kind: "table"; readonly source: Expr; readonly columns: readonly Column[]; readonly options: TableOptions; readonly span: Span }
  | { readonly kind: "if"; readonly test: Expr; readonly then: readonly Node[]; readonly otherwise: readonly Node[]; readonly span: Span }
  | { readonly kind: "for"; readonly name: string; readonly source: Expr; readonly body: readonly Node[]; readonly span: Span }
  | { readonly kind: "image"; readonly source: Expr; readonly widthMm: number; readonly span: Span }
  | { readonly kind: "barcode"; readonly symbology: "code128" | "qr"; readonly value: Expr; readonly span: Span }
  | { readonly kind: "pagebreak"; readonly span: Span };

export interface Column {
  readonly title: string;
  readonly width: { readonly kind: "mm"; readonly value: number } | { readonly kind: "star"; readonly weight: number } | { readonly kind: "auto" };
  readonly align: "left" | "right" | "centre" | "decimal";
  readonly value: Expr;
}

export interface TableOptions {
  readonly repeatHeader: boolean;
  readonly carryForward: Expr | null;
  readonly zebra: boolean;
}

export interface Template {
  readonly name: string;
  readonly schema: string;
  readonly page: { readonly size: "A4" | "Letter"; readonly marginsMm: readonly [number, number, number, number] };
  readonly styles: ReadonlyMap<string, StyleDef>;
  readonly header: readonly Node[];
  readonly footer: readonly Node[];
  readonly body: readonly Node[];
}

export interface StyleDef {
  readonly font: string;
  readonly sizePt: number;
  readonly leadingPt: number;
  readonly align: "left" | "right" | "centre" | "justify";
  readonly hyphenate: boolean;
  readonly spaceBeforePt: number;
  readonly spaceAfterPt: number;
}
