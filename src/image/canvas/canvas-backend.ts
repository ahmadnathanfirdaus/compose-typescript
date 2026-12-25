import { mimeOf } from "../mime-types";
import type { EncodableType, ImageSize } from "../types";
import type { DrawOptions, ImageBackend, Picture, Surface } from "./backend";

type AnyCanvas = OffscreenCanvas | HTMLCanvasElement;
type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

interface CanvasSurface extends Surface {
  canvas: AnyCanvas;
}
interface CanvasPicture extends Picture {
  source: CanvasImageSource;
}

/** iOS keeps canvas memory for a while after the last reference is gone, unless the canvas is made empty. */
const freeCanvas = (canvas: AnyCanvas) => {
  canvas.width = 0;
  canvas.height = 0;
};

const encodeCanvas = (canvas: AnyCanvas, type: string, quality?: number): Promise<Blob | null> =>
  "convertToBlob" in canvas
    ? canvas.convertToBlob({ type, quality }).catch(() => null)
    : new Promise((resolve) => canvas.toBlob(resolve, type, quality));

/** Canvases above this size are checked first: iOS returns an empty one instead of an error. */
const CHECK_ABOVE_PIXELS = 16_000_000;

const keepsPixels = (context: Context, { width, height }: ImageSize): boolean => {
  context.fillRect(width - 1, height - 1, 1, 1);
  const kept = context.getImageData(width - 1, height - 1, 1, 1).data[3] === 255;
  context.clearRect(width - 1, height - 1, 1, 1);
  return kept;
};

/** Rows read at once when looking for transparent pixels. */
const ROWS = 256;

const wrapCanvas = (canvas: AnyCanvas, context: Context): CanvasSurface => ({
  canvas,
  width: canvas.width,
  height: canvas.height,
  fill: (color) => {
    context.save();
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = color;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.restore();
  },
  draw: (source, { region: { x, y, width, height }, matrix, clip }: DrawOptions) => {
    const image = "canvas" in source ? (source as CanvasSurface).canvas : (source as CanvasPicture).source;
    context.save();
    if (clip) {
      context.beginPath();
      context.rect(clip.x, clip.y, clip.width, clip.height);
      context.clip();
    }
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.setTransform(...matrix);
    context.drawImage(image, x, y, width, height, x, y, width, height);
    context.restore();
  },
  encode: (type, quality) => encodeCanvas(canvas, mimeOf(type), quality),
  hasTransparentPixels: () => {
    for (let top = 0; top < canvas.height; top += ROWS) {
      const { data } = context.getImageData(0, top, canvas.width, Math.min(ROWS, canvas.height - top));
      // Blending at the edges can leave 254, which nobody can see.
      for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return true;
    }
    return false;
  },
  release: () => freeCanvas(canvas),
});

const wrapBitmap = (bitmap: ImageBitmap): CanvasPicture =>
  ({ source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() });

const decodeBitmap = async (file: Blob, size: ImageSize | null): Promise<CanvasPicture> => {
  if (size) {
    try {
      return wrapBitmap(await createImageBitmap(file, { resizeWidth: size.width, resizeHeight: size.height, resizeQuality: "high" }));
    } catch {
      // Older browsers do not know these options.
    }
  }
  return wrapBitmap(await createImageBitmap(file));
};

/** Some browsers open more types in an <img> than through createImageBitmap. */
const decodeElement = async (file: Blob): Promise<CanvasPicture> => {
  const url = URL.createObjectURL(file);
  const image = new Image();
  const close = () => {
    image.removeAttribute("src");
    URL.revokeObjectURL(url);
  };
  try {
    image.src = url;
    await image.decode();
    return { source: image, width: image.naturalWidth, height: image.naturalHeight, close };
  } catch (error) {
    close();
    throw error;
  }
};

const TEST_COLORS = ["#c81e3c", "#28a050", "#3246c8", "#f0dc14"];
const TEST_VALUES = [[200, 30, 60], [40, 160, 80], [50, 70, 200], [240, 220, 20]];

const createBackend = (createCanvas: (size: ImageSize) => AnyCanvas, decode: ImageBackend["decode"]): ImageBackend => {
  const contextOf = (canvas: AnyCanvas) => canvas.getContext("2d") as Context | null;
  let realPixels: boolean | null = null;
  return {
    decode,
    createSurface: (size) => {
      try {
        const canvas = createCanvas(size);
        const context = contextOf(canvas);
        if (context && (size.width * size.height <= CHECK_ABOVE_PIXELS || keepsPixels(context, size))) return wrapCanvas(canvas, context);
        freeCanvas(canvas);
      } catch {
        // Some browsers throw for sizes they cannot hold.
      }
      return null;
    },
    returnsRealPixels: () => {
      if (realPixels !== null) return realPixels;
      const canvas = createCanvas({ width: TEST_COLORS.length, height: 1 });
      const context = contextOf(canvas);
      if (!context) return (realPixels = false);
      TEST_COLORS.forEach((color, i) => {
        context.fillStyle = color;
        context.fillRect(i, 0, 1, 1);
      });
      const { data } = context.getImageData(0, 0, TEST_COLORS.length, 1);
      // Brave changes the lowest bits, which does no harm.
      realPixels = TEST_VALUES.every((rgb, i) => rgb.every((value, channel) => Math.abs(data[i * 4 + channel] - value) <= 4));
      freeCanvas(canvas);
      return realPixels;
    },
    pause: () => new Promise((resolve) => setTimeout(resolve)),
  };
};

export const canUseOffscreenCanvas = (): boolean => {
  try {
    return typeof createImageBitmap === "function" && new OffscreenCanvas(1, 1).getContext("2d") !== null;
  } catch {
    return false;
  }
};

export const createOffscreenBackend = (): ImageBackend =>
  createBackend(({ width, height }) => new OffscreenCanvas(width, height), decodeBitmap);

export const createDocumentBackend = (): ImageBackend =>
  createBackend(
    ({ width, height }) => Object.assign(document.createElement("canvas"), { width, height }),
    (file, size) => (typeof createImageBitmap === "function" ? decodeBitmap(file, size).catch(() => decodeElement(file)) : decodeElement(file)),
  );

const oneByOne = (): AnyCanvas =>
  typeof document === "undefined" ? new OffscreenCanvas(1, 1) : Object.assign(document.createElement("canvas"), { width: 1, height: 1 });

/** Browsers return PNG instead of an error for types they cannot write, so only the answer counts. */
export const probeEncoder = async (type: EncodableType): Promise<boolean> => {
  const canvas = oneByOne();
  // Without a context there is nothing to encode, and some browsers then return null.
  if (!canvas.getContext("2d")) return false;
  return (await encodeCanvas(canvas, mimeOf(type)))?.type === mimeOf(type);
};
