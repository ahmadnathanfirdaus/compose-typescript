import type { EncodableType, ImageRect, ImageSize } from "../types";
import type { Matrix } from "../processing/matrix";

/** A decoded picture. Holds a lot of memory until it is closed. */
export interface Picture extends ImageSize {
  close(): void;
}

export interface DrawOptions {
  /** Part of the source to draw. */
  region: ImageRect;
  /** From source pixels to pixels of this surface. */
  matrix: Matrix;
  /** Nothing is drawn outside this part of the surface. */
  clip?: ImageRect;
}

export interface Surface extends ImageSize {
  fill(color: string): void;
  draw(source: Picture | Surface, options: DrawOptions): void;
  /** null when the browser refuses. The type of the blob can differ from what was asked. */
  encode(type: EncodableType, quality: number): Promise<Blob | null>;
  hasTransparentPixels(): boolean;
  /** Gives the memory back. */
  release(): void;
}

/** Everything the image code needs from a browser. Tests replace it with plain arrays of pixels. */
export interface ImageBackend {
  /** Stored pixels, without applying an EXIF orientation: callers remove that first. */
  decode(file: Blob, size: ImageSize | null): Promise<Picture>;
  /** null when a canvas of this size does not work here. */
  createSurface(size: ImageSize): Surface | null;
  /** False when a privacy setting makes canvas return false pixels. */
  returnsRealPixels(): boolean;
  /** Lets other work run: painting on the main thread, a cancel message in the worker. */
  pause(): Promise<void>;
}
