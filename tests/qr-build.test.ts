// @vitest-environment node
import { cp, mkdir, mkdtemp, readdir, readFile, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createContext, runInContext } from "node:vm";
import { gzipSync } from "node:zlib";
import { build, createServer } from "vite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import composeTs from "../plugin/index.js";
import { createQrMatrix } from "../src/qr/code/qr-matrix.ts";
import { drawPicture } from "./qr-pictures.ts";

const FRAMEWORK = join(import.meta.dirname, "..");
const PAGES = {
  none: `import { Element } from "compose-typescript"; export default () => Element("h1", { text: "Page" });`,
  scan: `import { BasicButton, Element } from "compose-typescript"; import { rememberQrScanner } from "compose-typescript/qr";
const ScanPage = () => { Element("h1", { text: "Page" }); const scanner = rememberQrScanner({ onScan: ({ text }) => console.log(text) }); BasicButton({ onClick: () => void scanner.start() }, () => Element("span", { text: "Go" })); };
export default ScanPage;`,
  code: `import { Element } from "compose-typescript"; import { QrCode } from "compose-typescript/qr"; export default () => { Element("h1", { text: "Page" }); QrCode({ text: "HELLO", contentDescription: "Hello" }); };`,
};
type Name = keyof typeof PAGES;

let folder: string;
const buildApp = async (name: Name) => {
  const root = join(folder, name);
  await mkdir(join(root, "src/pages"), { recursive: true });
  await cp(join(import.meta.dirname, "fixture/index.html"), join(root, "index.html"));
  await writeFile(join(root, "src/main.ts"), `import { createApp } from "compose-typescript"; export default createApp({ pages: import.meta.glob("./pages/*.ts"), site: { name: "Test" } });`);
  await writeFile(join(root, "src/pages/index.ts"), PAGES[name]);
  // Linked, the way apps use the framework.
  await mkdir(join(root, "node_modules"), { recursive: true });
  await symlink(FRAMEWORK, join(root, "node_modules/compose-typescript"));
  await build({ root, configFile: false, base: "/repo/", logLevel: "error", plugins: [composeTs()], build: { outDir: join(root, "dist"), emptyOutDir: true } });
  const assets = join(root, "dist/assets");
  const files = new Map<string, string>();
  for (const file of await readdir(assets)) files.set(file, await readFile(join(assets, file), "utf8"));
  return { files, html: await readFile(join(root, "dist/index.html"), "utf8") };
};
type App = Awaited<ReturnType<typeof buildApp>>;

const LATER = /^(code-worker|page-runner)/;
const partOf = ({ files }: App, isLater: boolean) => [...files].filter(([file]) => file.endsWith(".js") && LATER.test(file) === isLater);
const gzip = (app: App, isLater: boolean) => partOf(app, isLater).reduce((sum, [, code]) => sum + gzipSync(code).length, 0);
/** Texts that only the reading and only the writing half of the library have. */
const READS = /pointsOnDetect|timing/;
const WRITES = /invalid border=/;

const apps = {} as Record<Name, App>;
beforeAll(async () => {
  vi.stubEnv("NODE_ENV", "production"); // Vitest sets "test", which would build a dev bundle
  folder = await mkdtemp(join(await realpath(tmpdir()), "compose-typescript-qr-"));
  for (const name of Object.keys(PAGES) as Name[]) apps[name] = await buildApp(name);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await rm(folder, { recursive: true, force: true });
});

