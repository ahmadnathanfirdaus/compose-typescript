import { isFramework } from "./sources.js";
import { endOf, startOf } from "./syntax.js";

/** The edits that make `name` of the framework known in the file: none when it is, and null when it stands for something else. */
export const addImport = (name, { ast, file }) => {
  const taken = file.allCalled(name);
  if (taken.length) return taken.length === 1 && taken[0].kind === "import" && isFramework(taken[0].source) ? [] : null;
  if (!file.isFree(name)) return null;
  const imports = ast.body.filter((node) => node.type === "ImportDeclaration");
  const known = imports.find((node) => node.source.value === "compose-typescript" && node.importKind !== "type" && node.specifiers.at(-1)?.type === "ImportSpecifier");
  if (known) return [{ start: endOf(known.specifiers.at(-1)), end: endOf(known.specifiers.at(-1)), text: `, ${name}` }];
  const start = startOf(imports[0] ?? ast.body[0]);
  return [{ start, end: start, text: `import { ${name} } from "compose-typescript";\n` }];
};
