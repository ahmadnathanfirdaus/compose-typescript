import type { ImageBackend, Picture } from "../canvas/backend";
import { ImageError } from "../image-error";
import { mimeOf } from "../mime-types";
import { stripImage } from "../remove-metadata";
import type { ImageInfo, ImageSize, Orientation } from "../types";
import { reducedDecodeSize } from "./downscale-steps";
import { isSideways, swapped, type Matrix } from "./matrix";
import type { CanvasLimits } from "./plan";

/** Pictures above this many pixels are opened at a reduced size when the result is small anyway. */
const REDUCE_ABOVE_PIXELS = 24_000_000;

export interface OpenedPicture {
  picture: Picture;
  /** Size of the stored pixels, also when `picture` was opened at a reduced size. */
  stored: ImageSize;
  /** What still has to be applied to `picture`. */
  orientation: Orientation;
}

const isHeif = (type: ImageInfo["type"]) => type === "avif" || type === "heic";

/** `matrixFor` gives the planned matrix, to know how many pixels the result needs. */
export const openPicture = async (
  backend: ImageBackend, file: Blob, info: ImageInfo, limits: CanvasLimits, matrixFor: (stored: ImageSize, orientation: Orientation) => Matrix,
): Promise<OpenedPicture> => {
  if (info.width * info.height > limits.maxSourcePixels) throw new ImageError("too-large");
  const heif = isHeif(info.type);
  // Decoders always apply the rotation of AVIF and HEIC themselves. For the other types browsers disagree on whether
  // createImageBitmap applies EXIF, so the orientation is taken out of the file and applied here instead.
  const orientation = heif ? 1 : info.orientation;
  const stored = isSideways(orientation) ? swapped(info) : { width: info.width, height: info.height };
  const source = !heif && orientation > 1 ? await stripImage(file, false) : file.slice(0, file.size, mimeOf(info.type));
  const reduced = reducedDecodeSize(stored, matrixFor(stored, orientation), REDUCE_ABOVE_PIXELS);
  let picture: Picture;
  try {
    picture = await backend.decode(source, reduced);
  } catch (error) {
    throw new ImageError("decode", { cause: error });
  }
  if (reduced && picture.width === reduced.width && picture.height === reduced.height) return { picture, stored, orientation };
  // The decoder knows better than the header.
  return { picture, stored: { width: picture.width, height: picture.height }, orientation };
};
