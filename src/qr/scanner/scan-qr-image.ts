import { ImageError } from "../../image/image-error.ts";
import { codeReaders, type PictureSource } from "../reader/code-reader.ts";
import type { CodeFormat, DetectedCode } from "../types.ts";

export interface ScanQrImageOptions {
  /** Default: ["qr_code"], which works in every browser. */
  formats?: readonly CodeFormat[];
}
/**
 * Reads the codes in a photo, a screenshot, or an element with a picture. Empty when there is none. Throws an ImageError when the
 * picture cannot be opened, or when none of the formats can be read here.
 */
export const scanQrImage = async (image: Blob | PictureSource, { formats = ["qr_code"] }: ScanQrImageOptions = {}): Promise<DetectedCode[]> => {
  const reader = await codeReaders.open(formats);
  if (!reader) throw new ImageError("unsupported", { message: `This browser cannot read ${formats.join(", ")}.` });
  return reader.readPicture(image);
};
