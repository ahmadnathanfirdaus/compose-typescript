import { walk, type Node, type Source } from "./tree.ts";

/** How the file is written, so that new code looks the same. */
export interface Layout {
  /** One step of indentation. */
  unit: string;
  eol: string;
  semi: string;
  quote: string;
}

export const layoutOf = ({ code, ast }: Source, given: { unit?: string } = {}): Layout => {
  const statements: Node[] = [];
  let quote = "";
  walk(ast, (node) => {
    if (statements.length < 50 && /^(Import|Variable|Export\w*)Declaration$|^ExpressionStatement$/.test(node.type)) statements.push(node);
    if (!quote && node.type === "Literal" && typeof node.value === "string") quote = code[node.start];
    return statements.length < 50 || !quote;
  });
  const withSemi = statements.filter(({ end }) => code[end - 1] === ";").length;
  return {
    unit: given.unit ?? /\n([ \t]+)\S/.exec(code)?.[1] ?? "  ",
    eol: code.includes("\r\n") ? "\r\n" : "\n",
    semi: !statements.length || withSemi * 2 >= statements.length ? ";" : "",
    quote: quote || '"',
  };
};

export const lineStart = (code: string, at: number): number => code.lastIndexOf("\n", at - 1) + 1;
export const lineEnd = (code: string, at: number): number => {
  const end = code.indexOf("\n", at);
  return end < 0 ? code.length : code[end - 1] === "\r" && end > at ? end - 1 : end;
};
export const indentAt = (code: string, at: number): string => /^[ \t]*/.exec(code.slice(lineStart(code, at)))![0];
export const isOneLine = (code: string, start: number, end: number): boolean => !code.slice(start, end).includes("\n");

/**
 * Moves the lines of a range from one indentation to another. The first line is left alone, because the range starts after its spaces.
 * Lines inside a template literal are part of a text, so they stay as they are.
 */
export const reindent = ({ code, ast }: Source, start: number, end: number, from: string, to: string): string => {
  if (from === to) return code.slice(start, end);
  const texts: Node[] = [];
  walk(ast, (node) => {
    if (node.end <= start || node.start >= end) return false;
    if (node.type === "TemplateElement" && !isOneLine(code, node.start, node.end)) texts.push(node);
  });
  let result = "";
  let at = start;
  while (at < end) {
    const next = code.indexOf("\n", at) + 1 || code.length;
    const line = code.slice(at, Math.min(next, end));
    const isText = texts.some((text) => text.start < at && text.end >= at);
    if (at === start || isText || !line.trim()) result += line;
    else result += line.startsWith(from) ? to + line.slice(from.length) : line;
    at = next;
  }
  return result;
};
