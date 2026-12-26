import type { Token } from "./highlight.ts";

/** Part of a line of text. A plain string is text without anything special. */
export type Inline =
  | string
  | { kind: "code"; text: string }
  | { kind: "strong"; text: string }
  | { kind: "link"; text: string; href: string; isCode?: boolean };

/** One option or argument of a component, as its type says. */
export interface OptionRow {
  name: string;
  type: string;
  required: boolean;
  doc: Inline[];
}
export interface ComponentReference {
  name: string;
  /** The line that imports it. */
  from: string;
  /** Arguments in order, e.g. "props, content". */
  call: string;
  doc: DocBlock[];
  /** One table per argument that is an object; the other arguments are in a table of their own. */
  tables: { title: string; rows: OptionRow[] }[];
}

export type DocBlock =
  | { kind: "text"; content: Inline[] }
  | { kind: "code"; language: string; title?: string; tokens: Token[] };

/** What a theme and `colors` and `parts` can change about one kind of component. */
export interface LookReference {
  /** Its name in ComposeUiTheme({ components }). */
  name: string;
  doc: Inline[];
  /** Which of `shape`, `textStyle`, and `contentPadding` it has. */
  options: string[];
  colors: { name: string; doc: Inline[] }[];
  parts: { name: string; doc: Inline[] }[];
}
/** A component whose page is on the other site now. */
export interface MovedComponent {
  name: string;
  href: string;
  doc: Inline[];
}

export type Block =
  | DocBlock
  | { kind: "heading"; level: 2 | 3; id: string; text: string }
  | { kind: "note"; content: Inline[] }
  | { kind: "list"; isOrdered: boolean; items: Inline[][] }
  | { kind: "table"; head: Inline[][]; rows: Inline[][][] }
  | { kind: "example"; id: string; tokens: Token[] }
  | { kind: "advice"; dos: Inline[][]; donts: Inline[][] }
  | { kind: "looks"; looks: LookReference[] }
  | { kind: "moved"; components: MovedComponent[] }
  | { kind: "component"; id: string; component: ComponentReference };

/** One page of text, ready to be shown. */
export interface Article {
  title: string;
  description: string;
  blocks: Block[];
}

/** Text of a line without its marks, for search and for names. */
export const plainText = (content: readonly Inline[]): string => content.map((part) => (typeof part === "string" ? part : part.text)).join("");

export interface OutlineItem {
  id: string;
  text: string;
  level: 2 | 3;
  /** A name from the code. */
  isCode: boolean;
}
/** The headings that the outline of a page shows. */
export const outlineOf = (blocks: readonly Block[]): OutlineItem[] =>
  blocks.flatMap((block): OutlineItem[] => {
    if (block.kind === "heading") return [{ id: block.id, text: block.text, level: block.level, isCode: false }];
    if (block.kind === "component") return [{ id: block.id, text: block.component.name, level: 3, isCode: true }];
    return [];
  });
