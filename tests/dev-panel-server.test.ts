// @vitest-environment node
import { cp, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createLogger, createServer, type ViteDevServer } from "vite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import composeTs, { type ComposeTsOptions } from "../plugin/index.js";
import { buildFixture, fixture } from "./build-support.ts";

const ABOUT = `import { Column, compositionLocalOf, mutableStateOf, remember } from "compose-typescript";
import { Text } from "compose-typescript/ui";

interface Shape {
  size: number;
}
const LocalShape = compositionLocalOf<Shape>(() => ({ size: 1 }));

const Card = () => {
  const count = remember(() => mutableStateOf<number>(LocalShape.current.size));
  Text(\`count \${count.value}\`);
};
const AboutPage = () => {
  Column({}, () => {
    Card();
  });
};
export default AboutPage;
`;
interface Answer {
  files: Record<string, { name: string; origin: string }>;
  pages: ({ file: string; name: string } | null)[];
  calls: ({ place: { name: string }; variable: string | null } | null)[];
  definitions: ({ name: string } | null)[];
  stacks: ({ name: string; text: string } | null)[];
  locals: (string | null)[];
}

describe("the dev server and the developer panel", { timeout: 60_000 }, () => {
  let root: string;
  let server: ViteDevServer;
  let origin: string;
  const html = { headers: { accept: "text/html" } };
  const start = async (options?: ComposeTsOptions) => {
    const started = await createServer({
      root, configFile: false, customLogger: createLogger("silent"), plugins: [composeTs(options)], server: { port: 0, host: "127.0.0.1", ws: false }, optimizeDeps: { noDiscovery: true },
    });
    await started.listen();
    return { started, at: `http://127.0.0.1:${(started.httpServer!.address() as { port: number }).port}` };
  };
  const ask = async (question: object): Promise<Answer> =>
    (await fetch(`${origin}/__compose-typescript/inspect`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(question) })).json() as Promise<Answer>;

  beforeAll(async () => {
    vi.stubEnv("VITEST", undefined); // with it, the plugin leaves hot reload out
    root = await mkdtemp(join(import.meta.dirname, "fixture/.panel-"));
    await cp(join(import.meta.dirname, "fixture/split"), root, { recursive: true, filter: (file) => !file.includes("node_modules") });
    await writeFile(join(root, "src/pages/about.ts"), ABOUT);
    ({ started: server, at: origin } = await start());
  }, 30_000);
  afterAll(async () => {
    await server?.close();
    vi.unstubAllEnvs();
    await rm(root, { recursive: true, force: true });
  });

  it("puts only the button on the page, with the start of the server", async () => {
    expect(await (await fetch(`${origin}/`, html)).text()).toMatch(/<script type="module" src="\/@compose-typescript\/dev-panel" data-start="\w+">/);
    expect(await (await fetch(`${origin}/@compose-typescript/dev-panel`)).text()).toContain("src/dev/panel/start.ts");
  });

  it("starts every page with a classic script that can put it into a frame", async () => {
    const page = await (await fetch(`${origin}/`, html)).text();
    const [first] = /<script[^>]*>/.exec(page)!;
    const [, address] = /^<script src="([^"]+\/src\/dev\/stage\/boot\.ts)">$/.exec(first)!;
    const boot = await (await fetch(origin + address)).text();
    // As a module it would be too late, and as a classic script it may not have what makes a module.
    expect(() => new Function(boot)).not.toThrow();
    // The stage has no hot reload: a change of the page would load the window around it again.
    const [stage] = /[^"]+\/stage\.ts/.exec(boot)!;
    const asked = new Set<string>();
    const ask = async (file: string): Promise<void> => {
      if (asked.has(file)) return;
      asked.add(file);
      const code = await (await fetch(origin + file)).text();
      await Promise.all([...code.matchAll(/^import .*?"(\/[^"]+)"/gm)].map(([, next]) => ask(next)));
    };
    await ask(stage);
    expect(asked.size).toBeGreaterThan(8);
    expect([...asked].filter((file) => file.includes("/@vite/") || file.includes("/runtime/"))).toEqual([]);
  });

  it("draws the address in the local network as a code, when it listens there", async () => {
    const { network } = (await ask({ network: "/about?x=1" })) as unknown as { network: unknown[] };
    expect(network).toEqual([]); // only on this computer
    const urls = server.resolvedUrls!;
    server.resolvedUrls = { ...urls, network: ["http://192.0.2.7:5173/"] };
    try {
      const found = (await ask({ network: "/about?x=1" })) as unknown as { network: { address: string; side: number; path: string }[] };
      expect(found.network).toEqual([{ address: "http://192.0.2.7:5173/about?x=1", side: expect.any(Number), path: expect.stringMatching(/^M[\dMhvz -]+$/) }]);
      expect(((await ask({ network: "//evil.test/" })) as unknown as { network: unknown[] }).network).toEqual([]);
    } finally {
      server.resolvedUrls = urls;
    }
  });

  it("finds calls, the names of variables, and where a composable is written", async () => {
    const code = await (await fetch(`${origin}/src/pages/about.ts`)).text();
    const key = (name: string) => new RegExp(`\\$[cr]\\("([^"]+)", ${name}\\b`).exec(code)![1];
    const [file] = key("Card").split(":");
    const { files, calls, definitions } = await ask({
      files: true, calls: [key("Card"), key("remember"), key("Text"), `${file}:999`, "nothing:1"], definitions: [{ file, name: "Card" }, { file: "nothing", name: "Card" }, { file, name: "(content)" }],
    });
    expect(calls.map((call) => call && [call.place.name, call.variable])).toEqual([
      ["src/pages/about.ts:15:5", null], ["src/pages/about.ts:10:17", "count"], ["src/pages/about.ts:11:3", null], null, null,
    ]);
    expect(definitions.map((place) => place?.name ?? null)).toEqual(["src/pages/about.ts:9:7", null, null]);
    expect(files[file]).toMatchObject({ name: "src/pages/about.ts", origin: "app" });
  });

  it("finds the line of the app in a stack, and the name of a CompositionLocal", async () => {
    const lines = (await (await fetch(`${origin}/src/pages/about.ts`)).text()).split("\n");
    const frame = (text: string) => {
      const line = lines.findIndex((each) => each.includes(text));
      return `    at x (${origin}/src/pages/about.ts:${line + 1}:${lines[line].indexOf(text) + 1})`;
    };
    const { stacks, locals } = await ask({ stacks: [`Error\n${frame("mutableStateOf(LocalShape")}`, "Error"], locals: [`Error\n${frame("compositionLocalOf(()")}`, "Error"] });
    expect(stacks.map((place) => place?.name ?? null)).toEqual(["src/pages/about.ts:10:32", null]);
    expect(stacks[0]!.text).toBe("const count = remember(() => mutableStateOf<number>(LocalShape.current.size));");
    expect(locals).toEqual(["LocalShape", null]);
  });

  it("finds the file of a page that was never opened, from the name the glob of the app gave it", async () => {
    const { pages } = await ask({ pages: ["./pages/about.ts", "./pages/news/[slug].ts", "./pages/nothing.ts", "pages/about.ts", "../src/main.ts", "../../outside.ts"] });
    expect(pages.map((page) => page?.name ?? null)).toEqual(["src/pages/about.ts", "src/pages/news/[slug].ts", null, null, "src/main.ts", null]);
    expect(pages[0]!.file).toMatch(/\/src\/pages\/about\.ts$/);
  });

  it("only answers its own page", async () => {
    const response = await fetch(`${origin}/__compose-typescript/inspect`, { method: "POST", body: "{}" });
    expect([response.status, await response.text()]).toEqual([400, ""]);
  });

  it("refuses other pages at every address, also those of this computer, and does not wait for a question that is none", async () => {
    const post = (name: string, headers: Record<string, string>, body = "{}") =>
      fetch(`${origin}/__compose-typescript/${name}`, { method: "POST", headers: { "content-type": "application/json", ...headers }, body }).then(({ status }) => status);
    for (const name of ["inspect", "error", "network"]) {
      expect(await post(name, { origin: "http://127.0.0.1:1" }), name).toBe(403);
      expect(await post(name, { "sec-fetch-site": "same-site", origin }), name).toBe(403);
      expect(await post(name, { origin }, "null"), name).toBe(400);
    }
  });

  it("can be turned off", async () => {
    const { started, at } = await start({ devPanel: false });
    try {
      const page = await (await fetch(`${at}/`, html)).text();
      expect(page).not.toMatch(/dev-panel|dev\/stage/);
      expect(page).toContain("dev-overlay");
    } finally {
      await started.close();
    }
  });
});

describe("a build", () => {
  it("has nothing of the panel, also when it is asked for", async () => {
    const site = await buildFixture(fixture("split"), { devPanel: true });
    try {
      const names = (await readdir(join(site.dir, "dist"), { recursive: true, withFileTypes: true })).filter((entry) => entry.isFile());
      const texts = await Promise.all(names.map((entry) => readFile(join(entry.parentPath, entry.name), "utf8")));
      expect(names.some(({ name }) => name.endsWith(".js"))).toBe(true);
      expect(texts.filter((text) => /dev-panel|compose-typescript-(panel|button|marks)|compose-typescript:(panel|stage|hand-over)|dev\/stage|developer (panel|tools)|madeAt|__compose-typescript/i.test(text))).toEqual([]);
    } finally {
      await site.dispose();
    }
  }, 60_000);
});
