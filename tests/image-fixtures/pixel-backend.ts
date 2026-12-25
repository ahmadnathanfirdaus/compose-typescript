import { inflateSync } from "node:zlib";
import type { DrawOptions, ImageBackend, Picture, Surface } from "../../src/image/canvas/backend";
import { asciiAt, viewOf } from "../../src/image/formats/bytes";
import { readImageInfo } from "../../src/image";
import { invert } from "../../src/image/processing/matrix";
import type { EncodableType, ImageSize } from "../../src/image";

interface Raster extends ImageSize {
  /** Red, green, blue, alpha per pixel. */
  data: Float32Array;
}
interface Held extends Raster {
  closed: boolean;
}

export interface EncodedPicture extends Raster {
  asked: EncodableType;
  type: EncodableType;
  quality: number;
}

export interface PixelBackendOptions {
  writes?: EncodableType[];
  /** Largest canvas that works, like the limit on iPhones. */
  maxCanvasPixels?: number;
  /** Browsers disagree on this one, and the result must not depend on it. */
  appliesExif?: boolean;
  realPixels?: boolean;
  /** Size of an encoded picture. */
  bytesFor?: (type: EncodableType, quality: number, size: ImageSize) => number;
  onPause?: () => void;
}

export interface PixelBackend extends ImageBackend {
  encoded: EncodedPicture[];
  decodedSizes: ImageSize[];
  /** Canvases and pictures that were not given back. */
  open(): number;
  peakPixels(): number;
}

/** The fixtures store plain pixels, so a decoder is only a few lines. */
const decodeFixture = async (file: Blob): Promise<Raster> => {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (asciiAt(bytes, 1, 3) === "PNG") {
    let width = 0, height = 0, raw = new Uint8Array(0);
    for (let at = 8; at < bytes.length;) {
      const length = viewOf(bytes).getUint32(at);
      const body = bytes.subarray(at + 8, at + 8 + length);
      if (asciiAt(bytes, at + 4, 4) === "IHDR") [width, height] = [viewOf(body).getUint32(0), viewOf(body).getUint32(4)];
      if (asciiAt(bytes, at + 4, 4) === "IDAT") raw = new Uint8Array(inflateSync(body));
      at += 12 + length;
    }
    const data = new Float32Array(width * height * 4);
    for (let y = 0; y < height; y++) data.set(raw.subarray(y * (width * 4 + 1) + 1, (y + 1) * (width * 4 + 1)), y * width * 4);
    return { width, height, data };
  }
  const at = bytes.findIndex((byte, i) => byte === 0xff && bytes[i + 1] === 0xc0);
  const [height, width] = [viewOf(bytes).getUint16(at + 5), viewOf(bytes).getUint16(at + 7)];
  const scan = bytes.findIndex((byte, i) => byte === 0xff && bytes[i + 1] === 0xda) + 10;
  const data = new Float32Array(width * height * 4);
  for (let i = 0; i < width * height; i++) data.set([...bytes.subarray(scan + i * 3, scan + i * 3 + 3), 255], i * 4);
  return { width, height, data };
};

