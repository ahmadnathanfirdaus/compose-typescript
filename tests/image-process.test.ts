import { describe, expect, it } from "vitest";
import { IMAGE_PRESETS, readImageInfo } from "../src/image";
import type { Orientation, ProcessImageHooks, ProcessImageOptions } from "../src/image";
import { createSizeEstimator } from "../src/image/estimate-size";
import { createImageProcessor } from "../src/image/process-image";
import { runJob } from "../src/image/worker/run-job";
import { createPixelBackend, showPixels, type PixelBackend } from "./image-fixtures/pixel-backend";
import { CAMERA, contentOf, gif, heif, jpeg, jpegSegment, png, pngChunk, tiff, type Pixels, vp8x, vp8, webp } from "./image-fixtures/pictures";

const COLORS = { A: [200, 0, 0], B: [0, 200, 0], C: [0, 0, 200], D: [200, 200, 0], E: [0, 200, 200], F: [100, 0, 100], w: [255, 255, 255], r: [255, 0, 0] };
const paint = (...rows: string[]): Pixels => [...rows.join("")].map((name) => COLORS[name as "A"] as [number, number, number]);
const show = (backend: PixelBackend) => showPixels(backend.encoded.at(-1)!, COLORS);

const setup = (backend = createPixelBackend()) => ({
  backend,
  process: createImageProcessor((job, hooks) => runJob(job, backend, hooks)),
  estimate: createSizeEstimator((job, hooks) => runJob(job, backend, hooks)),
});
const flat = (width: number, height: number, name: keyof typeof COLORS = "A") => Array.from({ length: width * height }, () => COLORS[name] as [number, number, number]);
/** Makes a file as heavy as a real photo, with something that survives cleaning. */
const heavy = (bytes: number) => Array.from({ length: Math.ceil(bytes / 60_000) }, () => jpegSegment(0xee, new Uint8Array(60_000)));

