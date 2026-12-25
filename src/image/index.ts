export { readImageInfo } from "./read-image-info";
export { removeMetadata } from "./remove-metadata";
export { processImage } from "./process-image";
export { estimateSize, type EstimateOptions } from "./estimate-size";
export type { SizeEstimate } from "./processing/size-estimate";
export { IMAGE_PRESETS, type ImagePresetName } from "./presets";
export { canDecode, canEncode } from "./format-support";
export { turnedSize } from "./processing/matrix";
export { ImageError, type ImageErrorKind } from "./image-error";
export type {
  EncodableType, ImageChange, ImageInfo, ImageNote, ImageRect, ImageSize, ImageSummary, ImageType, Orientation,
  ProcessedImage, ProcessImageHooks, ProcessImageOptions, ResizeExact, ResizeWithin,
} from "./types";
export * from "./ui/index.ts";
