// @vitest-environment node
import { cp, mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { build, createLogger, createServer, type ViteDevServer } from "vite";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import composeTs from "../plugin/index.js";

/** Inside the fixture folder, because "compose-typescript" is found from there. */
let root: string;
let server: ViteDevServer | undefined;
beforeAll(async () => {
  root = await mkdtemp(join(import.meta.dirname, "fixture/.checked-"));
  await cp(join(import.meta.dirname, "fixture/split"), root, { recursive: true, filter: (file) => !file.includes("node_modules") });
});
afterAll(() => rm(root, { recursive: true, force: true }));
beforeEach(() => void vi.stubEnv("VITEST", "")); // the checks are quiet while tests run
afterEach(async () => {
  await server?.close();
  server = undefined;
  vi.unstubAllEnvs();
});

/** A type and a comment above the mistake: gone in the code that other plugins see. */
const page = (handler: string) => `import { Button, Text } from "compose-typescript/ui";
interface Unused { a: string }
// Only here to move the lines.
const Page = () => Button({ onClick: () => ${handler} }, () => Text("a"));
export default Page;`;
const write = (code: string) => writeFile(join(root, "src/pages/about.ts"), code);

const listen = () => {
  const warnings: string[] = [];
  const customLogger = createLogger("silent");
  customLogger.warn = (message) => void warnings.push(message);
  return { customLogger, ours: () => warnings.filter((w) => w.includes("(composable-in-callback)")) };
};
const EXPECTED = `
src/pages/about.ts:4:44  Text() is called in onClick, which runs after composing has ended.
  4 | const Page = () => Button({ onClick: () => Text("b") }, () => Text("a"));
  Change a state there instead, and show the composable while composing: if (isOpen.value) Dialog(...). (composable-in-callback)
`;

describe("warnings about composables", { timeout: 60_000 }, () => {
  it("show once in a build, although the file is built for the browser and for the server", async () => {
    await write(page('Text("b")'));
    const { customLogger, ours } = listen();
    await build({ root, configFile: false, customLogger, plugins: [composeTs()], build: { outDir: join(root, "out"), emptyOutDir: true } });
    expect(ours()).toEqual([EXPECTED]);
  });

  it("show once per change in the dev server, and are gone when it is fixed", async () => {
    await write(page('Text("b")'));
    const { customLogger, ours } = listen();
    server = await createServer({ root, configFile: false, customLogger, server: { middlewareMode: true, ws: false, hmr: false }, plugins: [composeTs()] });
    const { client, ssr } = server.environments;
    const load = async () => {
      for (const environment of [client, ssr]) {
        environment.moduleGraph.invalidateAll();
        await environment.transformRequest("/src/pages/about.ts");
      }
    };
    await load();
    await load();
    expect(ours()).toEqual([EXPECTED]);
    await write(page("save()"));
    await load();
    expect(ours()).toHaveLength(1);
    await write(page('Text("c")'));
    await load();
    expect(ours()).toHaveLength(2);
  });

  it("leave syntax errors to the bundler", async () => {
    await write(page('Text("b"'));
    const { customLogger, ours } = listen();
    await expect(build({ root, configFile: false, customLogger, plugins: [composeTs()], build: { outDir: join(root, "out"), emptyOutDir: true } })).rejects.toThrow(/about\.ts:4/);
    expect(ours()).toEqual([]);
  });
});
