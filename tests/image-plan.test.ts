import { describe, expect, it } from "vitest";
import { IMAGE_PRESETS, turnedSize } from "../src/image";
import type { ImageInfo, Orientation, ProcessImageOptions } from "../src/image";
import { canvasLimitsFor } from "../src/image/canvas/canvas-limits";
import { fileNameFor } from "../src/image/mime-types";
import { downscaleSteps, reducedDecodeSize } from "../src/image/processing/downscale-steps";
import { cornersOf, scaling } from "../src/image/processing/matrix";
import { formatCandidates, wantedFormat } from "../src/image/processing/output-format";
import { planImage, type CanvasLimits } from "../src/image/processing/plan";
import { sampleTiles, scaleSample } from "../src/image/processing/sample-tiles";
import { searchTargetSize } from "../src/image/processing/target-size";
import { workKind } from "../src/image/processing/work-kind";

const LIMITS: CanvasLimits = { maxPixels: 16_777_216, maxSide: 16_384, maxSourcePixels: 1e9 };
const plan = (width: number, height: number, options: ProcessImageOptions, orientation: Orientation = 1, limits = LIMITS) =>
  planImage({ width, height }, orientation, options, limits);
const sizeOf = (...args: Parameters<typeof plan>) => Object.values(plan(...args).output);

describe("planImage", () => {
  it("fits within limits, keeps proportions, and never enlarges by default", () => {
    expect(sizeOf(4000, 3000, { resize: { maxWidth: 1600, maxHeight: 1600 } })).toEqual([1600, 1200]);
    expect(sizeOf(4000, 3000, { resize: { maxHeight: 600 } })).toEqual([800, 600]);
    expect(sizeOf(4000, 3000, { resize: { maxWidth: 1600, maxHeight: 1600 } }, 6)).toEqual([1200, 1600]);
    expect(sizeOf(400, 300, { resize: { maxWidth: 1600 } })).toEqual([400, 300]);
    expect(sizeOf(400, 300, { resize: { maxWidth: 1600, enlarge: true } })).toEqual([1600, 1200]);
    expect(sizeOf(400, 300, { resize: {} })).toEqual([400, 300]);
    expect(sizeOf(10_000, 3, { resize: { maxWidth: 100 } })).toEqual([100, 1]);
  });

  it("covers and contains exact sizes", () => {
    const cover = plan(4000, 3000, { resize: { width: 500, height: 500, fit: "cover" } });
    expect(cover).toMatchObject({ output: { width: 500, height: 500 }, uncovered: false, changes: ["cropped", "resized"] });
    const contain = plan(4000, 3000, { resize: { width: 500, height: 500, fit: "contain" } });
    expect(contain).toMatchObject({ output: { width: 500, height: 500 }, window: { x: 0, y: 62, width: 500, height: 375 }, uncovered: true });
    // Without enlarging, cover keeps the shape and contain keeps the size.
    expect(sizeOf(200, 100, { resize: { width: 400, height: 400, fit: "cover" } })).toEqual([100, 100]);
    expect(plan(200, 100, { resize: { width: 400, height: 400, fit: "contain" } })).toMatchObject({ output: { width: 400, height: 400 }, window: { x: 100, y: 150, width: 200, height: 100 } });
    expect(sizeOf(200, 100, { resize: { width: 400, height: 400, fit: "cover", enlarge: true } })).toEqual([400, 400]);
  });

  it("turns by any angle and knows whether corners stay empty", () => {
    expect(turnedSize({ width: 400, height: 300 }, 90)).toEqual({ width: 300, height: 400 });
    expect(turnedSize({ width: 400, height: 300 }, -270)).toEqual({ width: 300, height: 400 });
    expect(turnedSize({ width: 100, height: 100 }, 45)).toEqual({ width: 141, height: 141 });
    expect(plan(400, 300, { rotate: 90 })).toMatchObject({ output: { width: 300, height: 400 }, uncovered: false, changes: ["rotated"] });
    expect(plan(400, 300, { rotate: 360 }).changes).toEqual([]);
    expect(plan(400, 300, { rotate: 10 }).uncovered).toBe(true);
    const box = turnedSize({ width: 400, height: 300 }, 10);
    const middle = { x: box.width / 2 - 100, y: box.height / 2 - 75, width: 200, height: 150 };
    expect(plan(400, 300, { rotate: 10, crop: middle })).toMatchObject({ output: { width: 200, height: 150 }, uncovered: false });
  });

  it("clips the crop to the picture and refuses one outside it", () => {
    expect(sizeOf(400, 300, { crop: { x: -10, y: 200, width: 110, height: 500 } })).toEqual([100, 100]);
    expect(plan(400, 300, { crop: { x: 0, y: 0, width: 400, height: 300 } }).changes).toEqual([]);
    expect(() => plan(400, 300, { crop: { x: 400, y: 0, width: 10, height: 10 } })).toThrow("outside the picture");
    expect(() => plan(400, 300, { crop: { x: NaN, y: 0, width: 10, height: 10 } })).toThrow(RangeError);
    expect(() => plan(400, 300, { resize: { maxWidth: 0 } })).toThrow("maxWidth has to be above 0");
    expect(() => plan(400, 300, { rotate: NaN })).toThrow(RangeError);
  });

  it("maps the used part of the picture exactly onto the output, for every orientation", () => {
    for (const orientation of [1, 2, 3, 4, 5, 6, 7, 8] as Orientation[]) {
      const { matrix, output } = plan(1000, 750, { resize: { maxWidth: 333 } }, orientation);
      const corners = cornersOf(matrix, { x: 0, y: 0, width: 1000, height: 750 });
      expect(Math.min(...corners.map((p) => p.x))).toBeCloseTo(0);
      expect(Math.max(...corners.map((p) => p.x))).toBeCloseTo(output.width);
      expect(Math.max(...corners.map((p) => p.y))).toBeCloseTo(output.height);
    }
  });

  it("stays within the canvas limits and says so", () => {
    const large = plan(8160, 6120, {});
    expect(large.limited).toBe(true);
    expect(large.output.width * large.output.height).toBeLessThanOrEqual(LIMITS.maxPixels);
    expect(large.output.width / large.output.height).toBeCloseTo(8160 / 6120, 2);
    expect(sizeOf(30_000, 100, {})).toEqual([16_384, 54]);
    expect(plan(8160, 6120, { resize: { maxWidth: 2000 } }).limited).toBe(false);
  });
});

