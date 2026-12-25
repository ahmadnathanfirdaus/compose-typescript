import MagicString from "magic-string";

const SERVER_ONLY = new Set(["load", "staticPaths"]);

/**
 * load() and staticPaths() are server-only. In the browser bundle their bodies become `true`,
 * so tree-shaking drops the data-fetching code and the API address with it.
 * `describe` can leave a trace of the original, which lets hot reload notice that load() was edited.
 */
export const stripServerExports = (code, ast, describe = () => "") => {
  const s = new MagicString(code);
  let changed = false;
  const strip = (start, end, replacement = "true") => {
    s.overwrite(start, end, `${replacement}${describe(code.slice(start, end))}`);
    changed = true;
  };
  for (const node of ast.body) {
    if (node.type !== "ExportNamedDeclaration") continue;
    const { declaration } = node;
    if (declaration?.type === "FunctionDeclaration" && SERVER_ONLY.has(declaration.id.name)) {
      strip(declaration.start, declaration.end, `const ${declaration.id.name} = true;`);
    }
    if (declaration?.type !== "VariableDeclaration") continue;
    for (const d of declaration.declarations) if (d.init && SERVER_ONLY.has(d.id.name)) strip(d.init.start, d.init.end);
  }
  return changed ? { code: s.toString(), map: s.generateMap({ hires: "boundary" }) } : null;
};
