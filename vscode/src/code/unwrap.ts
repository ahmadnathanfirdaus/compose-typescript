import { composableOf } from "../catalog/catalog.ts";
import type { Change, Edit, Refusal } from "./edits.ts";
import { dropImports } from "./imports.ts";
import { indentAt, isOneLine, layoutOf, reindent } from "./layout.ts";
import { calledName, isEmitting, isInHandler } from "./target.ts";
import { declaredBy, isFunction, namesIn, nodeAt, usesOf, walk, type Node, type Source } from "./tree.ts";

export interface Wrapping {
  name: string;
  call: Node;
  /** The function with what is inside. */
  content: Node;
}

/** The content of a call: where the catalog says it is, or else the last function without parameters. */
const contentOf = (call: Node): Node | undefined => {
  const parameters = composableOf(calledName(call)!)?.parameters;
  const isContent = (argument: Node | undefined): boolean => argument?.type === "ArrowFunctionExpression" && !argument.async;
  if (!parameters) return [...call.arguments].reverse().find((a: Node) => isContent(a) && !a.params.length);
  // Column(content) and Column(options, content) are the same composable.
  if (call.arguments.length === 1 && isContent(call.arguments[0]) && parameters[0]?.kind === "options") return call.arguments[0];
  const at = parameters.findIndex(({ kind }) => kind === "content");
  return at >= 0 && isContent(call.arguments[at]) ? call.arguments[at] : undefined;
};

/** The closest composable around a place that has something inside. */
export const wrappingAt = (source: Source, start: number, end = start): Wrapping | null => {
  const inside = nodeAt(source, start, end);
  for (const call of [inside, ...source.around(inside)]) {
    if (!isEmitting(call) || isInHandler(source, call)) continue;
    const content = contentOf(call);
    const parent = source.parentOf(call);
    const canStandAlone = parent?.type === "ExpressionStatement" || (isFunction(parent) && parent!.body === call);
    if (content && canStandAlone) return { name: calledName(call)!, call, content };
  }
  return null;
};

/** Removes a composable and keeps what is inside. */
export const unwrap = (source: Source, start: number, end = start): Change | Refusal => {
  const found = wrappingAt(source, start, end);
  if (!found) return { problem: "There is no composable with content here." };
  const { name, call, content } = found;
  const { code } = source;
  const parent = source.parentOf(call)!;
  const layout = layoutOf(source);

  const used = content.params.flatMap(namesIn).find((each: string) => usesOf(source, each, content.body).length);
  if (used) return { problem: `What is inside uses ${used}, which only ${name} gives it.` };

  const isStatement = parent.type === "ExpressionStatement";
  const outer = isStatement ? parent : call;
  const block = isStatement ? source.parentOf(parent)! : null;
  const isInBlock = block !== null && /^(BlockStatement|StaticBlock|Program|SwitchCase)$/.test(block.type);
  let text: string;

  if (content.body.type !== "BlockStatement") {
    const isOnLine = isOneLine(code, content.body.start, content.body.end);
    text = isOnLine ? code.slice(content.body.start, content.body.end)
      : reindent(source, content.body.start, content.body.end, indentAt(code, content.body.start), indentAt(code, outer.start));
    if (isStatement) text += code.slice(call.end, parent.end);
  } else {
    const statements: Node[] = content.body.body;
    let hasReturn = false;
    for (const statement of statements) {
      walk(statement, (each) => {
        if (each.type === "ReturnStatement") hasReturn = true;
        return !isFunction(each);
      });
    }
    if (hasReturn) return { problem: `There is a return in the content of ${name}. Without ${name} it would end the whole composable.` };
    if (isInBlock) {
      const clash = statements.flatMap(declaredBy).find((each) => usesOf(source, each, block!).some((use) => use.end <= outer.start || use.start >= outer.end));
      if (clash) return { problem: `${clash} is declared inside of ${name}, and the name is used outside of it too. Rename one of them first.` };
    }
    const inside = code.slice(content.body.start + 1, content.body.end - 1);
    const from = content.body.start + 1 + (inside.length - inside.trimStart().length);
    const to = content.body.end - 1 - (inside.length - inside.trimEnd().length);
    const base = indentAt(code, outer.start);
    if (from >= to) text = isInBlock ? "" : "{}";
    else if (isInBlock) text = reindent(source, from, to, indentAt(code, from), base);
    else if (statements.length === 1 && statements[0].type === "ExpressionStatement" && !inside.includes("//")) {
      const only = statements[0].expression;
      text = reindent(source, only.start, only.end, indentAt(code, only.start), base) + (isStatement ? code.slice(call.end, parent.end) : "");
    } else if (isOneLine(code, content.body.start, content.body.end)) text = code.slice(content.body.start, content.body.end);
    else {
      const inner = base + layout.unit;
      text = `{${layout.eol}${inner}${reindent(source, from, to, indentAt(code, from), inner)}${layout.eol}${base}}`;
    }
  }

  let { start: first, end: last } = outer;
  // Nothing is left of it, so its line goes too.
  if (!text) {
    while (/[ \t]/.test(code[first - 1] ?? "")) first--;
    if (code[last] === "\r") last++;
    if (code[last] === "\n") last++;
  }
  const edit: Edit = { start: first, end: last, text };
  const isGone = (use: Node): boolean => use.start >= outer.start && use.end <= outer.end && !(use.start >= content.body.start && use.end <= content.body.end);
  return { edits: [...dropImports(source, namesInside(outer, content.body), (use) => !isGone(use)), edit] };
};

const namesInside = (node: Node, except: Node): string[] => {
  const names: string[] = [];
  walk(node, (each) => {
    if (each === except) return false;
    if (each.type === "Identifier") names.push(each.name);
  });
  return names;
};