describe("compose-typescript/qr in a build", () => {
  it("downloads the reader only when somebody scans", () => {
    const { files, html } = apps.scan;
    const worker = [...files.keys()].find((file) => file.startsWith("code-worker"))!;
    const main = partOf(apps.scan, false).map(([, code]) => code).join("");
    expect(main).toContain(`/repo/assets/${worker}`);
    expect(main).toMatch(/new Worker\(new URL\(/);
    expect(main).not.toMatch(READS);
    expect(html).not.toMatch(/code-worker|page-runner/);
    expect(files.get(worker)).toMatch(READS);
  });

  it("keeps reading and writing apart", () => {
    const all = (name: Name, isLater: boolean) => partOf(apps[name], isLater).map(([, code]) => code).join("");
    expect(all("scan", false)).not.toMatch(WRITES);
    expect(all("scan", true)).not.toMatch(WRITES);
    expect(all("code", false)).toMatch(WRITES);
    expect(all("code", false)).not.toMatch(/getUserMedia|BarcodeDetector/);
    expect(all("code", false)).not.toMatch(READS);
  });

  it("puts the code into the exported HTML, and no warnings about colors into the build", () => {
    expect(apps.code.html).toMatch(/<svg [^>]*role="img"[^>]*aria-label="Hello"/);
    expect(apps.code.html).toContain('<path d="M');
    expect(partOf(apps.code, false).map(([, code]) => code).join("")).not.toContain("many scanners need");
  });

  it("runs the built worker from the first message to the text", async () => {
    const sent: any[] = [];
    let receive!: (event: { data: unknown }) => void;
    const { size, isDark } = createQrMatrix("From the worker", "medium");
    const pixels = drawPicture([{ modules: Array.from({ length: size }, (_, y) => Array.from({ length: size }, (__, x) => isDark(x, y))), scale: 6, degrees: 20 }], { width: 400, height: 300 });
    const scope: Record<string, unknown> = {
      // The library checks the class of the pixels, and this context would have its own.
      Uint8Array, Uint8ClampedArray, Blob, TextDecoder, performance, setTimeout, clearTimeout, console, DOMException,
      postMessage: (message: unknown) => sent.push(message), addEventListener: (_: string, listener: typeof receive) => { receive = listener; },
      createImageBitmap: async () => ({}),
      OffscreenCanvas: class {
        constructor(public width: number, public height: number) {}
        getContext = () => ({ setTransform() {}, fillRect() {}, drawImage() {}, getImageData: () => pixels });
      },
    };
    scope.self = scope;
    runInContext([...apps.scan.files].find(([file]) => file.startsWith("code-worker"))![1], createContext(scope));
    expect(sent).toEqual([{ type: "ready", hasCanvas: true }]);
    receive({ data: { id: 3, job: { kind: "frame", bitmap: { width: 800, height: 600, close() {} }, longSide: 400 } } });
    await vi.waitFor(() => expect(sent.at(-1)).toMatchObject({ type: "done", id: 3, codes: [{ text: "From the worker", format: "qr_code" }] }));
    // Twice as large as what the reader saw.
    const [{ corners }] = sent.at(-1).codes;
    expect(Math.abs((corners[0].x + corners[2].x) / 2 - 400)).toBeLessThan(10);
  });

  it("stays small", () => {
    const base = gzip(apps.none, false);
    const sizes = { scan: gzip(apps.scan, false) - base, later: Math.max(...partOf(apps.scan, true).map(([, code]) => gzipSync(code).length)), code: gzip(apps.code, false) - base };
    if (process.env.PRINT_SIZES) console.log(sizes, [...apps.code.files.keys()]);
    expect(sizes.scan).toBeLessThan(12_000);
    expect(sizes.later).toBeLessThan(27_000);
    expect(sizes.code).toBeLessThan(9000);
  });

  it("serves the worker and what it imports in dev", async () => {
    const server = await createServer({
      root: join(folder, "scan"), configFile: false, logLevel: "silent", plugins: [composeTs()], appType: "custom",
      server: { middlewareMode: true, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
    });
    try {
      const page = await server.transformRequest(`/@fs${FRAMEWORK}/src/qr/reader/library-client.ts`);
      const url = /new URL\([^"]*"([^"]+code-worker\.ts[^"]*)"/.exec(page!.code)?.[1];
      expect(url).toContain("type=module");
      expect((await server.transformRequest(url!))!.code).not.toContain("compose-typescript/runtime");
    } finally {
      await server.close();
    }
  }, 20_000);
});
