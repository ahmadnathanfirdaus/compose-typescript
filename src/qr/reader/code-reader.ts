import { ImageError } from "../../image/image-error.ts";
import type { CodeCorners, CodeFormat, DetectedCode } from "../types.ts";
import { library } from "./library-client.ts";
import { createNativeDetector, nativeFormats } from "./native-detector.ts";

export interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface Shot {
  video: HTMLVideoElement;
  /** The part to look at, in px of the camera picture. */
  area: Area;
  /** The library makes the picture this large. The browser decides by itself. */
  longSide: number;
}
/** Something that has a picture: an element, or a bitmap. */
export type PictureSource = Exclude<ImageBitmapSource, Blob>;

export interface CodeReader {
  /** What it finds. Fewer than asked for where the browser does not know them all. */
  readonly formats: readonly CodeFormat[];
  readFrame(shot: Shot): Promise<DetectedCode[]>;
  readPicture(source: Blob | PictureSource): Promise<DetectedCode[]>;
}

export const middleOf = ({ corners }: DetectedCode): { x: number; y: number } =>
  ({ x: corners.reduce((sum, p) => sum + p.x, 0) / corners.length, y: corners.reduce((sum, p) => sum + p.y, 0) / corners.length });

const isInside = (code: DetectedCode, { x, y, width, height }: Area): boolean => {
  const middle = middleOf(code);
  return middle.x >= x && middle.y >= y && middle.x <= x + width && middle.y <= y + height;
};
const movedBy = (code: DetectedCode, { x, y }: Area): DetectedCode =>
  ({ ...code, corners: code.corners.map((p) => ({ x: p.x + x, y: p.y + y })) as unknown as CodeCorners });

const FOREIGN = "The picture comes from another site, which does not let this page read it.";

const bitmapOf = async (source: PictureSource): Promise<ImageBitmap> => {
  // It may still be loading.
  if (source instanceof HTMLImageElement) await source.decode();
  try {
    return await createImageBitmap(source);
  } catch (error) {
    if (!(source instanceof HTMLImageElement)) throw error;
    // Safari does not take an <img> with an SVG, but draws it.
    const canvas = document.createElement("canvas");
    Object.assign(canvas, { width: source.naturalWidth || source.width, height: source.naturalHeight || source.height });
    canvas.getContext("2d")!.drawImage(source, 0, 0, canvas.width, canvas.height);
    return createImageBitmap(canvas);
  }
};

/** Everywhere, for QR codes. */
class LibraryReader implements CodeReader {
  readonly formats: readonly CodeFormat[] = ["qr_code"];
  private canvas: HTMLCanvasElement | null = null;

  async readFrame({ video, area, longSide }: Shot): Promise<DetectedCode[]> {
    const { x, y, width, height } = area;
    const { hasCanvas } = await library.prepare();
    if (hasCanvas) {
      const bitmap = await createImageBitmap(video, x, y, width, height);
      return (await library.read({ kind: "frame", bitmap, longSide })).map((code) => movedBy(code, area));
    }
    const scale = Math.min(1, longSide / Math.max(width, height));
    const canvas = (this.canvas ??= document.createElement("canvas"));
    const size = { width: Math.round(width * scale), height: Math.round(height * scale) };
    if (canvas.width !== size.width || canvas.height !== size.height) Object.assign(canvas, size);
    const context = canvas.getContext("2d", { willReadFrequently: true })!;
    context.drawImage(video, x, y, width, height, 0, 0, size.width, size.height);
    const { data } = context.getImageData(0, 0, size.width, size.height);
    const found = await library.read({ kind: "pixels", pixels: { ...size, data } });
    return found.map((code) => movedBy({ ...code, corners: code.corners.map((p) => ({ x: p.x / scale, y: p.y / scale })) as unknown as CodeCorners }, area));
  }

  async readPicture(source: Blob | PictureSource): Promise<DetectedCode[]> {
    if (source instanceof Blob) return library.read({ kind: "file", file: source });
    try {
      return await library.read({ kind: "picture", bitmap: await bitmapOf(source) });
    } catch (cause) {
      const { name } = cause as Error;
      if (name === "SecurityError" || name === "DataCloneError") throw new ImageError("blocked", { message: FOREIGN, cause });
      if (name === "InvalidStateError" || name === "EncodingError") throw new ImageError("decode", { cause });
      throw cause;
    }
  }
}

/** What the browser brings along. It reads more kinds of codes, and at steeper angles. */
class NativeReader implements CodeReader {
  /** For the rest of the visit when the browser gives up, and for pictures in which it finds nothing. */
  private readonly library: LibraryReader | null;
  private hasFailed = false;
  private readonly detect: ReturnType<typeof createNativeDetector>;

  constructor(readonly formats: readonly CodeFormat[]) {
    this.detect = createNativeDetector(formats);
    this.library = formats.includes("qr_code") ? new LibraryReader() : null;
  }

  async readFrame(shot: Shot): Promise<DetectedCode[]> {
    if (!this.hasFailed) {
      try {
        return (await this.detect(shot.video)).filter((code) => isInside(code, shot.area));
      } catch (error) {
        if (!this.library) throw error;
        this.hasFailed = true;
      }
    }
    return this.library!.readFrame(shot);
  }

  async readPicture(source: Blob | PictureSource): Promise<DetectedCode[]> {
    const found = this.hasFailed ? [] : await this.detect(source).catch(() => []);
    return found.length || !this.library ? found : this.library.readPicture(source);
  }
}

/** null when nothing here reads any of these formats. Downloads the library only when it is needed. */
const open = async (wanted: readonly CodeFormat[]): Promise<CodeReader | null> => {
  const native = (await nativeFormats()).filter((format) => wanted.includes(format));
  if (native.length && (native.includes("qr_code") || !wanted.includes("qr_code"))) return new NativeReader(native);
  if (!wanted.includes("qr_code")) return null;
  await library.prepare();
  return new LibraryReader();
};

/** An object, so the fakes in testing.ts can put another one in its place. */
export const codeReaders = { open };
