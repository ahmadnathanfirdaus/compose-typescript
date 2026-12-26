import type { ModifierMethod, Parameter } from "../catalog/catalog.ts";
import { placeAfter, type Change, type Edit, type Refusal } from "./edits.ts";
import { addImports } from "./imports.ts";
import { indentAt } from "./layout.ts";
import { calledName, findTarget, isEmitting, isInHandler } from "./target.ts";
import { nameOfKey, nodeAt, type Node, type Source } from "./tree.ts";

/** Finds out how a composable is called. Undefined when nobody knows. */
export type ParametersOf = (name: string) => Parameter[] | undefined;

/** The composables that a command is about: the one around the cursor, or all that are next to each other in the selection. */
export const callsAt = (source: Source, start: number, end: number): Node[] => {
  if (source.code.slice(start, end).trim()) {
    const target = findTarget(source, start, end);
    const calls = (target?.nodes ?? []).map((n) => (n.type === "ExpressionStatement" ? n.expression : n)).filter(isEmitting);
    if (calls.length > 1) return calls;
  }
  const inside = nodeAt(source, start, end);
  const call = [inside, ...source.around(inside)].find((node) => isEmitting(node) && !isInHandler(source, node));
  return call ? [call] : [];
};

const isContentOf = (argument: Node | undefined): boolean => argument?.type === "ArrowFunctionExpression" || argument?.type === "FunctionExpression";

const editFor = (source: Source, call: Node, method: string, parameters: Parameter[]): Edit | Refusal => {
  const { code } = source;
  const name = calledName(call)!;
  const at = parameters.findIndex(({ kind, modifier }) => kind === "options" && modifier);
  if (at < 0) return { problem: `${name} does not take a modifier.` };
  // Column(content) leaves the options out, so the content is where they would be.
  const isLeftOut = parameters[at + 1]?.kind === "content" && isContentOf(call.arguments[at]);
  const given: Node | undefined = isLeftOut ? undefined : call.arguments[at];
  const option = `modifier: Modifier${method}`;

  if (!given) {
    if (isLeftOut) return { start: call.arguments[at].start, end: call.arguments[at].start, text: `{ ${option} }, ` };
    const last = call.arguments.at(-1);
    const skipped = parameters.slice(call.arguments.length, at).map(() => "undefined, ").join("");
    if (last) return { start: last.end, end: last.end, text: `, ${skipped}{ ${option} }` };
    return { start: call.end - 1, end: call.end - 1, text: `${skipped}{ ${option} }` };
  }
  if (given.type !== "ObjectExpression") return { problem: `The options of ${name} are not written here, but in ${code.slice(given.start, given.end)}.` };

  const existing = given.properties.find((p: Node) => p.type === "Property" && nameOfKey(p) === "modifier");
  if (existing) {
    const { value } = existing;
    if (existing.shorthand) return { start: existing.end, end: existing.end, text: `: modifier${method}` };
    if (/^(CallExpression|MemberExpression|Identifier)$/.test(value.type)) return { start: value.end, end: value.end, text: method };
    return { start: value.start, end: value.end, text: `(${code.slice(value.start, value.end)})${method}` };
  }
  const last: Node | undefined = given.properties.at(-1);
  if (!last) return { start: given.start, end: given.end, text: `{ ${option} }` };
  const isPerLine = code.slice(given.start, given.properties[0].start).includes("\n") && indentAt(code, last.start) !== indentAt(code, given.end);
  if (!isPerLine) return { start: last.end, end: last.end, text: `, ${option}` };
  const eol = code.includes("\r\n") ? "\r\n" : "\n";
  return { start: last.end, end: last.end, text: `,${eol}${indentAt(code, last.start)}${option}` };
};

/** Adds one method to the modifier of every composable in the selection. The argument of the first is selected afterwards. */
export const addModifier = (source: Source, start: number, end: number, { name, start: given = "" }: Pick<ModifierMethod, "name" | "start">, parametersOf: ParametersOf): Change | Refusal => {
  const calls = callsAt(source, start, end);
  if (!calls.length) return { problem: "There is no composable here. Put the cursor on one, or select some." };
  const method = `.${name}(${given})`;
  const results = calls.map((call) => {
    const parameters = parametersOf(calledName(call)!);
    return parameters ? editFor(source, call, method, parameters) : { problem: `Nothing in this file says whether ${calledName(call)} takes a modifier.` };
  });
  const problem = results.find((r) => "problem" in r);
  if (problem) return problem;
  const own = results as Edit[];
  const edits = [...(own.some(({ text }) => text.includes("Modifier.")) ? addImports(source, [{ name: "Modifier", from: "compose-typescript" }]) : []), ...own];
  const at = placeAfter(edits, own[0], own[0].text.lastIndexOf(method) + method.length - 1 - given.length);
  const isText = /^""/.test(given);
  const first = isText ? 1 : given.includes(", ") && !given.startsWith("(") ? given.indexOf(",") : given.length;
  return { edits, selection: isText ? { start: at + 1, end: at + 1 } : { start: at, end: at + first } };
};