describe("shrinking in steps", () => {
  const steps = (width: number, height: number, scale: number, limits = LIMITS) => {
    const window = { x: 0, y: 0, width: Math.round(width * scale), height: Math.round(height * scale) };
    return downscaleSteps({ width, height }, scaling(scale, scale), window, limits);
  };
  it("halves until the last draw shrinks by at most half", () => {
    expect(steps(4000, 3000, 0.6).sizes).toEqual([]);
    expect(steps(4000, 3000, 0.5).sizes).toEqual([{ width: 2000, height: 1500 }]);
    expect(steps(4000, 3000, 0.1).sizes).toEqual([{ width: 2000, height: 1500 }, { width: 1000, height: 750 }, { width: 500, height: 375 }]);
    expect(steps(4000, 3000, 2).sizes).toEqual([]);
  });
  it("skips canvases that are too large for the device", () => {
    expect(steps(12_000, 9000, 0.1).sizes[0]).toEqual({ width: 3000, height: 2250 });
  });
  it("only reads the part that is needed", () => {
    const { matrix, window } = plan(4000, 3000, { crop: { x: 1000, y: 1000, width: 400, height: 400 }, resize: { maxWidth: 100 } });
    const { region } = downscaleSteps({ width: 4000, height: 3000 }, matrix, window, LIMITS);
    expect(region).toEqual({ x: 992, y: 992, width: 416, height: 416 });
  });
  it("opens only very large photos at a reduced size, with pixels to spare", () => {
    const matrixFor = (side: number) => plan(8160, 6120, { resize: { maxWidth: side } }).matrix;
    expect(reducedDecodeSize({ width: 8160, height: 6120 }, matrixFor(1000), 24e6)).toEqual({ width: 2040, height: 1530 });
    expect(reducedDecodeSize({ width: 8160, height: 6120 }, matrixFor(3000), 24e6)).toBeNull();
    expect(reducedDecodeSize({ width: 4000, height: 3000 }, matrixFor(100), 24e6)).toBeNull();
  });
});

describe("searchTargetSize", () => {
  /** Roughly how JPEG behaves: more pixels and higher quality cost more, and the top is expensive. */
  const encoder = (fullBytes: number, lossless = false) => {
    const attempts: { scale: number; quality: number }[] = [];
    return { attempts, encode: async (attempt: { scale: number; quality: number }) => {
      attempts.push(attempt);
      return { bytes: Math.round(fullBytes * attempt.scale ** 2 * (lossless ? 1 : attempt.quality ** 2)), lossless };
    } };
  };
  const options = { maxQuality: 0.9, minQuality: 0.5, minScale: 0.01 };

  it("stops at once when the best quality fits", async () => {
    const { attempts, encode } = encoder(1000);
    expect(await searchTargetSize({ ...options, targetBytes: 900 }, encode)).toMatchObject({ reached: true, attempt: { scale: 1, quality: 0.9 } });
    expect(attempts).toHaveLength(1);
  });
  it("lowers the quality before the dimensions, and uses most of the room", async () => {
    const { attempts, encode } = encoder(1_000_000);
    const found = await searchTargetSize({ ...options, targetBytes: 500_000 }, encode);
    expect(found).toMatchObject({ reached: true, attempt: { scale: 1 } });
    expect(found.result.bytes).toBeGreaterThan(450_000);
    expect(attempts.length).toBeLessThanOrEqual(7);
  });
  it("shrinks the picture when quality alone is not enough", async () => {
    for (const lossless of [false, true]) {
      const { attempts, encode } = encoder(10_000_000, lossless);
      const found = await searchTargetSize({ ...options, targetBytes: 200_000 }, encode);
      expect(found.reached).toBe(true);
      expect(found.attempt.scale).toBeLessThan(1);
      expect(found.result.bytes).toBeGreaterThan(100_000);
      expect(attempts.length).toBeLessThanOrEqual(12);
    }
  });
  it("gives the smallest attempt when the target cannot be reached", async () => {
    const found = await searchTargetSize({ ...options, minScale: 0.5, targetBytes: 10 }, encoder(1_000_000).encode);
    expect(found).toMatchObject({ reached: false, attempt: { scale: 0.5, quality: 0.5 } });
  });
});