describe("processImage", () => {
  /** How the same scene, ABC over DEF, is stored for each orientation. */
  const STORED: Record<Orientation, string[]> = {
    1: ["ABC", "DEF"], 2: ["CBA", "FED"], 3: ["FED", "CBA"], 4: ["DEF", "ABC"],
    5: ["AD", "BE", "CF"], 6: ["CF", "BE", "AD"], 7: ["FC", "EB", "DA"], 8: ["DA", "EB", "FC"],
  };

  it("shows every orientation upright", async () => {
    for (const [key, rows] of Object.entries(STORED)) {
      const { backend, process } = setup();
      const photo = jpeg({ width: rows[0].length, height: rows.length, pixels: paint(...rows), orientation: Number(key) as Orientation });
      const result = await process(photo, { format: "png" });
      expect([key, ...show(backend)]).toEqual([key, "ABC", "DEF"]);
      expect(result.after).toMatchObject({ width: 3, height: 2, type: "png" });
    }
  });

  it("applies the orientation once, whether or not the browser does it too", async () => {
    for (const appliesExif of [true, false]) {
      const { backend, process } = setup(createPixelBackend({ appliesExif }));
      await process(jpeg({ width: 2, height: 3, pixels: paint(...STORED[6]), orientation: 6 }), { format: "webp" });
      expect(show(backend)).toEqual(["ABC", "DEF"]);
      const image = png({ width: 2, height: 3, pixels: paint(...STORED[6]).flatMap((rgb) => [...rgb, 255]), after: [pngChunk("eXIf", tiff({ orientation: 6 }))] });
      await process(image, { format: "webp" });
      expect(show(backend)).toEqual(["ABC", "DEF"]);
    }
  });

  it("flips, then turns, then crops", async () => {
    const run = async (options: ProcessImageOptions) => {
      const { backend, process } = setup();
      await process(jpeg({ width: 3, height: 2, pixels: paint("ABC", "DEF") }), { format: "png", ...options });
      return show(backend);
    };
    expect(await run({ flip: "horizontal" })).toEqual(["CBA", "FED"]);
    expect(await run({ flip: "vertical" })).toEqual(["DEF", "ABC"]);
    expect(await run({ rotate: 90 })).toEqual(["DA", "EB", "FC"]);
    expect(await run({ rotate: -90 })).toEqual(["CF", "BE", "AD"]);
    expect(await run({ flip: "horizontal", rotate: 90 })).toEqual(["FC", "EB", "DA"]);
    expect(await run({ rotate: 90, crop: { x: 0, y: 1, width: 2, height: 2 } })).toEqual(["EB", "FC"]);
    expect(await run({ crop: { x: 1, y: 0, width: 2, height: 1 } })).toEqual(["BC"]);
    // The right half blends into the neighbor, as it would in the full picture.
    const enlarged = await run({ resize: { maxWidth: 6, enlarge: true }, crop: { x: 0, y: 0, width: 1, height: 1 } });
    expect([enlarged.length, enlarged[0]]).toEqual([6, "AAA???"]);
  });

  it("fills empty space with the background, or leaves it transparent", async () => {
    const run = async (options: ProcessImageOptions) => {
      const { backend, process } = setup();
      await process(jpeg({ width: 4, height: 2, pixels: flat(4, 2) }), options);
      return show(backend);
    };
    const resize = { width: 4, height: 4, fit: "contain" } as const;
    expect(await run({ resize, format: "webp" })).toEqual(["....", "AAAA", "AAAA", "...."]);
    expect(await run({ resize, format: "jpeg" })).toEqual(["wwww", "AAAA", "AAAA", "wwww"]);
    expect(await run({ resize, format: "webp", background: "red" })).toEqual(["rrrr", "AAAA", "AAAA", "rrrr"]);
    const turned = await run({ rotate: 45, format: "png" });
    expect([turned[0][0], turned[2][2]]).toEqual([".", "A"]);
  });

  it("does not show neighbors of the crop inside the empty space of contain", async () => {
    const { backend, process } = setup();
    await process(jpeg({ width: 3, height: 3, pixels: paint("ABC", "DEF", "ABC") }), {
      crop: { x: 0, y: 1, width: 3, height: 1 }, resize: { width: 3, height: 3, fit: "contain" }, format: "png",
    });
    expect(show(backend)).toEqual(["...", "DEF", "..."]);
  });

  it("puts white behind a transparent picture that becomes JPEG", async () => {
    const { backend, process } = setup();
    const image = png({ width: 2, height: 1, pixels: [200, 0, 0, 255, 9, 9, 9, 0] });
    const { file, applied } = await process(image, { format: "jpeg" });
    expect(show(backend)).toEqual(["Aw"]);
    expect(file).toMatchObject({ name: "shot.jpg", type: "image/jpeg" });
    expect(applied).toEqual(["converted", "compressed", "metadata-removed"]);
  });

  it("uses every pixel when shrinking a lot", async () => {
    const { backend, process } = setup();
    // Single white lines on black: skipping pixels would give either color, never the average.
    const pixels = Array.from({ length: 64 * 64 }, (_, i) => (i % 8 === 0 ? [254, 254, 254] : [0, 0, 0]) as [number, number, number]);
    await process(jpeg({ width: 64, height: 64, pixels }), { resize: { maxWidth: 8 }, format: "png" });
    for (let i = 0; i < 64; i++) expect(backend.encoded[0].data[i * 4]).toBeCloseTo(254 / 8, 0);
  });

  it("falls back when the browser quietly writes PNG instead", async () => {
    const opaque = setup(createPixelBackend({ writes: ["jpeg", "png"] }));
    const first = await opaque.process(jpeg({ width: 4, height: 4, pixels: flat(4, 4) }), { format: "webp" });
    expect(first).toMatchObject({ after: { type: "jpeg" }, notes: ["format-fallback"] });
    expect(first.file.name).toBe("IMG_0001.JPG");
    // Once known, the type is not tried again.
    await opaque.process(jpeg({ width: 4, height: 4, pixels: flat(4, 4) }), { format: "webp" });
    expect(opaque.backend.encoded.map(({ asked }) => asked)).toEqual(["webp", "jpeg", "jpeg"]);

    const seeThrough = setup(createPixelBackend({ writes: ["jpeg", "png"] }));
    const image = png({ width: 2, height: 1, pixels: [200, 0, 0, 255, 9, 9, 9, 0] });
    expect(await seeThrough.process(image, { format: "avif" })).toMatchObject({ after: { type: "png" }, notes: ["format-fallback"], quality: null });
    // An alpha channel that is not used, as in most screenshots, does not need PNG.
    const screenshot = png({ width: 2, height: 1, pixels: [200, 0, 0, 255, 9, 9, 9, 255] });
    expect(await seeThrough.process(screenshot, { format: "webp" })).toMatchObject({ after: { type: "jpeg" } });
  });

  it("returns the original without its metadata when that is smaller", async () => {
    const { process } = setup(createPixelBackend({ bytesFor: () => 50_000 }));
    const photo = jpeg({ width: 20, height: 20, pixels: flat(20, 20), orientation: 6, gps: true, camera: CAMERA });
    for (const options of [{ quality: 0.9 }, { format: "auto" }, { targetBytes: 300 }] as ProcessImageOptions[]) {
      const result = await process(photo, options);
      expect(result.notes[0]).toBe("original-kept");
      expect(result.after.bytes).toBeLessThan(photo.size);
      expect(await contentOf(result.file)).not.toContain(CAMERA);
      expect(await readImageInfo(result.file)).toMatchObject({ orientation: 6, hasLocation: false });
    }
    expect((await process(photo, { targetBytes: 300 })).notes).toEqual(["original-kept", "target-missed"]);
    // A wish that was only met in the new file wins over its size.
    expect((await process(photo, { rotate: 90 })).notes).toEqual([]);
    expect((await process(photo, { format: "webp" })).after.type).toBe("webp");
  });

  it("only removes metadata when nothing else is asked, without decoding", async () => {
    const { backend, process } = setup();
    const result = await process(heif({ width: 40, height: 30, gps: true, camera: CAMERA }));
    expect(result).toMatchObject({ applied: ["metadata-removed"], notes: [], after: { type: "heic", width: 40 } });
    expect(await contentOf(result.file)).not.toContain(CAMERA);
    expect(backend.decodedSizes).toEqual([]);
  });

  it("passes animations through and says so", async () => {
    const { backend, process } = setup();
    for (const image of [gif({ width: 9, height: 9, frames: 2 }), webp(vp8x(2, 9, 9), vp8(9, 9))]) {
      const result = await process(image, IMAGE_PRESETS.small);
      expect(result.notes).toEqual(["animation-kept"]);
      expect(await contentOf(result.file)).toBe(await contentOf(image));
    }
    expect(backend.encoded).toEqual([]);
  });

  it("reaches a target size", async () => {
    const { backend, process } = setup(createPixelBackend({ bytesFor: (_, quality, { width, height }) => width * height * 10 * quality ** 2 }));
    const photo = jpeg({ width: 100, height: 80, pixels: flat(100, 80), extra: heavy(100_000) });
    const byQuality = await process(photo, { targetBytes: 40_000 });
    expect(byQuality.after).toMatchObject({ width: 100, height: 80 });
    expect(byQuality.after.bytes).toBeLessThanOrEqual(40_000);
    expect(byQuality.quality).toBeLessThan(0.9);
    const bySize = await process(photo, { targetBytes: 5000 });
    expect(bySize.after.bytes).toBeLessThanOrEqual(5000);
    expect(bySize.after.width).toBeLessThan(100);
    expect(bySize.applied).toContain("resized");
    expect(show(backend).every((row) => /^A+$/.test(row))).toBe(true);
    const impossible = await process(photo, { targetBytes: 1 });
    expect(impossible.notes).toEqual(["target-missed"]);
    expect(backend.open()).toBe(0);
  });

  it("tries again with a smaller canvas when the browser refuses a large one", async () => {
    const { backend } = setup(createPixelBackend({ maxCanvasPixels: 4096 * 4096 }));
    const info = { type: "jpeg", width: 6000, height: 4000, orientation: 1, animated: false, hasLocation: false, hasAlpha: false } as const;
    const wide = { ...backend, decode: async () => ({ width: 6000, height: 4000, close: () => {} }) };
    const sizes: number[] = [];
    wide.createSurface = ({ width, height }) => {
      sizes.push(width * height);
      if (width * height > 4096 * 4096) return null;
      return { width, height, fill: () => {}, draw: () => {}, release: () => {}, hasTransparentPixels: () => false, encode: async (type) => new Blob(["x"], { type: `image/${type}` }) };
    };
    const limits = { maxPixels: 1e8, maxSide: 16_384, maxSourcePixels: 1e9 };
    const result = await runJob({ kind: "process", file: jpeg({ width: 6000, height: 4000 }), info, options: { quality: 0.8 }, limits }, wide, {});
    expect(sizes).toHaveLength(2);
    expect(result.notes).toEqual(["size-limited"]);
    expect(result.width * result.height).toBeLessThanOrEqual(4096 * 4096);
    await expect(runJob({ kind: "process", file: new Blob(), info, options: {}, limits: { ...limits, maxSourcePixels: 1e6 } }, wide, {})).rejects.toMatchObject({ kind: "too-large" });
  });

  it("opens a very large photo at a reduced size", async () => {
    const { backend } = setup();
    const asked: unknown[] = [];
    const spying: PixelBackend = { ...backend, decode: async (_, size) => {
      asked.push(size);
      return backend.decode(jpeg({ width: size!.width, height: size!.height, pixels: flat(size!.width, size!.height) }), null);
    } };
    const info = { type: "jpeg", width: 8160, height: 6120, orientation: 1, animated: false, hasLocation: false, hasAlpha: false } as const;
    const result = await runJob({
      kind: "process", file: new Blob(["x"]), info, options: { resize: { maxWidth: 40 }, format: "png" }, limits: { maxPixels: 1e8, maxSide: 16_384, maxSourcePixels: 1e9 },
    }, spying, {});
    expect(asked).toEqual([{ width: 128, height: 96 }]);
    expect(result).toMatchObject({ width: 40, height: 30 });
    expect(show(backend).every((row) => row === "A".repeat(40))).toBe(true);
  });

  it("gives all memory back, also after a cancel or an error", async () => {
    const photo = () => jpeg({ width: 64, height: 64, pixels: flat(64, 64), extra: heavy(100_000) });
    for (let stopAt = 1; stopAt <= 6; stopAt++) {
      const controller = new AbortController();
      let pauses = 0;
      const { backend, process } = setup(createPixelBackend({ onPause: () => ++pauses === stopAt && controller.abort() }));
      await expect(process(photo(), { resize: { maxWidth: 8 }, targetBytes: 1, signal: controller.signal })).rejects.toMatchObject({ name: "AbortError" });
      expect(backend.open()).toBe(0);
    }
    const failing = createPixelBackend({ bytesFor: () => { throw new Error("full"); } });
    await expect(setup(failing).process(photo(), { quality: 0.5 })).rejects.toThrow("full");
    expect(failing.open()).toBe(0);
  });

  it("closes the photo before encoding", async () => {
    let openWhileEncoding = -1;
    const backend: PixelBackend = createPixelBackend({ bytesFor: () => (openWhileEncoding = backend.open(), 10) });
    await setup(backend).process(jpeg({ width: 64, height: 64, pixels: flat(64, 64) }), { resize: { maxWidth: 8 } });
    expect(openWhileEncoding).toBe(1);
  });

  it("reports progress up to 1", async () => {
    const seen: number[] = [];
    const hooks: ProcessImageHooks = { onProgress: (fraction) => seen.push(fraction) };
    await setup().process(jpeg({ width: 8, height: 8, pixels: flat(8, 8), extra: heavy(100_000) }), { targetBytes: 30, ...hooks });
    expect(seen).toEqual([...seen].sort((a, b) => a - b));
    expect(seen.at(-1)).toBe(1);
  });

  it("explains what is wrong", async () => {
    const { process } = setup();
    await expect(process(new File(["not a picture at all"], "a.jpg"))).rejects.toMatchObject({ kind: "unsupported" });
    await expect(process(jpeg({ width: 2, height: 2, pixels: flat(2, 2) }), { quality: 80 })).rejects.toThrow("quality has to be between 0 and 1");
    await expect(setup(createPixelBackend({ realPixels: false })).process(jpeg({ width: 2, height: 2 }), { quality: 0.8 })).rejects.toMatchObject({ kind: "blocked" });
    const broken = { ...createPixelBackend(), decode: async () => { throw new Error("InvalidStateError"); } };
    await expect(setup(broken).process(jpeg({ width: 2, height: 2 }), { quality: 0.8 })).rejects.toMatchObject({ kind: "decode" });
  });
});

