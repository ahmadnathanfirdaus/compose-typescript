/**
 * - unsupported: not a picture, or a type this function cannot handle
 * - decode:      damaged, or the browser cannot open this type
 * - too-large:   more pixels than the device can handle
 * - blocked:     a privacy setting makes canvas return false pixels
 * - encode:      the browser could not write any suitable type
 * - worker:      the background worker stopped
 */
export type ImageErrorKind = "unsupported" | "decode" | "too-large" | "blocked" | "encode" | "worker";

const MESSAGES: Record<ImageErrorKind, string> = {
  unsupported: "This type of picture is not supported.",
  decode: "The picture could not be opened. The file is broken, or this browser does not support its type.",
  "too-large": "The picture is too large to process on this device.",
  blocked: "The browser's privacy settings prevent processing pictures.",
  encode: "The browser could not save the resulting picture.",
  worker: "Processing the picture stopped halfway.",
};

export class ImageError extends Error {
  readonly kind: ImageErrorKind;

  constructor(kind: ImageErrorKind, options?: ErrorOptions & { message?: string }) {
    super(options?.message ?? MESSAGES[kind], options);
    this.name = "ImageError";
    this.kind = kind;
  }
}
