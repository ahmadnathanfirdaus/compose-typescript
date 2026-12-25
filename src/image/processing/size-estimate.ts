import type { ImageInfo, ImageType } from "../types";

export interface SizeEstimate {
  bytes: number;
  width: number;
  height: number;
  type: ImageType;
}

/** The answer when the pixels stay as they are. Metadata is a small part of the file, so it is not subtracted. */
export const unchangedEstimate = (info: ImageInfo, bytes: number): SizeEstimate => ({ bytes, width: info.width, height: info.height, type: info.type });
