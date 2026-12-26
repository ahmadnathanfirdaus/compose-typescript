import { readFile } from "node:fs/promises";
import { parseAst } from "vite";

/** Page files live inside a folder named "pages". */
export const isPageFile = (file) => /\/pages\/.+\.tsx?$/.test(file);

const RENDERINGS = ["export", "server", "browser"];

const valueOf = (node) => {
  while (node?.type === "TSAsExpression" || node?.type === "TSSatisfiesExpression") node = node.expression;
  return node?.type === "Literal" ? node.value : undefined;
};

/** What the browser has to know about a page before its code is there: whether it has data, and where its HTML comes from. */
export const readPageExports = async (file) => {
  const found = { hasLoad: false };
  let ast;
  try {
    ast = parseAst(await readFile(file, "utf8"), { lang: file.endsWith("x") ? "tsx" : "ts" });
  } catch {
    // The bundler reads this page as well, and reports the mistake with the right file.
    return found;
  }
  for (const node of ast.body) {
    if (node.type !== "ExportNamedDeclaration") continue;
    if (node.declaration?.type === "FunctionDeclaration" && node.declaration.id.name === "load") found.hasLoad = true;
    for (const { exported } of node.specifiers ?? []) {
      if (["load", "staticPaths", "rendering"].includes(exported.name)) {
        throw new Error(`${file}: write "export const ${exported.name} = ..." in the page itself, so the server part can be kept out of the browser.`);
      }
    }
    for (const { id, init } of node.declaration?.declarations ?? []) {
      if (id.name === "load") found.hasLoad = true;
      if (id.name !== "rendering") continue;
      found.rendering = valueOf(init);
      if (!RENDERINGS.includes(found.rendering)) {
        throw new Error(`${file}: rendering has to be ${RENDERINGS.map((r) => `"${r}"`).join(", ")}, written out as text.`);
      }
    }
  }
  return found;
};
