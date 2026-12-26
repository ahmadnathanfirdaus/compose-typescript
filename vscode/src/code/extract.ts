import { entryOf } from "../catalog/catalog.ts";
import { analyzeScopes, isComposableName } from "./compiler.ts";
import { placeAfter, type Change, type Edit, type Refusal } from "./edits.ts";
import { addImports, type Import } from "./imports.ts";
import { indentAt, isOneLine, layoutOf, lineStart, reindent } from "./layout.ts";
import { whyNotMovable, type Options } from "./surround.ts";
import { findTarget, type Target } from "./target.ts";
import { isFunction, isSource, meaningOf, nameOfKey, namesIn, readSource, walk, type Node, type Source } from "./tree.ts";

/** A value that the new composable needs from where the code was. */
export interface Needed {
  name: string;
  /** Where the name is declared. A type for it can be asked for here. */
  at: number;
  /** The type as the file says it. Undefined when only TypeScript knows. */
  type?: string;
}
export interface Extraction {
  target: Target;
  needed: Needed[];
  /** The part of the file that the code is in, such as `export const Page = ...`. The new composable goes above it. */
  statement: Node;
}

const MARK = "CompositionToExtract__";

/** What the declaration of a name says about its type. */
const writtenType = (code: string, name: string, declaration: Node): string | undefined => {
  const typeOf = (node: Node | undefined): string | undefined => {
    const type = node?.typeAnnotation?.typeAnnotation;
    return type && code.slice(type.start, type.end);
  };
  const pattern = declaration.type === "AssignmentPattern" ? declaration.left : declaration;
  if (pattern.type === "Identifier") return declaration.type === "AssignmentPattern" || pattern.optional ? undefined : typeOf(pattern);
  if (pattern.type !== "ObjectPattern") return undefined;
  const property = pattern.properties.find((p: Node) => p.type === "Property" && namesIn(p.value).includes(name));
  // A default value takes `undefined` out of the type, and only TypeScript knows what is left.
  if (!property || property.value.type !== "Identifier" || !nameOfKey(property)) return undefined;
  const type: Node | undefined = pattern.typeAnnotation?.typeAnnotation;
  if (type?.type === "TSTypeLiteral") {
    const member = type.members.find((m: Node) => nameOfKey(m) === nameOfKey(property));
    return member?.optional ? undefined : typeOf(member);
  }
  // `Props["title"]` is right whatever it stands for.
  return type?.type === "TSTypeReference" ? `${code.slice(type.start, type.end)}["${nameOfKey(property)}"]` : undefined;
};

/** The declaration of a name in the functions and blocks around a place: the parameter, or the left side of a const. */
const declarationAround = (source: Source, place: Node, name: string): { id: Node; pattern: Node } | null => {
  const idIn = (pattern: Node): Node => {
    let id = pattern;
    walk(pattern, (node) => {
      // In `{ data: item }` the first one is only a label.
      if (node.type === "Property" && !node.shorthand) {
        walk(node.value, (n) => { if (n.type === "Identifier" && n.name === name) id = n; });
        return false;
      }
      if (node.type === "Identifier" && node.name === name) id = node;
      return !/^TS/.test(node.type);
    });
    return id;
  };
  for (const p of source.around(place)) {
    const patterns: Node[] = isFunction(p) ? p.params
      : p.type === "BlockStatement" ? p.body.flatMap((s: Node) => (s.type === "VariableDeclaration" ? s.declarations.map((d: Node) => d.id) : s.type === "FunctionDeclaration" ? [s.id] : []))
      : /^For(Of|In)?Statement$/.test(p.type) ? ((p.left ?? p.init)?.declarations ?? []).map((d: Node) => d.id) : [];
    const pattern = patterns.find((each) => namesIn(each).includes(name));
    if (pattern) return { id: idIn(pattern), pattern };
  }
  return null;
};

/** Looks at what would move into a composable of its own, and what it needs. */
export const planExtraction = (source: Source, from: number, to: number): Extraction | Refusal => {
  const target = findTarget(source, from, to);
  if (!target) return { problem: "There is no composable here. Select what the new composable should show." };
  const problem = whyNotMovable(source, target);
  if (problem) return { problem };
  const { code } = source;
  const [first] = target.nodes;
  const around = [first, ...source.around(first)];
  if (around.some(({ type }) => /^Class(Declaration|Expression)$/.test(type))) return { problem: "This is inside of a class. Only code of a composable can be moved into a composable." };
  let usesThis = false;
  for (const node of target.nodes) walk(node, (each) => { if (each.type === "ThisExpression" || (each.type === "Identifier" && each.name === "arguments")) usesThis = true; });
  if (usesThis) return { problem: "The selection uses this or arguments, which would mean something else in another function." };

  // The same analysis as in the compiler finds what the code takes from around it, once the code is a function.
  const inside = code.slice(target.start, target.end);
  const marked = readSource(`${code.slice(0, target.start)}((${MARK}) => ${target.isExpression ? `(${inside})` : `{${inside}\n}`})${target.isExpression ? "" : ";"}${code.slice(target.end)}`);
  if (!isSource(marked)) return { problem: "This part cannot be moved into a function." };
  let moved: Node | undefined;
  walk(marked.ast, (node) => { if (isFunction(node) && node.params[0]?.name === MARK) moved = node; });
  const { usesEval, capturesOf } = analyzeScopes(marked.ast);
  if (usesEval || !moved) return { problem: "This part cannot be moved into a function." };
  const captured = capturesOf(moved).map(({ binding }) => binding);
  const changing = captured.find(({ reassigned }) => reassigned);
  if (changing) return { problem: `${changing.name} is assigned more than once, so its value cannot be handed over. Use a const or a state.` };

  const needed = captured.map(({ name }): Needed => {
    const declaration = declarationAround(source, first, name);
    if (!declaration) return { name, at: first.start };
    const type = writtenType(code, name, declaration.pattern);
    return { name, at: declaration.id.start, ...(type && { type }) };
  });
  return { target, needed, statement: around.at(-2) ?? first };
};

