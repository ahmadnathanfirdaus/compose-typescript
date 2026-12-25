import MagicString from "magic-string";
import { findMemoizableLambdas } from "./memoize-lambdas.js";

// Built-in JS functions that are capitalized but are not composables.
const BUILTIN = new Set([
  "Array", "BigInt", "Boolean", "Date", "Error", "Function", "Number", "Object",
  "RangeError", "RegExp", "String", "Symbol", "SyntaxError", "TypeError",
]);

/** Names from Compose that return a value without starting with "remember". */
const VALUE_NAMES = new Set(["retain", "produceState", "collectAsState", "updateTransition"]);
/** Composables are recognized by name: capitalized, or remember* and *AsState when they return a value. */
export const isValueReturning = (name) => /^remember([A-Z]|$)/.test(name) || /^[a-z]\w*AsState$/.test(name) || VALUE_NAMES.has(name);
export const isComposableName = (name) => isValueReturning(name) || (/^[A-Z]/.test(name) && !BUILTIN.has(name));

const isComposableCall = (node) =>
  node.type === "CallExpression" && node.callee.type === "Identifier" && !node.optional && isComposableName(node.callee.name);

/** Every composable call, outermost first. */
export const findComposableCalls = (ast) => {
  const calls = [];
  const visit = (node) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const child of node) visit(child);
      return;
    }
    if (isComposableCall(node)) calls.push(node);
    for (const k in node) if (k !== "type" && k !== "start" && k !== "end") visit(node[k]);
  };
  visit(ast);
  return calls;
};

/**
 * The "compiler plugin" part: gives every composable call a positional identity.
 *   Column(a, b)     ->  $c("k3f:0", Column, a, b)
 *   remember(calc)   ->  $r("k3f:1", remember, calc)
 *
 * With `memoize`, lambdas keep their identity while the values they capture are the same:
 *   Button({ onClick: () => open(id) })  ->  $c("k3f:0", Button, { onClick: $m("k3f:m0", () => open(id), id) })
 *
 * `keyOf` and `lambdaKeyOf` pick the number of each call and lambda. A running index is enough for builds;
 * dev uses numbers that stay stable across edits (see stable-keys.js).
 */
export const transformComposables = (code, ast, fileKey, {
  keyOf = (_node, index) => index, lambdaKeyOf = (_lambda, index) => index, memoize = false, append = "",
} = {}) => {
  const calls = findComposableCalls(ast);
  if (!calls.length && !append) return null;

  const s = new MagicString(code);
  const helpers = new Set();
  calls.forEach((node, i) => {
    const { callee } = node;
    const helper = isValueReturning(callee.name) ? "$r" : "$c";
    helpers.add(helper);
    s.appendLeft(callee.start, `${helper}("${fileKey}:${keyOf(node, i)}", `);
    const open = code.indexOf("(", callee.end);
    s.overwrite(open, open + 1, node.arguments.length ? ", " : "");
  });
  // Both insertions stick to the lambda itself, so they cannot get lost in the edits around it.
  const lambdas = memoize ? findMemoizableLambdas(ast, isComposableCall) : [];
  lambdas.forEach((lambda, i) => {
    helpers.add("$m");
    s.prependRight(lambda.node.start, `$m("${fileKey}:m${lambdaKeyOf(lambda, i)}", `);
    s.appendLeft(lambda.node.end, `${lambda.captures.map((name) => `, ${name}`).join("")})`);
  });
  if (helpers.size) s.append(`\nimport { ${[...helpers].join(", ")} } from "compose-typescript/runtime";\n`);
  s.append(append);
  return { code: s.toString(), map: s.generateMap({ hires: "boundary" }) };
};
