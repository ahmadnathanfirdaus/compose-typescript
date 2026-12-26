import type { Edit } from "./edits.ts";
import { layoutOf, lineEnd, lineStart } from "./layout.ts";
import { meaningOf, usesOf, type Node, type Source } from "./tree.ts";

export interface Import {
  name: string;
  from: string;
  isType?: boolean;
}

const isListed = (statement: Node): boolean =>
  statement.type === "ImportDeclaration" && statement.specifiers.length > 0 && statement.specifiers.every((s: Node) => s.type === "ImportSpecifier");
const textOf = (code: string, node: Node): string => code.slice(node.start, node.end);
/** `type Color` is sorted as Color. */
const sortKey = (text: string): string => text.replace(/^type\s+/, "");
/** Editors and linters do not agree about capital letters, so a list is sorted when it follows one of the usual orders. */
const ORDERS = [(a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0), (a: string, b: string) => a.localeCompare(b, "en", { sensitivity: "base" })];

const intoList = (code: string, statement: Node, names: string[]): Edit[] => {
  const { specifiers } = statement as unknown as { specifiers: Node[] };
  const texts = specifiers.map((s) => sortKey(textOf(code, s)));
  const order = ORDERS.find((compare) => texts.every((text, i) => !i || compare(texts[i - 1], text) <= 0));
  const isPerLine = specifiers.length > 1 && specifiers.every((s, i) => !i || code.slice(specifiers[i - 1].end, s.start).includes("\n"));
  const between = isPerLine ? code.slice(specifiers[0].end, specifiers[1].start) : ", ";
  const inserts = new Map<number, string[]>();
  for (const name of [...names].sort(order)) {
    const before = order ? specifiers.findIndex((_, i) => order(sortKey(name), texts[i]) < 0) : -1;
    const at = before < 0 ? specifiers.length : before;
    inserts.set(at, [...(inserts.get(at) ?? []), name]);
  }
  return [...inserts].map(([at, list]) => {
    if (at === specifiers.length) return { start: specifiers.at(-1)!.end, end: specifiers.at(-1)!.end, text: list.map((name) => between + name).join("") };
    return { start: specifiers[at].start, end: specifiers[at].start, text: list.map((name) => name + between).join("") };
  });
};

/** The edits that import these names. A name that is there already needs none. Say `code` for a file that is still empty. */
export const addImports = (source: Source, wanted: Import[]): Edit[] => {
  const { code, ast } = source;
  const missing = wanted.filter(({ name }, i) => !meaningOf(source, name) && wanted.findIndex((w) => w.name === name) === i);
  if (!missing.length) return [];
  const { eol, semi, quote } = layoutOf(source);
  const imports = (ast.body as Node[]).filter(({ type }) => type === "ImportDeclaration");
  const edits: Edit[] = [];
  const lines: string[] = [];

  for (const from of [...new Set(missing.map((m) => m.from))].sort()) {
    const names = missing.filter((m) => m.from === from);
    const isTypeOnly = names.every(({ isType }) => isType);
    const fits = imports.filter((i) => i.source.value === from && isListed(i));
    const statement = fits.find((i) => i.importKind !== "type") ?? (isTypeOnly ? fits[0] : undefined);
    if (statement) {
      edits.push(...intoList(code, statement, names.map(({ name, isType }) => (isType && statement.importKind !== "type" ? `type ${name}` : name))));
      continue;
    }
    const list = names.map(({ name, isType }) => (isType && !isTypeOnly ? `type ${name}` : name)).sort((a, b) => ORDERS[0](sortKey(a), sortKey(b)));
    lines.push(`import ${isTypeOnly ? "type " : ""}{ ${list.join(", ")} } from ${quote}${from}${quote}${semi}`);
  }
  if (!lines.length) return edits;

  // The framework comes first in most files, so its other entries go right behind it.
  const framework = imports.filter((i) => /^compose-typescript(\/|$)/.test(i.source.value)).at(-1);
  if (framework) {
    const at = lineEnd(code, framework.end);
    return [...edits, { start: at, end: at, text: lines.map((line) => eol + line).join("") }];
  }
  const first = imports[0] ?? ast.body[0];
  const comment = first?.leadingComments?.[0];
  const at = first ? lineStart(code, imports[0] ? first.start : (comment?.start ?? first.start)) : code.length;
  const isOnlyImport = !imports.length && Boolean(first);
  return [...edits, { start: at, end: at, text: lines.map((line) => line + eol).join("") + (isOnlyImport ? eol : "") }];
};

/** The edits that take names out of their imports, unless something that stays uses them. */
export const dropImports = (source: Source, names: string[], stays: (use: Node) => boolean): Edit[] => {
  const { code } = source;
  const unused = new Set(names.filter((name) => meaningOf(source, name) && !usesOf(source, name).some(stays)));
  return (source.ast.body as Node[]).filter(isListed).flatMap((statement): Edit[] => {
    const { specifiers } = statement as unknown as { specifiers: Node[] };
    const isUnused = (s: Node | undefined): boolean => unused.has(s?.local.name);
    if (!specifiers.some(isUnused)) return [];
    if (specifiers.every(isUnused)) {
      const end = lineEnd(code, statement.end);
      return [{ start: lineStart(code, statement.start), end: end + (code[end] === "\r" ? 2 : code[end] === "\n" ? 1 : 0), text: "" }];
    }
    return specifiers.flatMap((s, i): Edit[] => {
      // Several in a row go together, because each shares a comma with the next.
      if (!isUnused(s) || isUnused(specifiers[i - 1])) return [];
      const next = specifiers.findIndex((other, j) => j > i && !isUnused(other));
      return [next < 0 ? { start: specifiers[i - 1].end, end: specifiers.at(-1)!.end, text: "" } : { start: s.start, end: specifiers[next].start, text: "" }];
    });
  });
};
