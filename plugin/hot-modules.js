import { isComposableName } from "./transform-composables.js";

const PAGE_EXPORTS = new Set(["meta", "load", "staticPaths", "rendering", "cacheControl", "streaming"]);
/** Builders without side effects, fine to run again when a module reloads. */
const PURE_ROOTS = new Set(["Modifier", "Arrangement", "Alignment", "lazyComposable"]);

const isFunction = (node) => node?.type === "ArrowFunctionExpression" || node?.type === "FunctionExpression";

const rootName = (node) => {
  while (node.type === "MemberExpression" || node.type === "CallExpression") node = node.object ?? node.callee;
  return node.type === "Identifier" ? node.name : null;
};

/** true when evaluating this expression again could create new state or repeat an action. */
const hasSideEffects = (node) => {
  if (!node || typeof node !== "object") return false;
  if (Array.isArray(node)) return node.some(hasSideEffects);
  if (isFunction(node) || node.type === "FunctionDeclaration") return false;
  if (node.type === "CallExpression" && !PURE_ROOTS.has(rootName(node))) return true;
  if (["NewExpression", "AwaitExpression", "AssignmentExpression", "UpdateExpression", "TaggedTemplateExpression"].includes(node.type)) return true;
  return Object.entries(node).some(([k, v]) => k !== "type" && k !== "start" && k !== "end" && hasSideEffects(v));
};

/**
 * Decides whether a module can be swapped while the app keeps running. That needs at least one composable,
 * no exports other than composables and page exports, and no top-level state or side effects.
 *
 * `signature` covers everything except imports and composables. A module whose signature changed
 * still needs a full reload, because remembered values may depend on the old code.
 */
export const analyzeModule = (ast, code) => {
  const composables = [];
  const shared = [];
  const unsafe = { composables: [], signature: "", hot: false };
  const known = (name) => composables.includes(name);

  for (const statement of ast.body) {
    if (statement.type === "ImportDeclaration") continue;
    const exported = statement.type === "ExportNamedDeclaration";

    if (statement.type === "ExportDefaultDeclaration") {
      const { declaration } = statement;
      if (declaration.type === "Identifier" && known(declaration.name)) continue;
      return unsafe;
    }
    if (exported && !statement.declaration) {
      if (!statement.source && statement.specifiers.every((s) => known(s.local.name))) continue;
      return unsafe;
    }

    const node = exported ? statement.declaration : statement;
    if (node.type === "FunctionDeclaration") {
      if (isComposableName(node.id.name)) composables.push(node.id.name);
      else if (exported) return unsafe;
      else shared.push(code.slice(node.start, node.end));
    } else if (node.type === "VariableDeclaration") {
      if (node.kind !== "const") return unsafe;
      for (const d of node.declarations) {
        const name = d.id.name;
        if (name && isComposableName(name) && isFunction(d.init)) {
          composables.push(name);
          continue;
        }
        if ((exported && !PAGE_EXPORTS.has(name)) || hasSideEffects(d.init)) return unsafe;
        shared.push(code.slice(d.start, d.end));
      }
    } else if (node.type === "ClassDeclaration" && !exported) {
      shared.push(code.slice(node.start, node.end));
    } else {
      return unsafe;
    }
  }
  return { composables, signature: shared.join("\n"), hot: composables.length > 0 };
};

/** Added to the end of a hot module. Vite looks for the literal text `import.meta.hot.accept`. */
export const hotFooter = (fileKey, signature, composables) => `
import { registerModule as $register, applyUpdate as $apply } from "compose-typescript/hot";
if (import.meta.hot) {
  $register("${fileKey}", "${signature}", { ${composables.join(", ")} });
  import.meta.hot.accept(() => $apply("${fileKey}"));
}
`;
