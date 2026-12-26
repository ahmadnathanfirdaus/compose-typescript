import type { ImageBackend, Picture } from "../../image/canvas/backend.ts";
import { ImageError } from "../../image/image-error.ts";
import { chain, isSideways, orientationMatrix, scaling, swapped, type Matrix } from "../../image/processing/matrix.ts";
import { openPicture } from "../../image/processing/open-picture.ts";
import { readImageInfo } from "../../image/read-image-info.ts";
import type { CodeCorners, DetectedCode, PictureSize } from "../types.ts";
import type { ReadJob } from "./messages.ts";
import { LARGEST_SIDE, sizesToTry } from "./picture-sizes.ts";
import { PixelReader, type Pixels } from "./pixel-reader.ts";

type AnyCanvas = OffscreenCanvas | HTMLCanvasElement;
interface Source {
  image: CanvasImageSource;
  /** As people see it. */
  size: PictureSize;
  /** From the pixels of the image to the way people see it. */
  upright: Matrix;
}
const LIMITS = { maxPixels: LARGEST_SIDE ** 2, maxSide: LARGEST_SIDE, maxSourcePixels: 270_000_000 };

const resized = ({ text, format, corners }: DetectedCode, by: number): DetectedCode =>
  ({ text, format, corners: corners.map(({ x, y }) => ({ x: x * by, y: y * by })) as unknown as CodeCorners });

const longSideOf = ({ width, height }: PictureSize): number => Math.max(width, height);

/** Draws pictures and reads the codes in them. In the worker, or on the page where there is none. */
export class JobRunner {
  private readonly reader = new PixelReader();
  private canvas: AnyCanvas | null = null;

  constructor(private readonly backend: ImageBackend, private readonly createCanvas: () => AnyCanvas) {}

  async run(job: ReadJob): Promise<DetectedCode[]> {
    if (job.kind === "pixels") return this.reader.read(job.pixels);
    if (job.kind === "file") return this.readFile(job.file);
    const { bitmap } = job;
    try {
      const source: Source = { image: bitmap, size: bitmap, upright: scaling(1, 1) };
      return job.kind === "frame" ? this.readAt(source, Math.min(job.longSide, longSideOf(bitmap))) : this.readThoroughly(source);
    } finally {
      bitmap.close();
    }
  }

  private async readFile(file: Blob): Promise<DetectedCode[]> {
    const info = await readImageInfo(file);
    let picture: Picture;
    let source: Omit<Source, "image">;
    if (info) {
      const shrink = Math.min(1, LARGEST_SIDE / longSideOf(info));
      const opened = await openPicture(this.backend, file, info, LIMITS, () => scaling(shrink, shrink));
      picture = opened.picture;
      const { stored, orientation } = opened;
      source = {
        size: isSideways(orientation) ? swapped(stored) : stored,
        upright: chain(orientationMatrix(orientation, stored), scaling(stored.width / picture.width, stored.height / picture.height)),
      };
    } else {
      // A type that only the browser knows, such as BMP.
      picture = await this.backend.decode(file, null).catch((cause: unknown) => { throw new ImageError("decode", { cause }); });
      source = { size: { width: picture.width, height: picture.height }, upright: scaling(1, 1) };
    }
    try {
      // What the canvas backend opens has it.
      return this.readThoroughly({ image: (picture as Picture & { source: CanvasImageSource }).source, ...source });
    } finally {
      picture.close();
    }
  }

  /** Until something was found, and then once more in the next size, where a smaller code next to it may show as well. */
  private readThoroughly(source: Source): DetectedCode[] {
    const found = new Map<string, DetectedCode>();
    for (const side of sizesToTry(longSideOf(source.size))) {
      const isLast = found.size > 0;
      for (const code of this.readAt(source, side)) if (!found.has(code.text)) found.set(code.text, code);
      if (isLast) break;
    }
    return [...found.values()];
  }

  private readAt(source: Source, longSide: number): DetectedCode[] {
    const scale = longSide / longSideOf(source.size);
    return this.reader.read(this.draw(source, scale)).map((code) => resized(code, 1 / scale));
  }

  private draw({ image, size, upright }: Source, scale: number): Pixels {
    const [width, height] = [Math.max(1, Math.round(size.width * scale)), Math.max(1, Math.round(size.height * scale))];
    const canvas = (this.canvas ??= this.createCanvas());
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
    const context = canvas.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D;
    context.setTransform(1, 0, 0, 1, 0, 0);
    // Transparent parts of a picture are most often meant to be on a white page.
    context.fillStyle = "#fff";
    context.fillRect(0, 0, width, height);
    context.imageSmoothingEnabled = scale < 1;
    context.imageSmoothingQuality = "medium";
    context.setTransform(...chain(scaling(scale, scale), upright));
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, width, height);
  }
}
