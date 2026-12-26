/**
 * Reading a syntax tree, whoever made it: the parser of Vite with or without types, or the one of ESLint.
 * ESLint gives every node a `parent` and a `range`, Vite gives `start` and `end`.
 */

const NOT_CODE = new Set([
  "parent", "loc", "range", "tokens", "comments",
  "typeAnnotation", "typeParameters", "typeArguments", "returnType", "superTypeParameters", "superTypeArguments", "implements",
]);
/** Everything else that starts with "TS" only exists for the type checker. */
const WRAPPERS = new Set(["TSAsExpression", "TSSatisfiesExpression", "TSNonNullExpression", "TSTypeAssertion", "TSInstantiationExpression"]);
const WITH_CODE = new Set([...WRAPPERS, "TSParameterProperty", "TSExportAssignment"]);

const isNode = (value) => typeof value === "object" && value !== null && typeof value.type === "string";
const hasCode = (node) => isNode(node) && (!node.type.startsWith("TS") || WITH_CODE.has(node.type));

export const startOf = (node) => node.start ?? node.range[0];
export const endOf = (node) => node.end ?? node.range[1];

export const childrenOf = (node) => {
  const children = [];
  for (const key in node) {
    const value = node[key];
    if (typeof value !== "object" || value === null || NOT_CODE.has(key)) continue;
    if (Array.isArray(value)) for (const child of value) hasCode(child) && children.push(child);
    else if (hasCode(value)) children.push(value);
  }
  return children;
};

export const isFunction = (node) =>
  node?.type === "ArrowFunctionExpression" || node?.type === "FunctionExpression" || node?.type === "FunctionDeclaration";

/** `(x as T)!` is still x. */
export const isWrapper = (node) => WRAPPERS.has(node.type) || node.type === "ParenthesizedExpression" || node.type === "ChainExpression";
export const unwrap = (node) => {
  while (node && isWrapper(node)) node = node.expression;
  return node;
};

/** true when `test` holds for this node or one inside it, without looking into functions. */
export const someInside = (node, test) => test(node) || childrenOf(node).some((child) => !isFunction(child) && someInside(child, test));

/** The written name of a property or method, or null when it is computed. */
export const nameOfKey = ({ key, computed }) => (computed ? null : key.type === "Identifier" ? key.name : typeof key.value === "string" ? key.value : null);
export const nameOfMember = (node) => (node?.type === "MemberExpression" && !node.computed ? node.property.name : null);

/** The variable a chain starts with: `a` in `a.b.c(1).d`. */
export const rootOf = (node) => {
  node = unwrap(node);
  while (node?.type === "MemberExpression" || node?.type === "CallExpression") node = unwrap(node.object ?? node.callee);
  return node?.type === "Identifier" ? node : null;
};