describe("output format", () => {
  it("falls back by transparency and always ends at PNG", () => {
    expect(formatCandidates("webp", false)).toEqual(["webp", "jpeg", "png"]);
    expect(formatCandidates("webp", true)).toEqual(["webp", "png"]);
    expect(formatCandidates("avif", true)).toEqual(["avif", "webp", "png"]);
    expect(formatCandidates("jpeg", true)).toEqual(["jpeg", "png"]);
    expect(formatCandidates("png", false)).toEqual(["png"]);
  });
  it("replaces types that no browser writes", () => {
    expect(wantedFormat({ type: "heic", hasAlpha: false })).toBe("jpeg");
    expect(wantedFormat({ type: "gif", hasAlpha: true })).toBe("png");
    expect(wantedFormat({ type: "png", hasAlpha: true }, "auto")).toBe("webp");
  });
  it("names files after their type", () => {
    expect(fileNameFor("IMG_1.HEIC", "jpeg")).toBe("IMG_1.jpg");
    expect(fileNameFor("photo.JPEG", "jpeg")).toBe("photo.JPEG");
    expect(fileNameFor("a.b.png", "webp")).toBe("a.b.webp");
    expect(fileNameFor("no extension", "png")).toBe("no extension.png");
    expect(fileNameFor(undefined, "png")).toBe("image.png");
    expect(fileNameFor(".png", "webp")).toBe("image.webp");
  });
});

describe("workKind", () => {
  const info: ImageInfo = { type: "jpeg", width: 1000, height: 800, orientation: 1, animated: false, hasLocation: true, hasAlpha: false };
  it("leaves the pixels alone when nothing has to change", () => {
    expect(workKind(info, 5000, {})).toBe("strip");
    expect(workKind(info, 5000, { resize: { maxWidth: 2000 }, format: "jpeg" })).toBe("strip");
    expect(workKind(info, 5000, { targetBytes: 6000 })).toBe("strip");
    expect(workKind({ ...info, type: "heic" }, 5000, IMAGE_PRESETS.original)).toBe("strip");
  });
  it("renders for every real wish", () => {
    for (const options of [{ quality: 0.8 }, { targetBytes: 4000 }, { resize: { maxWidth: 500 } }, { rotate: 90 }, { flip: "both" }, { format: "webp" }, IMAGE_PRESETS.high] as ProcessImageOptions[]) {
      expect(workKind(info, 5000, options)).toBe("render");
    }
    expect(workKind({ ...info, hasAlpha: true }, 5000, { background: "red" })).toBe("render");
  });
  it("passes animations through, whatever is asked", () => {
    expect(workKind({ ...info, type: "gif", animated: true }, 5000, IMAGE_PRESETS.small)).toBe("animated");
  });
});

describe("sampleTiles", () => {
  it("takes pieces from all over the picture without overlap", () => {
    const sheet = sampleTiles({ width: 2560, height: 1920 });
    expect(sheet).toMatchObject({ width: 768, height: 768 });
    expect(sheet.tiles).toHaveLength(9);
    for (const { from } of sheet.tiles) expect(from.x + from.width <= 2560 && from.y + from.height <= 1920).toBe(true);
    expect(sampleTiles({ width: 100, height: 9000 })).toMatchObject({ width: 100, height: 768 });
  });
  it("counts headers once", () => {
    expect(scaleSample(1620, "jpeg", { width: 100, height: 100 }, { width: 1000, height: 100 })).toBe(10_620);
  });
});

describe("canvasLimitsFor", () => {
  it("is careful on iPhones, and on iPads that say they are a Mac", () => {
    const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/26.0 Safari/605.1.15";
    expect(canvasLimitsFor({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)", maxTouchPoints: 5 }).maxPixels).toBe(16_777_216);
    expect(canvasLimitsFor({ userAgent: mac, maxTouchPoints: 5 }).maxPixels).toBe(16_777_216);
    expect(canvasLimitsFor({ userAgent: mac, maxTouchPoints: 0 }).maxPixels).toBeGreaterThan(50_000_000);
  });
});