const turnUpright = (raster: Raster, orientation: number): Raster => {
  if (orientation !== 6) return raster;
  const { width: w, height: h } = raster;
  const data = new Float32Array(raster.data.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.set(raster.data.subarray((y * w + x) * 4, (y * w + x) * 4 + 4), (x * h + h - 1 - y) * 4);
  return { width: h, height: w, data };
};

const COLORS: Record<string, number[]> = { "#ffffff": [255, 255, 255, 255], black: [0, 0, 0, 255], red: [255, 0, 0, 255] };

/** Blends the four nearest pixels, like a canvas does, and nothing more. So skipping pixels while shrinking shows. */
const drawOnto = (target: Raster, source: Raster, { region, matrix, clip }: DrawOptions) => {
  const [a, b, c, d, e, f] = invert(matrix);
  const clamp = (value: number, from: number, length: number) => Math.min(from + length - 1, Math.max(from, value));
  for (let y = 0; y < target.height; y++) {
    for (let x = 0; x < target.width; x++) {
      const [px, py] = [x + 0.5, y + 0.5];
      if (clip && (px < clip.x || py < clip.y || px > clip.x + clip.width || py > clip.y + clip.height)) continue;
      const [sx, sy] = [a * px + c * py + e, b * px + d * py + f];
      if (sx < region.x || sy < region.y || sx > region.x + region.width || sy > region.y + region.height) continue;
      const [left, top] = [Math.floor(sx - 0.5), Math.floor(sy - 0.5)];
      const [fx, fy] = [sx - 0.5 - left, sy - 0.5 - top];
      const pixel = [0, 0, 0, 0];
      for (const [dx, dy, weight] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) {
        const at = (clamp(top + dy, region.y, region.height) * source.width + clamp(left + dx, region.x, region.width)) * 4;
        for (let i = 0; i < 4; i++) pixel[i] += source.data[at + i] * weight;
      }
      const at = (y * target.width + x) * 4;
      const cover = pixel[3] / 255;
      for (let i = 0; i < 3; i++) target.data[at + i] = pixel[i] * cover + target.data[at + i] * (1 - cover);
      target.data[at + 3] = Math.max(target.data[at + 3], pixel[3]);
    }
  }
};

export const createPixelBackend = ({
  writes = ["jpeg", "png", "webp"], maxCanvasPixels = Infinity, appliesExif = false, realPixels = true,
  bytesFor = (type, quality, { width, height }) => Math.round(width * height * (type === "png" ? 3 : quality)), onPause,
}: PixelBackendOptions = {}): PixelBackend => {
  const held = new Set<Held>();
  let peak = 0;
  const hold = <T extends Raster>(raster: T): T & Held => {
    const item = Object.assign(raster, { closed: false });
    held.add(item);
    peak = Math.max(peak, [...held].reduce((sum, { width, height }) => sum + width * height, 0));
    return item;
  };
  const drop = (item: Held) => {
    item.closed = true;
    held.delete(item);
  };
  const backend: PixelBackend = {
    encoded: [],
    decodedSizes: [],
    open: () => held.size,
    peakPixels: () => peak,
    decode: async (file, size): Promise<Picture> => {
      let raster = await decodeFixture(file);
      if (appliesExif) raster = turnUpright(raster, (await readImageInfo(file))!.orientation);
      if (size) {
        const small = { ...size, data: new Float32Array(size.width * size.height * 4) };
        drawOnto(small, raster, { region: { x: 0, y: 0, ...raster }, matrix: [size.width / raster.width, 0, 0, size.height / raster.height, 0, 0] });
        raster = small;
      }
      backend.decodedSizes.push({ width: raster.width, height: raster.height });
      const picture = hold(raster);
      return Object.assign(picture, { close: () => drop(picture) });
    },
    createSurface: ({ width, height }): Surface | null => {
      if (width * height > maxCanvasPixels) return null;
      const surface = hold({ width, height, data: new Float32Array(width * height * 4) });
      return Object.assign(surface, {
        fill: (color: string) => {
          for (let i = 0; i < surface.data.length; i += 4) surface.data.set(COLORS[color], i);
        },
        draw: (source: Picture | Surface, options: DrawOptions) => {
          if ((source as unknown as Held).closed || surface.closed) throw new Error("used after it was closed");
          drawOnto(surface, source as unknown as Held, options);
        },
        encode: async (asked: EncodableType, quality: number) => {
          if (surface.closed) throw new Error("used after it was closed");
          const type = writes.includes(asked) ? asked : "png";
          backend.encoded.push({ width, height, data: surface.data.slice(), asked, type, quality });
          return new Blob([new Uint8Array(bytesFor(type, quality, { width, height }))], { type: `image/${type}` });
        },
        hasTransparentPixels: () => surface.data.some((value, i) => i % 4 === 3 && value < 250),
        release: () => drop(surface),
      });
    },
    returnsRealPixels: () => realPixels,
    pause: async () => onPause?.(),
  };
  return backend;
};

/** One letter per known color, one string per row. Makes a picture readable in an assertion. */
export const showPixels = ({ width, height, data }: Raster, names: Record<string, number[]>): string[] =>
  Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => {
    const at = (y * width + x) * 4;
    if (data[at + 3] < 128) return ".";
    return Object.keys(names).find((name) => names[name].every((value, i) => Math.abs(value - data[at + i]) <= 2)) ?? "?";
  }).join(""));
