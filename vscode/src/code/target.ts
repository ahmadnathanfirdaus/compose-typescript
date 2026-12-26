import { findComposableCalls, isComposableName, isValueReturning } from "./compiler.ts";
import { isFunction, nameOfKey, nodeAt, type Node, type Source } from "./tree.ts";

/** What a command works on: neighbouring statements of one block, or the one call that an arrow function gives back. */
export interface Target {
  nodes: Node[];
  start: number;
  end: number;
  /** `() => Text("a")` has no statement to work on. */
  isExpression: boolean;
  /** The block that holds the statements. Undefined for an expression, and for `if (a) Text("a")`. */
  block?: Node;
}

/** The composable that a call calls, by the same rule as the compiler. */
export const calledName = (node: Node | undefined): string | null =>
  node?.type === "CallExpression" && node.callee.type === "Identifier" && !node.optional && isComposableName(node.callee.name) ? node.callee.name : null;
/** A call that puts something on the page, and not `remember()`. */
export const isEmitting = (node: Node | undefined): boolean => {
  const name = calledName(node);
  return name !== null && !isValueReturning(name);
};

/** true below `onClick: ...`, where nothing is on the page. */
export const isInHandler = (source: Source, node: Node, outer?: Node): boolean => {
  for (const p of source.around(node)) {
    if (p === outer) return false;
    if (p.type === "Property" && /^on([A-Z]|$)/.test(nameOfKey(p) ?? "")) return true;
  }
  return false;
};
const emits = (source: Source, node: Node): boolean => findComposableCalls(node).some((call) => isEmitting(call) && !isInHandler(source, call, node));

const LISTS: Record<string, string> = { BlockStatement: "body", StaticBlock: "body", Program: "body", SwitchCase: "consequent" };
const statementsOf = (node: Node | undefined): Node[] | null => (node && LISTS[node.type] ? node[LISTS[node.type]] : null);
const isStatement = (node: Node): boolean => /(Statement|Declaration)$/.test(node.type) && !/^(BlockStatement|Import|Export)/.test(node.type);

/** The closest thing around a place that shows something and can stand on its own. */
const climb = (source: Source, from: Node): Target | null => {
  for (const node of [from, ...source.around(from)]) {
    if (isInHandler(source, node)) continue;
    const parent = source.parentOf(node);
    if (isEmitting(node) && isFunction(parent) && parent!.body === node) return { nodes: [node], start: node.start, end: node.end, isExpression: true };
    if (!isStatement(node) || node.type === "VariableDeclaration" || node.type === "FunctionDeclaration" || !emits(source, node)) continue;
    const siblings = statementsOf(parent);
    if (parent?.type === "Program") return null;
    return { nodes: [node], start: node.start, end: node.end, isExpression: false, ...(siblings && { block: parent }) };
  }
  return null;
};

export const findTarget = (source: Source, from: number, to: number): Target | null => {
  const { code } = source;
  let [start, end] = [from, to];
  while (start < end && /\s/.test(code[start])) start++;
  while (end > start && /\s/.test(code[end - 1])) end--;
  const inside = nodeAt(source, start, end);
  if (start === end) return climb(source, inside);
  for (const node of [inside, ...source.around(inside)]) {
    const statements = statementsOf(node);
    if (!statements || node.type === "Program") {
      // A selection inside of one statement means that statement.
      const isWhole = isStatement(node) && node.start >= start && code.slice(end, node.end).trim().length <= 1;
      if (!isWhole && (isStatement(node) || isFunction(node))) return climb(source, inside);
      continue;
    }
    const nodes = statements.filter((s) => s.start < end && s.end > start);
    if (!nodes.length) return null;
    // Comments above the first one belong to it when they are selected too.
    const first = Math.min(nodes[0].start, code.slice(start, nodes[0].start).trim().startsWith("/") ? start : Infinity);
    const last = nodes.at(-1)!.end;
    return { nodes, start: first, end: end > last && /^[ \t]*\/\/|^\s*\/\*/.test(code.slice(last, end)) ? end : last, isExpression: false, block: node };
  }
  return null;
};

/** The composable around a place: the closest function that is not one of its handlers or its content. */
export const composableAround = (source: Source, node: Node): Node | null => {
  const functions = [node, ...source.around(node)].filter(isFunction);
  return functions.at(-1) ?? null;
};
