export type ImageType = "jpeg" | "png" | "webp" | "gif" | "avif" | "heic";
/** Types a browser may be able to write. */
export type EncodableType = "jpeg" | "png" | "webp" | "avif";

export interface ImageSize {
  width: number;
  height: number;
}

export interface ImageRect extends ImageSize {
  x: number;
  y: number;
}

/** 1 to 8, as in EXIF. 1 means the pixels are stored the way they are shown. */
export type Orientation = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface ImageInfo extends ImageSize {
  /** From the bytes, never from the file name or declared type. */
  type: ImageType;
  /** Width and height already take this into account. */
  orientation: Orientation;
  animated: boolean;
  /** GPS coordinates in EXIF or XMP. */
  hasLocation: boolean;
  /** The file has an alpha channel. The pixels themselves may still all be opaque. */
  hasAlpha: boolean;
}

/** Shrinks to fit within these limits and keeps the proportions. */
export interface ResizeWithin {
  maxWidth?: number;
  maxHeight?: number;
  /** Allow small pictures to grow up to the limits. Default false. */
  enlarge?: boolean;
}

/** Gives exactly this size, unless `cover` would have to enlarge the picture: then the size shrinks in proportion. */
export interface ResizeExact extends ImageSize {
  /** `cover` cuts off what sticks out, `contain` leaves empty space around the picture. */
  fit: "cover" | "contain";
  enlarge?: boolean;
}

export interface ProcessImageOptions {
  /** Mirrors the upright picture, before `rotate`. */
  flip?: "horizontal" | "vertical" | "both";
  /** Degrees clockwise, any angle. The picture grows to hold the turned corners; see `turnedSize`. */
  rotate?: number;
  /** In pixels of the picture after flip and rotate, before resize. */
  crop?: ImageRect;
  resize?: ResizeWithin | ResizeExact;
  /**
   * `keep` (default) stays with the type of the original when the browser can write it.
   * `auto` picks WebP, else JPEG or PNG, and keeps the original when that is smaller.
   */
  format?: EncodableType | "keep" | "auto";
  /** 0 to 1. Default 0.82, or 0.9 together with `targetBytes`. PNG ignores it. */
  quality?: number;
  /** Largest size of the result. Lowers the quality first, then the dimensions. */
  targetBytes?: number;
  /** Lowest quality `targetBytes` may use before it reduces the dimensions. Default 0.5. */
  minQuality?: number;
  /** CSS color behind transparent parts and empty corners. JPEG uses white by default. */
  background?: string;
}

export interface ProcessImageHooks {
  signal?: AbortSignal;
  /** 0 to 1, never goes back. */
  onProgress?: (fraction: number) => void;
}

export type ImageChange = "flipped" | "rotated" | "cropped" | "resized" | "converted" | "compressed" | "metadata-removed";

/**
 * Things a person may want to know about the result:
 * - animation-kept: animated pictures pass through, only without their metadata
 * - format-fallback: the browser cannot write the requested type
 * - original-kept: the original was already smaller
 * - target-missed: `targetBytes` could not be reached; this is the smallest attempt
 * - size-limited: the browser cannot hold a canvas this large, so the picture was reduced further
 */
export type ImageNote = "animation-kept" | "format-fallback" | "original-kept" | "target-missed" | "size-limited";

export interface ImageSummary extends ImageSize {
  type: ImageType;
  bytes: number;
}

export interface ProcessedImage {
  file: File;
  before: ImageSummary;
  after: ImageSummary;
  applied: ImageChange[];
  notes: ImageNote[];
  /** Quality that was used, null when the pixels were not encoded again or the type is lossless. */
  quality: number | null;
}
