// @vitest-environment node
import { cp, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { build, createLogger, type Plugin } from "vite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import composeTs from "../plugin/index.js";

/** Inside the fixture folder, because "compose-typescript" is found from there. */
let root: string;
beforeAll(async () => {
  root = await mkdtemp(join(import.meta.dirname, "fixture/.failing-"));
  await cp(join(import.meta.dirname, "fixture/split"), root, { recursive: true, filter: (file) => !file.includes("node_modules") });
});
afterAll(() => rm(root, { recursive: true, force: true }));

const failWith = async (about: string, plugins: Plugin[] = []): Promise<string> => {
  await writeFile(join(root, "src/pages/about.ts"), about);
  const outDir = join(root, "out");
  await rm(outDir, { recursive: true, force: true });
  const error = await build({ root, configFile: false, logLevel: "silent", plugins: [...plugins, composeTs()], build: { outDir } }).then(() => null, (e) => e);
  return String(error?.message);
};
const page = (body: string) => `import { Text } from "compose-typescript/ui";\n${body}\nexport default Page;`;

describe("a failed build tells what went wrong first", { timeout: 60_000 }, () => {
  it("in the code of the app", async () => {
    expect(await failWith('import { Text } from "./nowhere.ts";\nconst Page = () => Text("a");\nexport default Page;')).toMatch(/Could not resolve '.\/nowhere.ts'[\s\S]*about.ts/);
  });

  it("with a syntax error in the file that has it", async () => {
    const message = await failWith(page('const Page = () => { Text("a"; };'));
    expect(message).toContain("src/pages/about.ts:2");
    expect(message).not.toContain("main.ts");
  });

  it("in another plugin, at every step", async () => {
    const fail = () => { throw new Error("the first error"); };
    for (const hook of ["buildStart", "transform", "renderChunk", "generateBundle", "writeBundle"]) {
      expect(await failWith(page('const Page = () => Text("a");'), [{ name: "failing", [hook]: fail }]), hook).toContain("the first error");
    }
  });

  it("while exporting, with the page it happened on", async () => {
    expect(await failWith(page('export const load = () => { throw new TypeError("the API is down"); };\nconst Page = () => Text("a");'))).toBe(
      'Could not export /about: the API is down\n  at src/pages/about.ts:2:35\n  2 | export const load = () => { throw new TypeError("the API is down"); };');
    expect(await failWith(page('const Page = () => { throw new Error("cannot compose"); };'))).toBe(
      'Could not export /about: cannot compose\n  at src/pages/about.ts:2:28\n  2 | const Page = () => { throw new Error("cannot compose"); };');
    expect(await failWith(page('const outside = remember(() => 1);\nconst Page = () => Text(String(outside));').replace("import", 'import { remember } from "compose-typescript"; import')))
      .toMatch(/^Could not .*: remember can only be called inside a composable function\.\n  at src\/pages\/about\.ts:2:\d+\n/);
    // Nothing of the bundle for the server stays behind.
    expect(await readdir(join(root, "node_modules/.compose-typescript")).catch(() => [])).toEqual([]);
  });

  it("with a warning when an ErrorBoundary took the error", async () => {
    const warnings: string[] = [];
    const customLogger = { ...createLogger("silent"), warn: (text: string) => void warnings.push(text) };
    const body = 'const Broken = () => { throw new Error("no stock"); };\nconst Page = () => ErrorBoundary({ fallback: () => Text("Sold out") }, () => Broken());';
    await writeFile(join(root, "src/pages/about.ts"), page(body).replace("import", 'import { ErrorBoundary } from "compose-typescript"; import'));
    await build({ root, configFile: false, customLogger, plugins: [composeTs()], build: { outDir: join(root, "out") } });
    expect(warnings.filter((w) => w.includes("ErrorBoundary"))).toEqual(["/about", "/id/about"].map((url) =>
      expect.stringMatching(new RegExp(`^  ${url} shows the fallback of an ErrorBoundary: no stock\\n  at src/pages/about\\.ts:2:`))));
    const html = await readFile(join(root, "out/about/index.html"), "utf8");
    expect(html).toContain("Sold out");
    expect(html).not.toContain("no stock");
  });

  it("in what a page says about itself", async () => {
    expect(await failWith(page('const how = "server";\nexport const rendering = how;\nconst Page = () => Text("a");'))).toContain('rendering has to be "export", "server", "browser", written out as text');
    expect(await failWith(page('const load = () => 1;\nexport { load };\nconst Page = () => Text("a");'))).toContain('write "export const load = ..." in the page itself');
    expect(await failWith(page('export const rendering = "browser";\nexport const load = () => 1;\nconst Page = () => Text("a");'))).toContain("rendered in the browser, so its load() never runs");
  });
});
