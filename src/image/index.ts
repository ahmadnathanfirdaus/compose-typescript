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
export { readImageQuality, writeImageQuality } from "./stored-quality.ts";
export { ImageCropperState, rememberImageCropper, type CropOptions, type ImageCropperOptions } from "./image-cropper-state.ts";
/** For a cropper of your own: where the picture is on the screen, and what is moved by dragging. */
export { fitView, pictureTransform, type CropView, type Handle as CropHandle, type Point as CropPoint } from "./crop-geometry.ts";
