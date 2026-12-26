# compose-typescript/image

## Composables that return a value

```text
rememberImageCropper(options?: { aspectRatio?: number; minSide?: number }): ImageCropperState
```

## Functions, classes, and constants

```text
IMAGE_PRESETS: original, high, medium, small
ImageCropperState = class (options?: { aspectRatio?: number; minSide?: number })
ImageCropperState: isReady, aspectRatio, pictureSize, crop, zoom, maxZoom
ImageCropperState.toOptions(): CropOptions | null
ImageCropperState.setAspectRatio(ratio: number | null)
ImageCropperState.moveBy(by: { x: number; y: number })
ImageCropperState.zoomBy(factor: number, at?: { x: number; y: number })
ImageCropperState.zoomTo(zoom: number)
ImageCropperState.resizeBy(handle: { x: -1 | 0 | 1; y: -1 | 0 | 1 }, by: { x: number; y: number })
ImageCropperState.rotateLeft()
ImageCropperState.rotateRight()
ImageCropperState.reset()
ImageCropperState.onPictureLoaded(source: unknown, size: { width: number; height: number })
ImageCropperState.onPictureChanged(source: unknown)
ImageError = class (kind: "blocked" | "decode" | "encode" | "too-large" | "unsupported" | "worker", options?: ErrorOptions & { message?: string })
ImageError: kind
canDecode(type: "avif" | "gif" | "heic" | "jpeg" | "png" | "webp"): Promise<boolean>
canEncode(type: "avif" | "jpeg" | "png" | "webp"): Promise<boolean>
estimateSize(file: Blob, options?: { choices?: Record<K, ProcessImageOptions>; signal?: AbortSignal }): Promise<Record<K, SizeEstimate>>
fitView(rect: { x: number; y: number; width: number; height: number }, area: { width: number; height: number }, padding: number): CropView
pictureTransform(options: { rotate: 0 | 90 | 180 | 270; rect: ImageRect }, options: { scale: number; left: number; top: number }, picture: { width: number; height: number }, base: { width: number; height: number }): string
processImage(file: Blob, options?): Promise<ProcessedImage>
processImage options: flip?: "horizontal" | "vertical" | "both"; rotate?: number; crop?: ImageRect; resize?: ResizeWithin | ResizeExact; format?: EncodableType | "keep" | "auto"; quality?: number; targetBytes?: number; minQuality?: number; background?: string; signal?: AbortSignal
processImage options: onProgress?: (fraction: number) => void
readImageInfo(file: Blob): Promise<ImageInfo | null>
readImageQuality(storageKey: string): string | null
removeMetadata(file: Blob): Promise<File>
turnedSize(options: { width: number; height: number }, degrees: number): ImageSize
writeImageQuality(storageKey: string, value: string)
```

## Types

```text
type CropHandle: x: -1 | 0 | 1; y: -1 | 0 | 1
type CropOptions: crop: ImageRect; rotate?: number
type CropPoint: x: number; y: number
type CropView: scale: number; left: number; top: number
type EncodableType = "jpeg" | "png" | "webp" | "avif"
type EstimateOptions: choices?: Record<K, ProcessImageOptions>; signal?: AbortSignal
type ImageChange = "flipped" | "rotated" | "cropped" | "resized" | "converted" | "compressed" | "metadata-removed"
type ImageCropperOptions: aspectRatio?: number; minSide?: number
type ImageErrorKind = "unsupported" | "decode" | "too-large" | "blocked" | "encode" | "worker"
type ImageInfo: type: "avif" | "gif" | "heic" | "jpeg" | "png" | "webp"; orientation: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8; animated: boolean; hasLocation: boolean; hasAlpha: boolean; width: number; height: number
type ImageNote = "animation-kept" | "format-fallback" | "original-kept" | "target-missed" | "size-limited"
type ImagePresetName = keyof typeof IMAGE_PRESETS
type ImageRect: x: number; y: number; width: number; height: number
type ImageSize: width: number; height: number
type ImageSummary: type: "avif" | "gif" | "heic" | "jpeg" | "png" | "webp"; bytes: number; width: number; height: number
type ImageType = "jpeg" | "png" | "webp" | "gif" | "avif" | "heic"
type Orientation = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8
type ProcessImageHooks: signal?: AbortSignal; onProgress?: (fraction: number) => void
type ProcessedImage: file: File; before: ImageSummary; after: ImageSummary; applied: ImageChange[]; notes: ImageNote[]; quality: number | null
type ResizeExact: fit: "cover" | "contain"; width: number; height: number; enlarge?: boolean
type ResizeWithin: maxWidth?: number; maxHeight?: number; enlarge?: boolean
type SizeEstimate: bytes: number; width: number; height: number; type: "avif" | "gif" | "heic" | "jpeg" | "png" | "webp"
```

Types of options that are written out above: ProcessImageOptions
