import MagicString from "magic-string";
import { isNode } from "./scopes.js";

const LOG_MODULE = "compose-typescript/log";
/** Lines for whoever writes the app. */
const FOR_DEVELOPERS = new Set(["v", "d"]);

const isFunction = (node) => /^(ArrowFunctionExpression|FunctionExpression|FunctionDeclaration)$/.test(node.type);
const childrenOf = (node) => Object.values(node).flat().filter(isNode);

/** The names under which a module knows `Log`, and the modules that hold it (`import * as logging`). */
const findImports = (ast) => {
  const [logs, modules] = [new Set(), new Set()];
  for (const node of ast.body) {
    if (node.type !== "ImportDeclaration" || node.source.value !== LOG_MODULE) continue;
    for (const s of node.specifiers) {
      if (s.type === "ImportNamespaceSpecifier") modules.add(s.local.name);
      else if (s.type === "ImportSpecifier" && (s.imported.name ?? s.imported.value) === "Log") logs.add(s.local.name);
    }
  }
  return { logs, modules };
};

const patternNames = (node) => {
  switch (node?.type) {
    case "Identifier": return [node.name];
    case "AssignmentPattern": return patternNames(node.left);
    case "RestElement": return patternNames(node.argument);
    case "ArrayPattern": return node.elements.flatMap(patternNames);
    case "ObjectPattern": return node.properties.flatMap((p) => patternNames(p.type === "RestElement" ? p : p.value));
    default: return [];
  }
};

/** Everything a function declares anywhere in it, without the functions inside. Blocks are not told apart: keeping a line too many is harmless. */
const namesIn = (fn) => {
  const names = new Set([...fn.params.flatMap(patternNames), ...patternNames(fn.id)]);
  const visit = (node) => {
    if (node.type === "VariableDeclarator" || /^(Function|Class)Declaration$/.test(node.type)) patternNames(node.id).forEach((name) => names.add(name));
    if (node.type === "CatchClause") patternNames(node.param).forEach((name) => names.add(name));
    if (!isFunction(node)) childrenOf(node).forEach(visit);
  };
  visit(fn.body);
  return names;
};

const memberName = (node) => (node.type !== "MemberExpression" ? null : node.computed ? node.property.value : node.property.name);

/**
 * Takes `Log.v(...)` and `Log.d(...)` out, together with their arguments, and answers `Log.isLoggable("d")` with false.
 *
 * Bundlers cannot do this alone: they drop a call that does nothing, but still have to work out its arguments whenever
 * those read a property or call something.
 */
export const stripLogCalls = (code, ast) => {
  const { logs, modules } = findImports(ast);
  if (!logs.size && !modules.size) return null;
  const s = new MagicString(code);
  let changed = false;

  const visit = (node, hidden) => {
    const isKnown = (names, name) => names.has(name) && !hidden.has(name);
    const isLog = (value) =>
      value.type === "Identifier" ? isKnown(logs, value.name) : memberName(value) === "Log" && value.object.type === "Identifier" && isKnown(modules, value.object.name);

    if (node.type === "CallExpression" && node.callee.type === "MemberExpression" && isLog(node.callee.object)) {
      const method = memberName(node.callee);
      const isQuestion = method === "isLoggable" && FOR_DEVELOPERS.has(node.arguments[0]?.value);
      if (isQuestion || FOR_DEVELOPERS.has(method)) {
        // A name and not `void 0`, so it can stand wherever a call can.
        s.overwrite(node.start, node.end, isQuestion ? "false" : "undefined");
        changed = true;
        return;
      }
    }
    const inside = isFunction(node) ? new Set([...hidden, ...namesIn(node)]) : hidden;
    for (const child of childrenOf(node)) visit(child, inside);
  };
  visit(ast, new Set());
  return changed ? { code: s.toString(), map: s.generateMap({ hires: "boundary" }) } : null;
};

/** `keep` leaves everything as it is, for a build that is meant for testers. */
export const stripLogs = ({ keep = false } = {}) => ({
  name: "compose-typescript:strip-logs",
  apply: "build",
  enforce: "post", // after TypeScript is stripped, so plain JS gets parsed
  transform(code) {
    return keep || !code.includes(LOG_MODULE) ? null : stripLogCalls(code, this.parse(code));
  },
});
