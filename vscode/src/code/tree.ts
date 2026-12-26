import { parse } from "@babel/parser";

/** A node of the syntax tree in the ESTree format. */
export interface Node {
  type: string;
  start: number;
  end: number;
  [key: string]: any;
}

/** A file whose syntax is right. `code` is the text that `ast` was made from. */
export interface Source {
  code: string;
  ast: Node;
  parentOf: (node: Node) => Node | undefined;
  /** From the closest one to the whole file. */
  around: (node: Node) => Node[];
}
export interface SyntaxProblem {
  message: string;
  /** Starts at 1. */
  line: number;
}

const NOT_CHILDREN = new Set(["loc", "range", "extra", "errors", "leadingComments", "trailingComments", "innerComments", "comments", "tokens"]);
const isNode = (value: unknown): value is Node => typeof value === "object" && value !== null && typeof (value as Node).type === "string";

export const childrenOf = (node: Node): Node[] => {
  const children: Node[] = [];
  for (const key in node) {
    if (NOT_CHILDREN.has(key)) continue;
    const value = node[key];
    if (Array.isArray(value)) children.push(...value.filter(isNode));
    else if (isNode(value)) children.push(value);
  }
  return children;
};

/** Calls `visit` for a node and everything inside it. Returning false skips what is inside. */
export const walk = (node: Node, visit: (node: Node) => boolean | void): void => {
  if (visit(node) === false) return;
  for (const child of childrenOf(node)) walk(child, visit);
};

export const readSource = (code: string, { jsx = false }: { jsx?: boolean } = {}): Source | SyntaxProblem => {
  let ast: Node;
  try {
    const plugins = ["typescript", "estree", "decorators", ...(jsx ? ["jsx"] : [])];
    ast = parse(code, { sourceType: "module", errorRecovery: true, plugins: plugins as never }).program as unknown as Node;
  } catch (error) {
    const { message, loc } = error as Error & { loc?: { line: number } };
    return { message: message.replace(/ \(\d+:\d+\)$/, ""), line: loc?.line ?? 1 };
  }
  let parents: Map<Node, Node> | null = null;
  const parentOf = (node: Node): Node | undefined => {
    if (!parents) {
      const found = (parents = new Map());
      walk(ast, (each) => childrenOf(each).forEach((child) => found.set(child, each)));
    }
    return parents.get(node);
  };
  const around = (node: Node): Node[] => {
    const found: Node[] = [];
    for (let p = parentOf(node); p; p = parentOf(p)) found.push(p);
    return found;
  };
  return { code, ast, parentOf, around };
};
export const isSource = (value: Source | SyntaxProblem): value is Source => "ast" in value;

export const isFunction = (node: Node | null | undefined): boolean =>
  node?.type === "ArrowFunctionExpression" || node?.type === "FunctionExpression" || node?.type === "FunctionDeclaration";

/** The smallest node that holds the whole range. */
export const nodeAt = ({ ast }: Source, start: number, end = start): Node => {
  let found = ast;
  for (;;) {
    const inner = childrenOf(found).find((child) => child.start <= start && child.end >= end && child.type !== "TemplateElement");
    if (!inner) return found;
    found = inner;
  }
};

export const nameOfKey = (property: Node): string | null =>
  property.computed || !property.key ? null : property.key.type === "Identifier" ? property.key.name : typeof property.key.value === "string" ? property.key.value : null;

/** Every name that a declaration or a parameter makes. */
export const namesIn = (pattern: Node | null | undefined): string[] => {
  switch (pattern?.type) {
    case "Identifier": return [pattern.name];
    case "AssignmentPattern": return namesIn(pattern.left);
    case "RestElement": return namesIn(pattern.argument);
    case "TSParameterProperty": return namesIn(pattern.parameter);
    case "ArrayPattern": return pattern.elements.flatMap(namesIn);
    case "ObjectPattern": return pattern.properties.flatMap((p: Node) => namesIn(p.type === "RestElement" ? p : p.value));
    default: return [];
  }
};
/** The names that a statement adds to the block it is in. */
export const declaredBy = (statement: Node): string[] => {
  if (statement.type === "ExportNamedDeclaration" || statement.type === "ExportDefaultDeclaration") return statement.declaration ? declaredBy(statement.declaration) : [];
  if (statement.type === "VariableDeclaration") return statement.declarations.flatMap((d: Node) => namesIn(d.id));
  return /^(Function|Class|TSEnum|TSInterface|TSTypeAlias)Declaration$/.test(statement.type) && statement.id ? [statement.id.name] : [];
};

/** The places inside `node` where a variable is used, and not only something with the same label. */
export const usesOf = (source: Source, name: string, node: Node = source.ast): Node[] => {
  const found: Node[] = [];
  walk(node, (each) => {
    if (each.type === "ImportDeclaration") return false;
    if (each.type !== "Identifier" || each.name !== name) return;
    const parent = source.parentOf(each);
    if (parent?.type === "MemberExpression" && parent.property === each && !parent.computed) return;
    if (/^(Property|MethodDefinition|PropertyDefinition|TSPropertySignature|TSMethodSignature)$/.test(parent?.type ?? "") && parent!.key === each && !parent!.computed && !parent!.shorthand) return;
    // `{ name }` holds the same place twice, as the key and as the value.
    if (found.at(-1)?.start !== each.start) found.push(each);
  });
  return found;
};

export interface ImportedName {
  /** The name in the module it comes from. */
  imported: string;
  source: string;
}
/** What a name stands for at the top of the file: an import, something of the file itself, or nothing. */
export const meaningOf = ({ ast }: Source, name: string): ImportedName | "own" | null => {
  for (const statement of ast.body as Node[]) {
    if (statement.type === "ImportDeclaration") {
      const specifier = statement.specifiers.find((s: Node) => s.local.name === name);
      if (specifier) return { imported: specifier.imported?.name ?? specifier.imported?.value ?? "default", source: statement.source.value };
    } else if (declaredBy(statement).includes(name)) return "own";
  }
  return null;
};
/** The same, but a parameter or a const around the place wins. */
export const meaningAt = (source: Source, name: string, place: Node): ImportedName | "own" | null => {
  for (const p of source.around(place)) {
    if (p.type === "Program") break;
    const own = isFunction(p) ? p.params.flatMap(namesIn) : p.type === "BlockStatement" ? p.body.flatMap(declaredBy) : [];
    if (own.includes(name)) return "own";
  }
  return meaningOf(source, name);
};
export const isFramework = (path: string): boolean => /^compose-typescript(\/|$)/.test(path);
