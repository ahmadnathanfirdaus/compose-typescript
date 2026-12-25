import { analyzeScopes, isNode } from "./scopes.js";

/**
 * Finds the lambdas that can keep their identity while the values they capture stay the same ("strong skipping"
 * in Compose). Without it every recomposition makes new lambdas, and whatever receives one can never be skipped.
 *
 * A closure that is kept too long shows old values, which is far worse than one rerun too many.
 * So anything unclear is left alone.
 */

const isLambda = (node) => node?.type === "ArrowFunctionExpression" || node?.type === "FunctionExpression";

const forEachChild = (node, visit) => {
  for (const key in node) {
    const value = node[key];
    if (Array.isArray(value)) value.forEach((v) => isNode(v) && visit(v));
    else if (isNode(value)) visit(value);
  }
};

/** These build a modifier right away and are compared by their result. */
const CONDITIONS = new Set(["hover", "focus", "active", "sm", "md", "lg", "xl"]);

const startsWithModifier = (node) => {
  while (node.type === "CallExpression" || node.type === "MemberExpression") node = node.callee ?? node.object;
  return node.type === "Identifier" && node.name === "Modifier";
};

/** Lambdas that end up in the value of an argument: directly, in an object or list, or in a Modifier chain. */
const lambdasIn = (node, found) => {
  if (!node) return;
  if (isLambda(node)) {
    found.push(node);
    return;
  }
  switch (node.type) {
    case "ObjectExpression":
      for (const p of node.properties) {
        if (p.type === "SpreadElement") lambdasIn(p.argument, found);
        // A method has its own `this` and cannot be wrapped in place.
        else if (p.kind === "init" && !p.method) lambdasIn(p.value, found);
      }
      return;
    case "ArrayExpression": return node.elements.forEach((e) => lambdasIn(e, found));
    case "SpreadElement": return lambdasIn(node.argument, found);
    case "ConditionalExpression":
      lambdasIn(node.consequent, found);
      return lambdasIn(node.alternate, found);
    case "LogicalExpression":
      lambdasIn(node.left, found);
      return lambdasIn(node.right, found);
    case "CallExpression":
      if (!startsWithModifier(node)) return;
      for (let link = node; link.type === "CallExpression" && link.callee.type === "MemberExpression"; link = link.callee.object) {
        const { property, computed } = link.callee;
        if (!computed && CONDITIONS.has(property.name)) continue;
        link.arguments.forEach((a) => lambdasIn(a, found));
      }
  }
};

/** true when the lambda uses something of the function around it that has no name to compare. */
const usesOuterThis = (lambda) => {
  const visit = (node, ownThis) => {
    if (node.type === "Super") return true;
    if (!ownThis && (node.type === "ThisExpression" || (node.type === "MetaProperty" && node.meta.name === "new"))) return true;
    const inside = ownThis || node.type === "FunctionExpression" || node.type === "FunctionDeclaration";
    let found = false;
    forEachChild(node, (child) => (found ||= visit(child, inside)));
    return found;
  };
  return visit(lambda, false);
};

const isSafe = ({ binding, hoisted }, lambda) =>
  !binding.reassigned && binding.kind !== "var" && binding.kind !== "arguments" &&
  // Reading it here has to work, while the lambda itself may only run later.
  binding.readyAt <= lambda.start && (!hoisted || binding.kind === "param" || binding.kind === "function");

/**
 * Returns `{ node, captures }` for every lambda to memoize, outermost first. `captures` are variable names.
 *
 * Covers arguments of composable calls, and `const onClick = () => ...` in a function that calls composables,
 * because lambdas further down capture it.
 */
export const findMemoizableLambdas = (ast, isComposableCall) => {
  const candidates = [];
  /** `owner` collects what belongs to the function being walked. */
  const visit = (node, owner) => {
    if (isLambda(node) || node.type === "FunctionDeclaration") {
      const own = { composes: false, constants: [] };
      forEachChild(node, (child) => visit(child, own));
      if (own.composes) candidates.push(...own.constants);
      return;
    }
    if (node.type === "CallExpression" && isComposableCall(node)) {
      owner.composes = true;
      // remember() calls its lambda once at most, so there is nobody to keep it for.
      if (node.callee.name !== "remember") node.arguments.forEach((a) => lambdasIn(a, candidates));
    }
    if (node.type === "VariableDeclaration" && node.kind === "const") {
      for (const d of node.declarations) if (d.id.type === "Identifier" && isLambda(d.init)) owner.constants.push(d.init);
    }
    forEachChild(node, (child) => visit(child, owner));
  };
  visit(ast, { composes: false, constants: [] });
  if (!candidates.length) return [];

  const { capturesOf, usesEval } = analyzeScopes(ast);
  if (usesEval) return [];
  return [...new Set(candidates)]
    .sort((a, b) => a.start - b.start)
    .flatMap((node) => {
      const captures = capturesOf(node);
      if (usesOuterThis(node) || !captures.every((c) => isSafe(c, node))) return [];
      return [{ node, captures: captures.map((c) => c.binding.name) }];
    });
};
