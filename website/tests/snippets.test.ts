import { execFile } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import { API } from "typescript/sync";
import { afterAll, beforeAll, expect, test } from "vitest";
import { FRAMEWORK, publicEntries } from "../plugins/api-reference.ts";
import { listFiles } from "../plugins/docs.ts";
import { ROOT } from "../plugins/sites.ts";
import { entriesFor } from "../shared/content/entries-for.ts";
import { plainCode } from "../shared/content/highlight.ts";
import { parsePage } from "../shared/content/markdown.ts";
import type { SiteId } from "../shared/site.ts";

let folder = "";
beforeAll(async () => { folder = await mkdtemp(join(ROOT, "node_modules/.snippets-")); });
afterAll(() => rm(folder, { recursive: true, force: true }));

/** Every public name, types included, with the entry that has it. On a page of a design system, its own names come first. */
const readNames = (): Record<SiteId, Map<string, string>> => {
  const api = new API({ cwd: FRAMEWORK });
  try {
    const { checker } = api.createSnapshot({ openProjects: [`${FRAMEWORK}tsconfig.json`] }).getProjects()[0];
    const all = publicEntries().flatMap(({ from, file }) => checker.getExportsOfModule(checker.getSymbolOfSourceFile(FRAMEWORK + file)!).map(({ name }) => ({ name, from })));
    const namesOn = (site: SiteId) => new Map(entriesFor(site, all).toReversed().map(({ name, from }) => [name, from]));
    return { framework: namesOn("framework"), ui: namesOn("ui"), material: namesOn("material") };
  } finally {
    api.close();
  }
};

/** Short pieces leave out their imports. A piece that shows them has to show all of them, because people copy it. */
const withImports = (code: string, names: Map<string, string>): string => {
  if (/^import /m.test(code)) return code;
  const plain = code.replace(/\/\/[^\n]*/g, "").replace(/"(?:\\.|[^"\\\n])*"/g, '""');
  const used = new Set(plain.match(/(?<![.\w])[A-Za-z]\w*/g) ?? []);
  const isOwn = (name: string) => new RegExp(`\\b(?:const|let|class|interface|type|function)\\s+${name}\\b|[({,]\\s*${name}\\s*(?::|\\)|,)|\\{ ${name} \\}`).test(plain);
  const imports = [...used].filter((name) => names.has(name) && !isOwn(name)).map((name) => `import { ${name} } from "${names.get(name)}";`);
  return `${imports.join("\n")}\n${code}\nexport {};\n`;
};

test("TypeScript accepts every piece of code on the pages", async () => {
  const names = readNames();
  const files: string[] = [];
  for (const page of listFiles("{content,ui/content,material/content}/*/*.md")) {
    // Its files belong together. getting-started.test.ts makes them and checks them.
    if (page.endsWith("/component-packages.md")) continue;
    const site = (/^(ui|material)\//.exec(page)?.[1] ?? "framework") as SiteId;
    const { blocks } = parsePage(await readFile(ROOT + page, "utf8"));
    for (const [i, block] of blocks.entries()) {
      if (block.kind !== "code" || block.language !== "ts") continue;
      const file = join(folder, page.replace(/\.md$/, ""), `${i}.ts`);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, withImports(plainCode(block.tokens), names[site]));
      files.push(file);
    }
  }
  expect(files.length).toBeGreaterThan(50);

  await copyFile(join(ROOT, "tests/snippets/context.d.ts"), join(folder, "context.d.ts"));
  const { compilerOptions } = JSON.parse(await readFile(join(ROOT, "tsconfig.json"), "utf8"));
  await writeFile(join(folder, "tsconfig.json"), JSON.stringify({ compilerOptions: { ...compilerOptions, noUnusedLocals: false }, files: [...files, join(folder, "context.d.ts")] }));
  const errors = await promisify(execFile)(join(ROOT, "node_modules/.bin/tsc"), ["-p", folder, "--pretty", "false"], { cwd: folder }).then(() => "", (error) => error.stdout);
  expect(errors).toBe("");
}, 120_000);
