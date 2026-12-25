/**
 * Scope analysis for one module: which names a function takes from the functions around it.
 *
 * Module-level names and globals are not captures, because every run of a function sees the same one.
 * Unknown syntax falls back to "every identifier is a read", which can only report too much.
 */

export const isNode = (value) => typeof value === "object" && value !== null && typeof value.type === "string";
const isFunction = (node) => /^(ArrowFunctionExpression|FunctionExpression|FunctionDeclaration)$/.test(node.type);

/** Ready everywhere in its scope, like a hoisted function. */
const ALWAYS = -1;

const createScope = (parent, node, { holdsVars = false } = {}) => ({ parent, node, holdsVars, names: new Map() });

const declare = (scope, name, kind, readyAt) => {
  const existing = scope.names.get(name);
  if (existing) {
    // Two declarations of one name, such as `var` next to a parameter: treat it as a variable that changes.
    existing.reassigned = true;
    return;
  }
  scope.names.set(name, { name, kind, readyAt, scope, reassigned: false });
};

const varScope = (scope) => {
  while (!scope.holdsVars) scope = scope.parent;
  return scope;
};

/** First pass: builds all scopes and collects every read and write with the scope it happens in. */
const collect = (ast) => {
  const module = createScope(null, ast, { holdsVars: true });
  const references = [];
  const facts = { usesEval: false };

  const refer = (node, scope, write) => {
    if (node.name === "eval") facts.usesEval = true;
    references.push({ name: node.name, position: node.start, scope, write });
  };
  const visitAll = (nodes, scope) => {
    for (const node of nodes) if (node) visit(node, scope);
  };

  /** Walks a pattern. `onName` receives the identifiers it binds or assigns; defaults and computed keys are reads. */
  const visitPattern = (node, scope, onName) => {
    if (!node) return;
    switch (node.type) {
      case "Identifier": return onName(node);
      case "AssignmentPattern":
        visitPattern(node.left, scope, onName);
        return visit(node.right, scope);
      case "RestElement": return visitPattern(node.argument, scope, onName);
      case "ArrayPattern": return node.elements.forEach((e) => visitPattern(e, scope, onName));
      case "ObjectPattern":
        for (const p of node.properties) {
          if (p.type === "RestElement") visitPattern(p, scope, onName);
          else {
            if (p.computed) visit(p.key, scope);
            visitPattern(p.value, scope, onName);
          }
        }
        return;
      default: visit(node, scope); // a.b = ..., a[i] = ...
    }
  };
  const assign = (pattern, scope) => visitPattern(pattern, scope, (id) => refer(id, scope, true));

  /** `readyAt` is where the names can first be read without hitting the temporal dead zone. */
  const visitDeclaration = (node, scope, readyAt) => {
    const isVar = node.kind === "var";
    const owner = isVar ? varScope(scope) : scope;
    for (const d of node.declarations) {
      visitPattern(d.id, scope, (id) => declare(owner, id.name, node.kind, readyAt ?? d.end));
      if (d.init) visit(d.init, scope);
    }
  };

  const visitFunction = (node, scope) => {
    let outer = scope;
    if (node.type === "FunctionDeclaration") {
      if (node.id) declare(scope, node.id.name, "function", ALWAYS);
    } else if (node.id) {
      // The name of a function expression only exists inside it, so it is not a capture of that function.
      outer = createScope(scope, node);
      declare(outer, node.id.name, "function", ALWAYS);
    }
    const own = createScope(outer, outer === scope ? node : null, { holdsVars: true });
    if (node.type !== "ArrowFunctionExpression") declare(own, "arguments", "arguments", ALWAYS);
    for (const p of node.params) visitPattern(p, own, (id) => declare(own, id.name, "param", p.end));
    // Defaults of parameters cannot see what the body declares, so the body is a scope of its own.
    if (node.body.type === "BlockStatement") visitAll(node.body.body, createScope(own, null, { holdsVars: true }));
    else visit(node.body, own);
  };

  const visitClass = (node, scope) => {
    if (node.type === "ClassDeclaration" && node.id) declare(scope, node.id.name, "class", node.end);
    let inner = scope;
    if (node.type === "ClassExpression" && node.id) {
      inner = createScope(scope, null);
      declare(inner, node.id.name, "class", node.end);
    }
    if (node.superClass) visit(node.superClass, inner);
    visitAll(node.decorators ?? [], scope);
    visitAll(node.body.body, inner);
  };

  const visitLoop = (node, scope) => {
    const head = createScope(scope, null);
    if (node.type === "ForStatement") {
      visitAll([node.init, node.test, node.update, node.body], head);
      return;
    }
    if (node.left.type === "VariableDeclaration") visitDeclaration(node.left, head, node.body.start);
    else assign(node.left, head);
    visit(node.right, head);
    visit(node.body, head);
  };

  const visitChildren = (node, scope) => {
    for (const key in node) {
      const value = node[key];
      if (Array.isArray(value)) visitAll(value.filter(isNode), scope);
      else if (isNode(value)) visit(value, scope);
    }
  };

  const visit = (node, scope) => {
    if (isFunction(node)) return visitFunction(node, scope);
    switch (node.type) {
      case "Identifier": return refer(node, scope, false);
      case "VariableDeclaration": return visitDeclaration(node, scope);
      case "ClassDeclaration":
      case "ClassExpression": return visitClass(node, scope);
      case "BlockStatement": return visitAll(node.body, createScope(scope, null));
      case "StaticBlock": return visitAll(node.body, createScope(scope, null, { holdsVars: true }));
      case "ForStatement":
      case "ForInStatement":
      case "ForOfStatement": return visitLoop(node, scope);
      case "SwitchStatement": {
        visit(node.discriminant, scope);
        // A case can be entered without running the declarations above it, so its names are never surely ready.
        const cases = createScope(scope, null);
        visitAll(node.cases, cases);
        for (const binding of cases.names.values()) if (binding.kind !== "function") binding.readyAt = Infinity;
        return;
      }
      case "CatchClause": {
        const own = createScope(scope, null);
        visitPattern(node.param, own, (id) => declare(own, id.name, "param", node.param.end));
        return visit(node.body, own);
      }
      case "AssignmentExpression":
        assign(node.left, scope);
        return visit(node.right, scope);
      case "UpdateExpression": return assign(node.argument, scope);
      case "MemberExpression":
        visit(node.object, scope);
        if (node.computed) visit(node.property, scope);
        return;
      case "Property":
      case "MethodDefinition":
      case "PropertyDefinition":
      case "AccessorProperty":
        if (node.computed) visit(node.key, scope);
        visitAll(node.decorators ?? [], scope);
        if (node.value) visit(node.value, scope);
        return;
      case "LabeledStatement": return visit(node.body, scope);
      case "BreakStatement":
      case "ContinueStatement":
      case "MetaProperty":
      case "ExportAllDeclaration": return;
      case "ImportDeclaration":
        for (const s of node.specifiers) declare(module, s.local.name, "import", ALWAYS);
        return;
      case "ExportNamedDeclaration":
        if (node.declaration) visit(node.declaration, scope);
        return;
      default: visitChildren(node, scope);
    }
  };

  visitAll(ast.body, module);
  return { module, references, usesEval: facts.usesEval };
};

/**
 * `capturesOf(functionNode)` gives the bindings a function takes from around it. A binding that is assigned after its
 * declaration, anywhere in the module, has `reassigned: true`. `hoisted` means there is a function declaration in
 * between, which can be called before the binding is ready.
 */
export const analyzeScopes = (ast) => {
  const { module, references, usesEval } = collect(ast);
  const captures = new Map(); // function node -> Map(binding -> hoisted)

  for (const { name, scope, write } of references) {
    let owner = scope;
    while (owner && !owner.names.has(name)) owner = owner.parent;
    if (!owner) continue;
    const binding = owner.names.get(name);
    if (write) binding.reassigned = true;
    if (owner === module) continue;
    const crossed = [];
    for (let s = scope; s !== owner; s = s.parent) if (s.node) crossed.push(s.node);
    let hoisted = false;
    for (const node of crossed.reverse()) {
      if (!captures.has(node)) captures.set(node, new Map());
      const own = captures.get(node);
      own.set(binding, own.get(binding) || hoisted);
      hoisted ||= node.type === "FunctionDeclaration";
    }
  }

  return {
    usesEval,
    capturesOf: (node) => [...(captures.get(node) ?? [])].map(([binding, hoisted]) => ({ binding, hoisted })),
  };
};