/** Names that are there without an import. */
const GLOBAL = /^(string|number|boolean|bigint|symbol|void|null|undefined|unknown|any|never|object|true|false|readonly|keyof|typeof|infer|extends|is|asserts|in|out|new|unique|Array|ReadonlyArray|Record|Partial|Required|Readonly|Pick|Omit|Exclude|Extract|NonNullable|ReturnType|Parameters|Awaited|Promise|Map|Set|ReadonlyMap|ReadonlySet|WeakMap|WeakSet|Date|RegExp|Error|URL|URLSearchParams|File|Blob|FileList|AbortSignal|AbortController|Event|\w+Event|HTML\w*Element|Element|SVG\w*Element|Node|Iterable|Function)$/;

/**
 * Turns the answer of the editor for a name, such as "const count: MutableState<number>", into a type for this file. Null when that is not
 * certain: the text was cut off, or it has names that this file does not know.
 */
export const typeFromHover = (source: Source, hover: string): { type: string; imports: Import[] } | null => {
  const text = (/```\w*\n([\s\S]*?)\n?```/.exec(hover)?.[1] ?? hover).replace(/^\((?:parameter|local \w+|property|alias)\)\s*/, "").trim();
  let type: string | undefined = /^(?:(?:const|let|var|using)\s+)?[\w$]+\??:\s*([\s\S]+)$/.exec(text)?.[1];
  const fn = /^(?:local )?function [\w$]+(\([\s\S]*\)): ([^\n]+)$/.exec(text);
  if (fn && !text.includes("\nfunction") && !/\(\+\d+ overload/.test(text)) type = `${fn[1]} => ${fn[2]}`;
  if (!type || /\.\.\.(?![\w$]+\??:)|\/\*|import\(|\bany\b|\bthis\b/.test(type)) return null;
  type = type.replace(/\s*\n\s*/g, " ").replace(/;\s*}/g, " }").trim();

  const parsed = readSource(`type T = ${type};`);
  if (!isSource(parsed)) return null;
  const names = new Set<string>();
  walk(parsed.ast.body[0].typeAnnotation, (node) => {
    if (node.type === "TSTypeReference") names.add(parsed.code.slice(node.typeName.start, node.typeName.end).split(".")[0]);
    if (node.type === "TSTypeQuery") names.add("typeof ?");
  });
  const imports: Import[] = [];
  for (const name of names) {
    if (GLOBAL.test(name) || meaningOf(source, name)) continue;
    const from = entryOf(name, "type");
    if (!from) return null;
    imports.push({ name, from, isType: true });
  }
  return { type, imports };
};

/** Why this cannot be the name, or null. */
export const whyNotAName = (source: Source, name: string): string | null => {
  if (!/^[A-Z][\w$]*$/.test(name) || !isComposableName(name)) return "A composable starts with a capital letter, and has only letters and digits.";
  return meaningOf(source, name) ? `${name} is already something else in this file.` : null;
};

/** More than this are easier to read with their names in front. */
const MOST_IN_ORDER = 3;

/** `types` holds the types that the file itself does not say, by name. A name without one becomes `unknown`, and TypeScript points at it. */
export const extract = (source: Source, { target, needed, statement }: Extraction, name: string, types: Map<string, { type: string; imports: Import[] }>, { unit }: Options = {}): Change | Refusal => {
  const problem = whyNotAName(source, name);
  if (problem) return { problem };
  const { code } = source;
  const layout = layoutOf(source, { unit });
  const typed = needed.map((each) => ({ name: each.name, type: each.type ?? types.get(each.name)?.type ?? "unknown" }));
  const isObject = typed.length > MOST_IN_ORDER;
  const names = typed.map((each) => each.name).join(", ");
  const list = typed.map((each) => `${each.name}: ${each.type}`);
  const parameters = isObject ? `{ ${names} }: { ${list.join("; ")} }` : list.join(", ");
  const call = `${name}(${isObject ? `{ ${names} }` : names})`;

  const inside = target.isExpression || isOneLine(code, target.start, target.end) ? code.slice(target.start, target.end)
    : reindent(source, target.start, target.end, indentAt(code, target.start), layout.unit);
  const end = target.isExpression ? layout.semi : "";
  const made = `const ${name} = (${parameters}) => {${layout.eol}${layout.unit}${inside}${end}${layout.eol}}${layout.semi}${layout.eol}${layout.eol}`;
  const above = statement.leadingComments?.find((c: Node) => c.start >= lineStart(code, c.start) && /^\s*$/.test(code.slice(lineStart(code, c.start), c.start)));
  // Only comments right above the statement belong to it.
  const isAttached = above && !/\n\s*\n/.test(code.slice(above.start, statement.start));
  const place = lineStart(code, isAttached ? above.start : statement.start);

  const definition: Edit = { start: place, end: place, text: made };
  const use: Edit = { start: target.start, end: target.end, text: `${call}${target.isExpression ? "" : layout.semi}` };
  const imports = addImports(source, typed.flatMap((each) => types.get(each.name)?.imports ?? []));
  const edits = [...imports, definition, use];
  const start = placeAfter(edits, use, 0);
  const unknown = typed.filter(({ type }) => type === "unknown").map((each) => each.name);
  return {
    edits, selection: { start, end: start + name.length },
    ...(unknown.length && { note: `The type of ${unknown.join(", ")} is not certain, so it is written as unknown in ${name}. Fill it in.` }),
  };
};
