// @vitest-environment node
import { cp, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createLogger, createServer, type ViteDevServer } from "vite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import composeTs from "../plugin/index.js";
import { buildFixture } from "./build-support.ts";

const ABOUT = `import { Column } from "compose-typescript"; import { Text } from "compose-typescript/ui";

interface Shape {
  size: number;
}
const AboutPage = () => {
  Column({}, () => {
    Text("about-page-text");
    if (Text.length > 99) throw new Error("not reached");
  });
};
export default AboutPage;
`;
const BROKEN = 'import { Text } from "compose-typescript/ui";\nexport const rendering = "server";\nconst Page = () => {\n  Text("a");\n  throw new Error("cannot compose");\n};\nexport default Page;\n';

describe("the dev server and errors of the page", { timeout: 60_000 }, () => {
  /** Inside the fixture folder, because "compose-typescript" is found from there. */
  let root: string;
  let server: ViteDevServer;
  let origin: string;
  const errors: string[] = [];
  const html = { headers: { accept: "text/html" } };
  const ask = async (report: object) => {
    const response = await fetch(`${origin}/__compose-typescript/error`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "Error", composables: [], during: "compose", ...report }),
    });
    return response.json();
  };
  /** Where some text is in the code that the browser gets, as a line of a stack. */
  const frameOf = async (path: string, text: string) => {
    const lines = (await (await fetch(origin + path)).text()).split("\n");
    const line = lines.findIndex((l) => l.includes(text));
    return `    at Page (${origin}${path}?t=1700000000000:${line + 1}:${lines[line].indexOf(text) + 1})`;
  };

  beforeAll(async () => {
    vi.stubEnv("VITEST", undefined); // with it, the plugin leaves hot reload out
    root = await mkdtemp(join(import.meta.dirname, "fixture/.overlay-"));
    await cp(join(import.meta.dirname, "fixture/split"), root, { recursive: true, filter: (file) => !file.includes("node_modules") });
    await writeFile(join(root, "src/pages/about.ts"), ABOUT);
    await writeFile(join(root, "src/pages/broken.ts"), BROKEN);
    const customLogger = { ...createLogger("silent"), error: (message: string) => void errors.push(message) };
    server = await createServer({
      root, configFile: false, customLogger, plugins: [composeTs()], server: { port: 0, host: "127.0.0.1", ws: false }, optimizeDeps: { noDiscovery: true },
    });
    await server.listen();
    origin = `http://127.0.0.1:${(server.httpServer!.address() as { port: number }).port}`;
  }, 30_000);
  afterAll(async () => {
    await server?.close();
    vi.unstubAllEnvs();
    await rm(root, { recursive: true, force: true });
  });

  it("loads the overlay before the app", async () => {
    const page = await (await fetch(`${origin}/`, html)).text();
    expect(page.indexOf("/@compose-typescript/dev-overlay")).toBeGreaterThan(0);
    expect(page.indexOf("/@compose-typescript/dev-overlay")).toBeLessThan(page.indexOf("/src/main.ts"));
    expect(await (await fetch(`${origin}/@compose-typescript/dev-overlay`)).text()).toContain("src/dev/start.ts");
  });

  it("finds the line in the source, and tells the terminal once", async () => {
    const stack = `Error: boom\n    at $c (${origin}/@fs/nowhere/composer.ts:1:1)\n${await frameOf("/src/pages/about.ts", "new Error(")}`;
    const report = { message: "boom", stack, composables: ["Column", "AboutPage", "PageContent", "SiteLayout", "RouterHost"] };
    const details = await ask(report);
    expect(details).toMatchObject({ title: "Error while composing", composables: ["AboutPage", "Column"], package: null, place: { name: "src/pages/about.ts:9:33", line: 9 } });
    expect(details.place.code.find(({ line }: { line: number }) => line === 9).text).toBe('    if (Text.length > 99) throw new Error("not reached");');
    await ask(report);
    expect(errors.filter((text) => text.includes("boom"))).toEqual([
      'Error while composing: Error: boom\n  at src/pages/about.ts:9:33\n  9 | if (Text.length > 99) throw new Error("not reached");\n  in AboutPage > Column',
    ]);
  });

  it("points at the name of a composable, not at what the plugin writes in front of it", async () => {
    const lines = (await (await fetch(`${origin}/src/pages/about.ts`)).text()).split("\n");
    const line = lines.findIndex((l) => l.includes('Text, "about-page-text"'));
    const { place } = await ask({ message: "in a call", stack: `Page@${origin}/src/pages/about.ts:${line + 1}:${lines[line].indexOf("$c(") + 1}` });
    expect(place.name).toBe("src/pages/about.ts:8:5");
  });

  it("keeps control characters of a page out of the terminal", async () => {
    await ask({ message: "\u001b[2Jgone" });
    expect(errors.at(-1)).toBe("Error while composing: Error: [2Jgone");
  });

  it("only answers its own page", async () => {
    const post = (type: string) => fetch(`${origin}/__compose-typescript/error`, { method: "POST", headers: { "content-type": type }, body: "{}" });
    expect((await post("text/plain")).status).toBe(400);
    expect((await fetch(`${origin}/__compose-typescript/error`)).status).toBe(400);
  });

  it("knows why load() failed", async () => {
    await fetch(`${origin}/__compose-typescript/data?path=/news/broken`);
    const details = await ask({ message: "Could not fetch the page data (HTTP 500).", during: "load", handledBy: "screen", page: "/news/broken" });
    expect(details).toMatchObject({ title: "load() failed", message: "password of the database", handledBy: "screen", place: { name: expect.stringMatching(/^src\/pages\/news\/\[slug\]\.ts:\d+:\d+$/) } });
  });

  it("knows why the server could not make a page", async () => {
    expect((await fetch(`${origin}/broken`, html)).status).toBe(500);
    const details = await ask({ message: "The server could not load this page.", during: "load", page: "/broken" });
    expect(details).toMatchObject({ title: "Error while composing", message: "cannot compose", place: { line: 5 } });
    expect(details.composables).toContain("Page");
  });

  it("shows itself when there is no page at all", async () => {
    const main = await readFile(join(root, "src/main.ts"), "utf8");
    await writeFile(join(root, "src/main.ts"), main.replace("({ year: 2026 })", '{ throw new Error("no layout"); }'));
    await vi.waitFor(async () => {
      const response = await fetch(`${origin}/broken`, html);
      const page = await response.text();
      expect([response.status, page.includes("/@compose-typescript/dev-overlay"), page.includes('{"status":500}')]).toEqual([500, true, true]);
      expect((await ask({ message: "The server could not load this page.", page: "/broken" })).message).toBe("no layout");
    }, 5000);
  });
});

describe("a build", () => {
  it("has nothing of the overlay", async () => {
    const site = await buildFixture(join(import.meta.dirname, "fixture/split"));
    try {
      const names = (await readdir(site.dir, { recursive: true, withFileTypes: true })).filter((file) => file.isFile() && /\.(m?js|html|css|json)$/.test(file.name));
      const text = (await Promise.all(names.map((file) => readFile(join(file.parentPath, file.name), "utf8")))).join("\n");
      expect(text).toContain("about-page-text");
      expect(text).not.toMatch(/dev-overlay|compose-typescript-errors|open-in-editor|stackTraceLimit|Previous error|An ErrorBoundary shows/);
    } finally {
      await site.dispose();
    }
  }, 60_000);
});
