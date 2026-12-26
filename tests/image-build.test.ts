// @vitest-environment node
import { cp, mkdtemp, readdir, readFile, rm, symlink, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createContext, runInContext } from "node:vm";
import { gzipSync } from "node:zlib";
import { build, createServer } from "vite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import composeTs from "../plugin/index.js";
import { jpeg } from "./image-fixtures/pictures";

const FRAMEWORK = join(import.meta.dirname, "..");
const PAGE = `
import { Button, Text } from "compose-typescript/ui";
import { canEncode, estimateSize, processImage, readImageInfo, removeMetadata } from "compose-typescript/image";
const UploadPage = () => {
  Text("Upload", { as: "h1" });
  Button({ onClick: () => { void Promise.all([processImage, estimateSize, readImageInfo, removeMetadata].map((run) => run(new Blob()))); void canEncode("webp"); } }, () => Text("Send"));
};
export default UploadPage;
`;

let folder: string;
const buildApp = async (name: string, withImages: boolean) => {
  const root = join(folder, name);
  await cp(join(import.meta.dirname, "fixture/src"), join(root, "src"), { recursive: true });
  await cp(join(import.meta.dirname, "fixture/index.html"), join(root, "index.html"));
  // Linked, the way apps use the framework.
  await mkdir(join(root, "node_modules"), { recursive: true });
  await symlink(FRAMEWORK, join(root, "node_modules/compose-typescript"));
  if (withImages) await writeFile(join(root, "src/pages/upload.ts"), PAGE);
  await build({ root, configFile: false, base: "/repo/", logLevel: "error", plugins: [composeTs()], build: { outDir: join(root, "dist"), emptyOutDir: true } });
  const assets = join(root, "dist/assets");
  const files = new Map<string, string>();
  for (const file of await readdir(assets)) files.set(file, await readFile(join(assets, file), "utf8"));
  return { root, files, html: await readFile(join(root, withImages ? "dist/upload/index.html" : "dist/index.html"), "utf8") };
};
type App = Awaited<ReturnType<typeof buildApp>>;
const nameOf = ({ files }: App, part: string) => [...files.keys()].find((file) => file.startsWith(part));

let [withImages, without]: App[] = [];
beforeAll(async () => {
  vi.stubEnv("NODE_ENV", "production"); // Vitest sets "test", which would build a dev bundle
  folder = await mkdtemp(join(tmpdir(), "compose-typescript-image-"));
  withImages = await buildApp("with", true);
  without = await buildApp("without", false);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await rm(folder, { recursive: true, force: true });
});

/** Runs the built worker file by itself, with a canvas that only remembers what happened. */
const startWorker = (code: string, hasCanvas = true) => {
  const sent: any[] = [];
  let receive!: (event: { data: unknown }) => void;
  const draws: unknown[][] = [];
  class OffscreenCanvas {
    constructor(public width: number, public height: number) {}
    getContext() {
      const colors: number[] = [];
      return {
        save() {}, restore() {}, beginPath() {}, rect() {}, clip() {}, clearRect() {}, setTransform() {}, fillStyle: "",
        fillRect() { colors.push(...[1, 3, 5].map((at) => parseInt(this.fillStyle.slice(at, at + 2), 16)), 255); },
        getImageData: () => ({ data: colors }), drawImage: (...args: unknown[]) => draws.push(args),
      };
    }
    convertToBlob = async ({ type }: { type: string }) => new Blob([new Uint8Array(10)], { type });
  }
  const scope: Record<string, unknown> = {
    Blob, File, AbortController, DOMException, setTimeout, clearTimeout, URL, console, TextDecoder,
    postMessage: (message: unknown) => sent.push(message),
    addEventListener: (_: string, listener: typeof receive) => { receive = listener; },
    createImageBitmap: async () => ({ width: 40, height: 20, close() {} }),
    ...(hasCanvas ? { OffscreenCanvas } : {}),
  };
  scope.self = scope;
  runInContext(code, createContext(scope));
  return { sent, draws, send: (data: unknown) => receive({ data }) };
};

