import { afterEach, describe, expect, it, vi } from "vitest";
import { createQrMatrix, type ErrorCorrection } from "../src/qr/code/qr-matrix.ts";
import { codeReaders } from "../src/qr/reader/code-reader.ts";
import { LibraryClient, library, type WorkerLike } from "../src/qr/reader/library-client.ts";
import type { FromWorker, ToWorker } from "../src/qr/reader/messages.ts";
import { forgetNativeFormats } from "../src/qr/reader/native-detector.ts";
import { sizesToTry } from "../src/qr/reader/picture-sizes.ts";
import { PixelReader } from "../src/qr/reader/pixel-reader.ts";
import type { JobRunner } from "../src/qr/reader/run-job.ts";
import { drawPicture, type CodePlace, type PictureOptions } from "./qr-pictures.ts";

const modulesOf = (text: string, level: ErrorCorrection = "medium"): boolean[][] => {
  const { size, isDark } = createQrMatrix(text, level);
  return Array.from({ length: size }, (_, y) => Array.from({ length: size }, (_, x) => isDark(x, y)));
};
const reader = new PixelReader();
const URL_TEXT = "https://example.com/menu/table-12";
const read = (code: Partial<CodePlace> & { text?: string; level?: ErrorCorrection }, options: Partial<PictureOptions> = {}): string[] => {
  const { text = URL_TEXT, level, ...place } = code;
  return reader.read(drawPicture([{ modules: modulesOf(text, level), scale: 6, ...place }], { width: 640, height: 640, noise: 8, ...options })).map((found) => found.text);
};

describe("reading pixels", () => {
  it.each(["low", "medium", "quartile", "high"] as const)("reads back every kind of text with the error correction %s", (level) => {
    for (const text of ["1", "0123456789", "HELLO WORLD $%*+-./:", URL_TEXT, "Grüße, 東京, 🍜", "x".repeat(300), "é".repeat(100)]) expect(read({ text, level, scale: 5 }), text).toEqual([text]);
  });

  it("reads small and large codes", () => {
    for (const length of [10, 60, 200, 500, 1000, 2000]) {
      const text = "abcdefghij".repeat(length / 10);
      const side = modulesOf(text).length + 10;
      expect(read({ text, scale: 4 }, { width: side * 4, height: side * 4 }), `${length}`).toEqual([text]);
    }
    for (const scale of [2, 3, 5, 9, 15]) expect(read({ scale }), `${scale}px`).toEqual([URL_TEXT]);
  });

  it("reads codes in every direction, light on dark, and a little blurred", () => {
    for (let degrees = 0; degrees < 360; degrees += 20) expect(read({ degrees }), `${degrees}`).toEqual([URL_TEXT]);
    expect(read({ isInverted: true, degrees: 33 }, { ground: 30 })).toEqual([URL_TEXT]);
    expect(read({ scale: 8 }, { blur: 3 })).toEqual([URL_TEXT]);
    expect(read({ dark: 80, light: 150 }, { noise: 4 })).toEqual([URL_TEXT]);
  });

  it("straightens small codes that are held at an angle, and says where they are", () => {
    const place = { modules: modulesOf("HELLO"), scale: 9, tilt: 0.08 };
    const hits = [0, 40, 80, 120, 160, 200, 240, 280, 320].filter((degrees) => read({ ...place, text: "HELLO", degrees }).length);
    // The library alone finds hardly any of them.
    expect(hits.length).toBeGreaterThanOrEqual(8);
    const [{ corners }] = reader.read(drawPicture([{ ...place, degrees: 40 }], { width: 640, height: 640 }));
    const middle = [corners.reduce((sum, p) => sum + p.x, 0) / 4, corners.reduce((sum, p) => sum + p.y, 0) / 4];
    expect(Math.hypot(middle[0] - 320, middle[1] - 320)).toBeLessThan(12);
    expect(Math.hypot(corners[0].x - corners[1].x, corners[0].y - corners[1].y)).toBeGreaterThan(21 * 9 * 0.85);
  });

  it("finds several codes with their corners, clockwise from the top left of each", () => {
    const codes = ["one", "two", "three"].map((text, i) => ({ modules: modulesOf(text), scale: 5, x: 150 + i * 220, y: 200 + (i % 2) * 150, degrees: i * 90 }));
    const found = reader.read(drawPicture(codes, { width: 740, height: 500 }));
    expect(found.map(({ text }) => text).sort()).toEqual(["one", "three", "two"]);
    const { corners } = found.find(({ text }) => text === "one")!;
    const near = (p: { x: number; y: number }) => [Math.round(p.x / 10) * 10, Math.round(p.y / 10) * 10];
    expect(corners.map(near)).toEqual([[100, 150], [200, 150], [200, 250], [100, 250]]);
    // Turned by a quarter, so its own top left is at the top right.
    const turned = found.find(({ text }) => text === "two")!.corners;
    expect(turned[0].x).toBeGreaterThan(turned[2].x);
    expect(turned[0].y).toBeLessThan(turned[2].y);
  });

  it("finds nothing where there is nothing", () => {
    expect(reader.read(drawPicture([], { width: 640, height: 480, noise: 40 }))).toEqual([]);
  });

  it("looks at pictures in steps, tiny ones larger", () => {
    expect(sizesToTry(4032)).toEqual([1000, 1800, 3000, 4032]);
    expect(sizesToTry(12_000)).toEqual([1000, 1800, 3000, 4096]);
    expect(sizesToTry(1050)).toEqual([1050]);
    expect(sizesToTry(29)).toEqual([29, 87]);
  });
});

