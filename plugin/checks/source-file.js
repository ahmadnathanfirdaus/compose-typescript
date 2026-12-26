import { createNames, holdsNames } from "./names.js";
import { childrenOf, isFunction, isWrapper, unwrap } from "./syntax.js";

/** Positions where an identifier is only a label, not the variable. */
const isLabel = (node, parent) =>
  (parent.type === "MemberExpression" && parent.property === node && !parent.computed) ||
  ((parent.type === "Property" || parent.type === "MethodDefinition" || parent.type === "PropertyDefinition") && parent.key === node && !parent.computed && parent.value !== node);

/** One walk over the file, and the questions all rules ask about it. */
export const readSourceFile = (ast) => {
  const parents = new Map();
  const names = createNames();
  const [calls, functions, identifiers, loops, writes, members, exits] = [[], [], [], [], [], [], []];

  const visit = (node, scope, functionScope) => {
    names.collect(node, scope, functionScope);
    switch (node.type) {
      case "CallExpression": calls.push(node); break;
      case "Identifier": identifiers.push(node); break;
      case "MemberExpression": members.push(node); break;
      case "ForOfStatement": loops.push(node); break;
      case "AssignmentExpression": case "UpdateExpression": writes.push(node); break;
      case "ReturnStatement": case "ThrowStatement": exits.push(node); break;
      default: if (isFunction(node)) functions.push(node);
    }
    const inner = holdsNames(node) ? node : scope;
    const innerFunction = isFunction(node) ? node : functionScope;
    for (const child of childrenOf(node)) {
      parents.set(child, node);
      visit(child, inner, innerFunction);
    }
  };
  visit(ast, ast, ast);

  const parentOf = (node) => parents.get(node);
  const around = function* (node) {
    for (let p = parents.get(node); p; p = parents.get(p)) yield p;
  };
  /** What a name stands for here, or null for a global. */
  const resolve = (id) => names.find(id.name, around(id));

  /** Names that this file uses and does not declare. */
  const globals = new Set();
  for (const id of identifiers) {
    const parent = parentOf(id);
    if (isLabel(id, parent)) continue;
    const binding = resolve(id);
    if (!binding) globals.add(id.name);
    else if (binding.id !== id) binding.uses.push(id);
  }

  /** The place a value ends up in, seen through `as`, `a ? value : b`, and `a && value`: `{ parent, node }`. */
  const placeOf = (node) => {
    let parent = parentOf(node);
    while (parent && (isWrapper(parent) || (parent.type === "ConditionalExpression" && parent.test !== node) || (parent.type === "LogicalExpression" && parent.right === node))) {
      node = parent;
      parent = parentOf(node);
    }
    return { parent, node };
  };
  const functionAround = (node) => {
    for (const p of around(node)) if (isFunction(p)) return p;
    return null;
  };
  /** The binding of a function with a name of its own: `const a = () => {}` or `function a() {}`. */
  const bindingOf = (fn) => {
    if (fn.type === "FunctionDeclaration") return fn.id ? names.find(fn.id.name, around(fn)) : null;
    let node = fn;
    while (isWrapper(parentOf(node))) node = parentOf(node);
    const d = parentOf(node);
    return d.type === "VariableDeclarator" && d.id.type === "Identifier" ? resolve(d.id) : null;
  };
  /** The function a name stands for, when it is written in this file. */
  const functionOf = (binding) => {
    if (binding?.kind === "function") return binding.node;
    return binding?.kind === "const" && isFunction(binding.init) ? binding.init : null;
  };
  const isInside = (node, outer) => {
    for (const p of around(node)) if (p === outer) return true;
    return false;
  };
  /** true when the code uses a name that only exists inside `scope`. */
  const usesNamesOf = (node, scope) => {
    const binding = node.type === "Identifier" && !isLabel(node, parentOf(node)) ? resolve(node) : null;
    if (binding && (binding.scope === scope || isInside(binding.scope, scope))) return true;
    return childrenOf(node).some((child) => usesNamesOf(child, scope));
  };

  return {
    calls, functions, loops, writes, members, exits, parentOf, around, resolve, placeOf, functionAround, bindingOf, functionOf, isInside, usesNamesOf,
    allCalled: names.allCalled,
    /** true when nothing in the file is called like that, so a fix can use the name. */
    isFree: (name) => !globals.has(name) && !names.allCalled(name).length,
    calleeOf: (call) => {
      const callee = unwrap(call.callee);
      return callee.type === "Identifier" && !call.optional ? callee : null;
    },
  };
};
