// @vitest-environment node
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createServer, type ViteDevServer } from "vite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import composeTs from "../plugin/index.js";

/** Inside the fixture folder, because "compose-typescript" is found from there. */
let root: string;
let server: ViteDevServer;

const install = async (name: string, pkg: object, files: Record<string, string>) => {
  const dir = join(root, "node_modules", name);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, "package.json"), JSON.stringify({ name, version: "1.0.0", type: "module", ...pkg }));
  for (const [file, code] of Object.entries(files)) await writeFile(join(dir, file), code);
};
const uses = { peerDependencies: { "compose-typescript": "*" } };
const LIKE = 'import { Button, Text, mutableStateOf, remember } from "compose-typescript";\n' +
  "export const Like = () => {\n  const count = remember(() => mutableStateOf(0));\n  Button({ onClick: () => count.value++ }, () => Text(String(count.value)));\n};\n";

beforeAll(async () => {
  root = await mkdtemp(join(import.meta.dirname, "fixture/.packages-"));
  await cp(join(import.meta.dirname, "fixture/split"), root, { recursive: true, filter: (file) => !file.includes("node_modules") });
  await install("typed-widgets", { exports: "./index.ts", ...uses, dependencies: { "@deep/widgets": "*", "plain-helper": "*" } }, { "index.ts": LIKE });
  await install("@deep/widgets", { exports: "./index.js", ...uses }, { "index.js": LIKE });
  await install("plain-helper", { exports: "./index.js" }, { "index.js": 'export const Shout = (text) => text;\nexport const loud = Shout("a");\n' });
  await symlink(join(import.meta.dirname, ".."), join(root, "node_modules/compose-typescript"));
  await writeFile(join(root, "package.json"), JSON.stringify({ dependencies: { "compose-typescript": "*", "typed-widgets": "*", "plain-helper": "*", "not-installed": "*" } }));
  server = await createServer({ root, configFile: false, logLevel: "silent", server: { middlewareMode: true, ws: false }, plugins: [composeTs()] });
});
afterAll(async () => {
  await server.close();
  await rm(root, { recursive: true, force: true });
});

describe("components from npm packages", () => {
  it("are found by what they depend on, also through another package, and not bundled beforehand", () => {
    expect([...server.config.optimizeDeps.exclude!].sort()).toEqual(["@deep/widgets", "compose-typescript", "typed-widgets"]);
    expect(server.environments.ssr.config.resolve.noExternal).toEqual(expect.arrayContaining(["typed-widgets", "@deep/widgets"]));
  });

  it("get their own place in the composition, as TypeScript and as JavaScript", async () => {
    const codeOf = async (file: string, environment: "client" | "ssr") => (await server.environments[environment].transformRequest(join(root, "node_modules", file)))!.code;
    for (const file of ["typed-widgets/index.ts", "@deep/widgets/index.js"]) {
      const [browser, onServer] = [await codeOf(file, "client"), await codeOf(file, "ssr")];
      const keys = (code: string) => [...code.matchAll(/"(\w+:\d+)"/g)].map((m) => m[1]);
      expect(keys(browser), file).toHaveLength(3);
      // The page is taken over only when both sides give the same keys.
      expect(keys(onServer), file).toEqual(keys(browser));
    }
    expect(await codeOf("plain-helper/index.js", "client")).not.toContain("$c(");
    expect(await readFile(join(root, "node_modules/typed-widgets/index.ts"), "utf8")).toBe(LIKE);
  });
});
