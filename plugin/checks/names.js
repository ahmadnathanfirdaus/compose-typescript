import { isFunction, unwrap } from "./syntax.js";

/**
 * What the names in a file stand for. A binding is `{ kind, node, init?, source?, scope, uses }`, where `kind` is
 * "import", "const", "variable", "function", "class", "param", or "part" for a name taken out of an object.
 */

const HOLDS_NAMES = new Set(["Program", "BlockStatement", "ForStatement", "ForOfStatement", "ForInStatement", "SwitchStatement", "CatchClause", "StaticBlock"]);
export const holdsNames = (node) => HOLDS_NAMES.has(node.type) || isFunction(node);

const eachName = (pattern, visit) => {
  switch (pattern?.type) {
    case "Identifier": return visit(pattern);
    case "AssignmentPattern": return eachName(pattern.left, visit);
    case "RestElement": return eachName(pattern.argument, visit);
    case "TSParameterProperty": return eachName(pattern.parameter, visit);
    case "ArrayPattern": return pattern.elements.forEach((e) => eachName(e, visit));
    case "ObjectPattern": return pattern.properties.forEach((p) => eachName(p.type === "Property" ? p.value : p, visit));
  }
};

export const createNames = () => {
  /** Scope node -> its names. */
  const scopes = new Map();
  /** Name -> everything in the file that is called like that. */
  const byName = new Map();
  const declare = (scope, id, binding) => {
    if (!scopes.has(scope)) scopes.set(scope, new Map());
    const declared = { ...binding, id, scope, uses: [] };
    scopes.get(scope).set(id.name, declared);
    byName.set(id.name, [...(byName.get(id.name) ?? []), declared]);
  };

  /** Called for every node, with the closest scope around it. */
  const collect = (node, scope, functionScope) => {
    if (isFunction(node)) {
      if (node.type === "FunctionDeclaration" && node.id) declare(scope, node.id, { kind: "function", node });
      node.params.forEach((p) => eachName(p, (id) => declare(node, id, { kind: "param", node: p })));
    } else if (node.type === "VariableDeclaration") {
      const owner = node.kind === "var" ? functionScope : scope;
      for (const d of node.declarations) {
        const kind = d.id.type !== "Identifier" ? "part" : node.kind === "const" ? "const" : "variable";
        eachName(d.id, (id) => declare(owner, id, { kind, node: d, init: unwrap(d.init) }));
      }
    } else if (node.type === "ImportDeclaration") {
      for (const s of node.specifiers) declare(scope, s.local, { kind: "import", node: s, source: node.source.value });
    } else if (node.type === "ClassDeclaration" && node.id) {
      declare(scope, node.id, { kind: "class", node });
    } else if (node.type === "CatchClause") {
      eachName(node.param, (id) => declare(node, id, { kind: "param", node }));
    }
  };

  const find = (name, scopesAround) => {
    for (const scope of scopesAround) {
      const binding = scopes.get(scope)?.get(name);
      if (binding) return binding;
    }
    return null;
  };
  return { collect, find, allCalled: (name) => byName.get(name) ?? [] };
};