describe("compose-typescript/image in a build", () => {
  it("builds the worker as a file of its own, below the base path", () => {
    const worker = nameOf(withImages, "image-worker")!;
    const main = withImages.files.get(nameOf(withImages, "index")!)!;
    expect(worker).toMatch(/\.js$/);
    expect(main).toContain(`/repo/assets/${worker}`);
    expect(main).toMatch(/new Worker\(new URL\(/);
    expect(withImages.files.get(worker)).not.toMatch(/^\s*import\b|\bimport\s*[{(]|compose-typescript\/runtime/m);
  });

  it("exports pages that import it", () => {
    expect(withImages.html).toMatch(/<h1[^>]*>Upload<\/h1>/);
  });

  it("runs the built worker from the first message to the result", async () => {
    const worker = startWorker(withImages.files.get(nameOf(withImages, "image-worker")!)!);
    expect(worker.sent).toEqual([{ type: "ready", supported: true }]);
    const file = jpeg({ width: 20, height: 40, orientation: 6, pixels: Array.from({ length: 800 }, () => [1, 2, 3]) });
    worker.send({ type: "run", id: 7, job: {
      kind: "process", file, options: { resize: { maxWidth: 10 }, format: "webp" }, limits: { maxPixels: 1e7, maxSide: 1e4, maxSourcePixels: 1e8 },
      info: { type: "jpeg", width: 20, height: 40, orientation: 6, animated: false, hasLocation: false, hasAlpha: false },
    } });
    await vi.waitFor(() => expect(worker.sent.at(-1)).toMatchObject({ type: "done", id: 7, result: { type: "webp", width: 10, height: 20 } }));
    expect(worker.sent.some(({ type }) => type === "progress")).toBe(true);
    expect(worker.draws).toHaveLength(2); // Halved once, then drawn upright.
  });

  it("lets the page know when the worker has no canvas", () => {
    expect(startWorker(withImages.files.get(nameOf(withImages, "image-worker")!)!, false).sent).toEqual([{ type: "ready", supported: false }]);
  });

  it("loads the code for browsers without worker support only when needed", () => {
    const fallback = nameOf(withImages, "page-fallback")!;
    expect(fallback).toBeDefined();
    expect(withImages.html).not.toContain(fallback);
    expect(withImages.html).not.toContain("image-worker");
    expect(withImages.files.get(nameOf(withImages, "index")!)).not.toMatch(/convertToBlob|The browser could not save the resulting picture.*targetBytes has/s);
  });

  it("costs nothing for apps that do not import it", () => {
    const all = [...without.files.values()].join("");
    expect([...without.files.keys()].filter((file) => /worker|fallback|probes/.test(file))).toEqual([]);
    expect(all).not.toMatch(/image\/heic|OffscreenCanvas|GPSL|This type of picture/);
  });

  it("stays small", () => {
    const gzip = (app: App, part: string) => gzipSync(app.files.get(nameOf(app, part)!)!).length;
    const sizes = { main: gzip(withImages, "index") - gzip(without, "index"), worker: gzip(withImages, "image-worker") };
    if (process.env.PRINT_SIZES) console.log(sizes, [...withImages.files].map(([name, code]) => [name, code.length, gzipSync(code).length]));
    expect(sizes.main).toBeLessThan(10_000);
    expect(sizes.worker).toBeLessThan(12_000);
  });
});

describe("compose-typescript/image in dev", () => {
  it("serves the worker and everything it imports", async () => {
    const root = join(folder, "with");
    const server = await createServer({
      root, configFile: false, logLevel: "silent", plugins: [composeTs()], appType: "custom",
      server: { middlewareMode: true, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
    });
    try {
      const page = await server.transformRequest(`/@fs${FRAMEWORK}/src/image/worker/job-runner.ts`);
      const url = /new URL\([^"]*"([^"]+image-worker\.ts[^"]*)"/.exec(page!.code)?.[1];
      expect(url).toContain("type=module");
      const seen = new Set<string>();
      const visit = async (path: string) => {
        if (seen.has(path)) return;
        seen.add(path);
        const { code } = (await server.transformRequest(path))!;
        expect(code).not.toContain("compose-typescript/runtime");
        for (const [, next] of code.matchAll(/(?:from|import)\s*"(\/[^"]+)"/g)) if (next.includes("/src/image/")) await visit(next);
      };
      await visit(url!);
      expect(seen.size).toBeGreaterThan(15);
    } finally {
      await server.close();
    }
  }, 20_000);
});
