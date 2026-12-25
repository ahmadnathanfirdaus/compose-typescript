import type { Bytes } from "./formats/bytes";
import { stripGif } from "./formats/gif";
import { blankHeif } from "./formats/heif";
import { stripJpeg } from "./formats/jpeg";
import { stripPng } from "./formats/png";
import { stripWebp } from "./formats/webp";
import { ImageError } from "./image-error";
import { fileNameFor, mimeOf } from "./mime-types";
import { detectImageType } from "./read-image-info";
import type { ImageType } from "./types";

const STRIP: Record<ImageType, (bytes: Uint8Array, keepOrientation: boolean) => Uint8Array[]> = {
  jpeg: stripJpeg, png: stripPng, webp: stripWebp, gif: stripGif, avif: blankHeif, heic: blankHeif,
};

/** The picture without private metadata. The orientation can go too, for code that applies it to the pixels. */
export const stripImage = async (file: Blob, keepOrientation: boolean): Promise<Blob> => {
  const bytes: Bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectImageType(bytes.subarray(0, 256));
  if (!type) throw new ImageError("unsupported");
  try {
    return new Blob(STRIP[type](bytes, keepOrientation) as Bytes[], { type: mimeOf(type) });
  } catch (error) {
    if (error instanceof RangeError) throw new ImageError("decode", { cause: error });
    throw error;
  }
};

/**
 * Removes what a picture says about its maker: location, camera, time, comments, and embedded thumbnails.
 * The pixels are copied untouched. The orientation and the color profile stay, because they change how it looks.
 */
export const removeMetadata = async (file: Blob): Promise<File> => {
  const stripped = await stripImage(file, true);
  const type = stripped.type.slice("image/".length) as ImageType;
  const original = file instanceof File ? file : null;
  return new File([stripped], fileNameFor(original?.name, type), { type: stripped.type, lastModified: original?.lastModified });
};
