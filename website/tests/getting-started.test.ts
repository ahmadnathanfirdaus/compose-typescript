import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { gzipSync } from "node:zlib";
import { afterAll, beforeAll, expect, test } from "vitest";
import { plainCode } from "../shared/content/highlight.ts";
import { parsePage } from "../shared/content/markdown.ts";
import { FRAMEWORK } from "../plugins/api-reference.ts";
import { ROOT } from "../plugins/sites.ts";

const run = promisify(execFile);
let project = "";
const env = { ...process.env, NODE_ENV: "production", VITEST: undefined } as unknown as NodeJS.ProcessEnv;

/** Every block with a file name becomes that file, exactly as the page shows it. */
const writeFiles = async (page: string, folder: string): Promise<string[]> => {
  const { blocks } = parsePage(await readFile(`${ROOT}content/docs/${page}.md`, "utf8"));
  const files = blocks.flatMap((block) => (block.kind === "code" && block.title ? [{ name: block.title, code: plainCode(block.tokens) }] : []));
  for (const { name, code } of files) {
    await mkdir(dirname(join(folder, name)), { recursive: true });
    await writeFile(join(folder, name), `${code}\n`);
  }
  return files.map((file) => file.name);
};

beforeAll(async () => {
  // Inside node_modules, so the packages that are installed here are found from there.
  project = await mkdtemp(join(ROOT, "node_modules/.getting-started-"));
});
afterAll(() => rm(project, { recursive: true, force: true }));

test("the files of the page make a project that is right for TypeScript and builds", async () => {
  expect(await writeFiles("getting-started", project)).toEqual([
    "package.json", "vite.config.ts", "tsconfig.json", "index.html", "src/main.ts", "src/pages/index.ts", ".gitignore", "src/pages/notes.ts",
  ]);
  const bin = (name: string) => join(ROOT, "node_modules/.bin", name);
  await run(bin("tsc"), ["-p", "tsconfig.json"], { cwd: project, env });
  await run(bin("vite"), ["build"], { cwd: project, env });

  const home = await readFile(join(project, "dist/index.html"), "utf8");
  expect(home).toContain("Pressed 0 times");
  expect(await readFile(join(project, "dist/notes/index.html"), "utf8")).toContain("Water the fern");
  expect(await readFile(join(project, "dist/404.html"), "utf8")).toContain("<html");

  // docs/rendering says "about 20 KB when compressed".
  const [, start] = /src="\/(assets\/index-[^"]+\.js)"/.exec(home)!;
  const bytes = gzipSync(await readFile(join(project, "dist", start))).length;
  expect(bytes).toBeGreaterThan(16_000);
  expect(bytes).toBeLessThan(24_000);
}, 60_000);

test("the tests on the page about testing pass", async () => {
  const names = await writeFiles("testing", project);
  expect(names.filter((name) => name.endsWith(".test.ts"))).toHaveLength(4);
  const report = join(project, "report.json");
  await run(join(ROOT, "node_modules/.bin/vitest"), ["run", "--reporter=json", `--outputFile=${report}`], { cwd: project, env: { ...env, NODE_ENV: "test" } });
  expect(JSON.parse(await readFile(report, "utf8"))).toMatchObject({ success: true, numPassedTests: 4 });
}, 60_000);

test("the package that the guide builds is right for TypeScript, and its test passes", async () => {
  const folder = join(project, "my-tags");
  const names = await writeFiles("component-packages", folder);
  expect(names).toEqual(expect.arrayContaining(["src/index.ts", "src/tag.ts", "demo/changed.ts", "tests/tag.test.ts", "package.json"]));
  // The template brings these two.
  for (const file of ["library/tsconfig.json", "tested/vitest.config.ts"]) await writeFile(join(folder, basename(file)), await readFile(`${FRAMEWORK}create/templates/${file}`, "utf8"));
  const checked = await run(join(ROOT, "node_modules/.bin/tsc"), ["-p", "tsconfig.json", "--pretty", "false"], { cwd: folder, env }).then(() => "", (error) => error.stdout);
  expect(checked).toBe("");
  const report = join(folder, "report.json");
  await run(join(ROOT, "node_modules/.bin/vitest"), ["run", "--reporter=json", `--outputFile=${report}`], { cwd: folder, env: { ...env, NODE_ENV: "test" } });
  expect(JSON.parse(await readFile(report, "utf8"))).toMatchObject({ success: true, numPassedTests: 2 });
}, 60_000);