/** A worker that answers like the real one, as far as a test says. */
const fakeWorker = (answer: (message: ToWorker) => FromWorker | null, ready: FromWorker | null = { type: "ready", hasCanvas: true }) => {
  const worker: WorkerLike & { isEnded: boolean } = {
    isEnded: false, onmessage: null, onerror: null, terminate() { this.isEnded = true; },
    postMessage(message) {
      const data = answer(message);
      if (data) queueMicrotask(() => this.onmessage?.({ data } as MessageEvent<FromWorker>));
    },
  };
  if (ready) queueMicrotask(() => worker.onmessage?.({ data: ready } as MessageEvent<FromWorker>));
  return worker;
};
const file = new Blob(["x"]);
const onPage = async () => ({ run: async () => [{ text: "page", format: "qr_code", corners: [] }] }) as unknown as JobRunner;

describe("the library in its worker", () => {
  it("starts once, answers in any order, and stops after a while", async () => {
    vi.useFakeTimers();
    try {
      const workers: ReturnType<typeof fakeWorker>[] = [];
      const client = new LibraryClient(() => (workers.push(fakeWorker(({ id }) => ({ type: "done", id, codes: [{ text: `${id}` } as never] }))), workers.at(-1)!), onPage, 1000);
      const found = await Promise.all([client.read({ kind: "file", file }), client.read({ kind: "file", file })]);
      expect([found.map(([{ text }]) => text), workers.length]).toEqual([["0", "1"], 1]);
      vi.advanceTimersByTime(1001);
      expect(workers[0].isEnded).toBe(true);
      await client.read({ kind: "file", file });
      expect(workers.length).toBe(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("does the work on the page when a worker cannot start", async () => {
    const refused = new LibraryClient(() => { throw new Error("Blocked"); }, onPage);
    expect((await refused.read({ kind: "file", file }))[0].text).toBe("page");
    const silent = fakeWorker(() => null, null);
    const failing = new LibraryClient(() => (queueMicrotask(() => silent.onerror?.(new Event("error") as ErrorEvent)), silent), onPage);
    expect((await failing.read({ kind: "file", file }))[0].text).toBe("page");
    expect(silent.isEnded).toBe(true);
  });

  it("tries the worker again after neither could be loaded", async () => {
    let isOffline = true;
    const client = new LibraryClient(() => {
      if (isOffline) throw new Error("Offline");
      return fakeWorker(({ id }) => ({ type: "done", id, codes: [] }));
    }, async () => { throw new Error("Offline"); });
    await expect(client.prepare()).rejects.toThrow("Offline");
    isOffline = false;
    expect(await client.read({ kind: "file", file })).toEqual([]);
  });

  it("draws on the page where a worker has no canvas, and still reads in the worker", async () => {
    const jobs: string[] = [];
    const client = new LibraryClient(() => fakeWorker(({ id, job }) => (jobs.push(job.kind), { type: "done", id, codes: [] }), { type: "ready", hasCanvas: false }), onPage);
    expect(await client.prepare()).toEqual({ hasCanvas: false });
    await client.read({ kind: "pixels", pixels: { width: 1, height: 1, data: new Uint8ClampedArray(4) } });
    expect((await client.read({ kind: "file", file }))[0].text).toBe("page");
    expect(jobs).toEqual(["pixels"]);
  });

  it("opens types on the page that a worker cannot, and reports the others", async () => {
    const failing = (kind: "decode" | "too-large") => new LibraryClient(() => fakeWorker(({ id }) => ({ type: "failed", id, kind, message: "No" })), onPage);
    expect((await failing("decode").read({ kind: "file", file }))[0].text).toBe("page");
    await expect(failing("too-large").read({ kind: "file", file })).rejects.toMatchObject({ kind: "too-large" });
  });
});

describe("BarcodeDetector or the library", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    forgetNativeFormats();
  });
  const browserWith = (formats: string[], detect: (source: unknown) => Promise<unknown[]>) => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ fillRect() {} } as never);
    vi.stubGlobal("BarcodeDetector", class {
      static getSupportedFormats = async () => formats;
      detect = detect;
    });
    const prepare = vi.spyOn(library, "prepare").mockResolvedValue({ hasCanvas: true });
    const readByLibrary = vi.spyOn(library, "read").mockResolvedValue([{ text: "library", format: "qr_code", corners: [{ x: 0, y: 0 }, { x: 9, y: 0 }, { x: 9, y: 9 }, { x: 0, y: 9 }] }]);
    vi.stubGlobal("createImageBitmap", async () => ({ close() {} }));
    return { prepare, readByLibrary };
  };
  const code = (rawValue: string, x = 50) => ({ rawValue, format: "qr_code", cornerPoints: [{ x, y: 40 }, { x: x + 10, y: 40 }, { x: x + 10, y: 50 }, { x, y: 50 }] });
  const shot = { video: document.createElement("video"), area: { x: 20, y: 0, width: 100, height: 100 }, longSide: 900 };

  it("takes the browser's when it can read the test code, without downloading anything", async () => {
    const { prepare } = browserWith(["qr_code", "ean_13"], async (source) => (source instanceof HTMLCanvasElement ? [code("OK")] : [code("seen"), code("outside", 200)]));
    const native = (await codeReaders.open(["qr_code"]))!;
    expect(native.formats).toEqual(["qr_code"]);
    expect((await native.readFrame(shot)).map(({ text }) => text)).toEqual(["seen"]);
    expect(prepare).not.toHaveBeenCalled();
  });

  it.each([["finds nothing", async () => []], ["fails", async () => { throw new Error("Service unavailable"); }]])("takes the library when the browser's %s", async (_, detect) => {
    const { prepare } = browserWith(["qr_code", "ean_13"], detect);
    const found = await (await codeReaders.open(["qr_code"]))!.readFrame(shot);
    expect([found[0].text, found[0].corners[0]]).toEqual(["library", { x: 20, y: 0 }]);
    expect(prepare).toHaveBeenCalled();
    // The other formats are still there.
    expect((await codeReaders.open(["ean_13"]))!.formats).toEqual(["ean_13"]);
  });

  it("does not wait for a browser that never answers", async () => {
    vi.useFakeTimers();
    try {
      browserWith(["qr_code"], () => new Promise(() => {}));
      const opening = codeReaders.open(["qr_code"]);
      await vi.advanceTimersByTimeAsync(3000);
      expect((await (await opening)!.readFrame(shot))[0].text).toBe("library");
    } finally {
      vi.useRealTimers();
    }
  });

  it("goes on with the library when the browser gives up later", async () => {
    const detect = vi.fn(async (source: unknown) => {
      if (source instanceof HTMLCanvasElement) return [code("OK")];
      throw new Error("Service stopped");
    });
    browserWith(["qr_code"], detect);
    const native = (await codeReaders.open(["qr_code"]))!;
    expect([(await native.readFrame(shot))[0].text, (await native.readFrame(shot))[0].text]).toEqual(["library", "library"]);
    expect(detect).toHaveBeenCalledTimes(2);
  });

  it("looks once more with the library at a picture in which the browser finds nothing", async () => {
    const { readByLibrary } = browserWith(["qr_code"], async (source) => (source instanceof HTMLCanvasElement ? [code("OK")] : []));
    expect((await (await codeReaders.open(["qr_code"]))!.readPicture(file))[0].text).toBe("library");
    expect(readByLibrary).toHaveBeenCalledWith({ kind: "file", file });
  });

  it("says so when nothing here reads a format", async () => {
    expect(await codeReaders.open(["ean_13"])).toBeNull();
    // At least the one that always works.
    expect((await (vi.spyOn(library, "prepare").mockResolvedValue({ hasCanvas: true }), codeReaders.open(["ean_13", "qr_code"])))!.formats).toEqual(["qr_code"]);
  });
});