describe("estimateSize", () => {
  it("encodes small results completely", async () => {
    const { backend, estimate, process } = setup();
    const photo = jpeg({ width: 200, height: 100, pixels: flat(200, 100), extra: heavy(200_000), gps: true });
    const sizes = await estimate(photo);
    expect(sizes.original).toEqual({ bytes: photo.size, width: 200, height: 100, type: "jpeg" });
    expect(sizes.medium).toEqual({ bytes: (await process(photo, IMAGE_PRESETS.medium)).after.bytes, width: 200, height: 100, type: "webp" });
    expect(sizes.small.bytes).toBeLessThan(sizes.high.bytes);
    expect(backend.decodedSizes).toHaveLength(2); // Once for all estimates, once for the comparison.
    expect(backend.open()).toBe(0);
  });

  it("samples large results from the right places and stays close", async () => {
    const backend = createPixelBackend();
    const { estimate, process } = setup(backend);
    const [width, height] = [1200, 900];
    const pixels = Array.from({ length: width * height }, (_, i) => (i % width < width / 2 ? COLORS.A : COLORS.B) as [number, number, number]);
    const photo = jpeg({ width, height, pixels, orientation: 6, extra: heavy(3_000_000) });
    const choices = { web: { format: "webp", quality: 0.8 }, capped: { format: "webp", targetBytes: 1000 } } satisfies Record<string, ProcessImageOptions>;
    const { web, capped } = await estimate(photo, { choices });
    const sample = backend.encoded[0];
    expect([sample.width, sample.height]).toEqual([768, 768]);
    const rows = showPixels(sample, COLORS);
    expect(rows[0]).toMatch(/^A+$/);
    expect(rows[767]).toMatch(/^B+$/);
    const real = await process(photo, choices.web);
    expect(web).toMatchObject({ width: 900, height: 1200, type: "webp" });
    expect(Math.abs(web.bytes / real.after.bytes - 1)).toBeLessThan(0.02);
    expect(capped.bytes).toBe(1000);
    // A million pixels in plain JavaScript take a while on a busy computer.
  }, 30_000);

  it("never promises more than the original, and leaves animations alone", async () => {
    const { estimate } = setup(createPixelBackend({ bytesFor: () => 90_000 }));
    const photo = jpeg({ width: 20, height: 20, pixels: flat(20, 20) });
    expect((await estimate(photo)).high).toMatchObject({ bytes: photo.size, type: "jpeg" });
    const moving = gif({ width: 9, height: 9, frames: 2 });
    expect((await estimate(moving)).small).toMatchObject({ bytes: moving.size, type: "gif" });
  });
});
