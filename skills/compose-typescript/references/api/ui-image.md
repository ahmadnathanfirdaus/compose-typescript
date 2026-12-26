# compose-typescript/ui/image

## Composables

```text
ImageCropper(props)
ImageCropper props: state: ImageCropperState; src: Blob | string; labels: ImageCropperLabels; shape?; grid?: boolean; height?: number | string; controls?: boolean; modifier?; colors?: { border?, container?, edge?, handle?, scrim? }; parts?: { area?, controls?, frame?, handle? }
ImageQualityPicker(p)
ImageQualityPicker p: files: readonly Blob[]; value: K; onValueChange: (value: K) => void; label: string; labels: Partial<Record<K, string>>; descriptions?: Partial<Record<K, string>>; choices?: Record<K, ProcessImageOptions>; sizeText?: (size: string) => string; storageKey?: string; modifier?
ImageQualityPicker p: shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, label?, selected? }; parts?: { heading?, option?, size?, text?, title? }
ImageViewer(props)
ImageViewer props: open: boolean; items: readonly T[]; index: number; onIndexChange: (index: number) => void; onDismissRequest: () => void; labels: ImageViewerLabels; thumbnails?: boolean; actions?: (item: T) => void; pictureModifier?: (item: T, isCurrent: boolean) => ModifierChain | undefined
ImageViewer props: customItem?: (item: T, isCurrent: boolean) => void; onDownload?: (item: T) => void; modifier?; colors?: { container?, content?, indicator? }; parts?: { bar?, button?, caption?, position?, thumbnail?, thumbnails? }
```

## Types

```text
type ImageCropperColors = "container" | "border" | "scrim" | "handle" | "edge"
type ImageCropperLabels: area: string; zoom: string; rotateLeft: string; rotateRight: string; reset: string; failed: string; hint?: string; corners?: Record<CornerName, string>
type ImageQualityPickerColors = "container" | "content" | "border" | "selected" | "label"
type ImageViewerColors = "container" | "content" | "indicator"
type ImageViewerLabels: viewer: string; close: string; previous: string; next: string; position: (index: number, count: number) => string; zoomIn: string; zoomOut: string; loading: string; failed: string; download?: string
type ImageViewerParts = "bar" | "button" | "position" | "caption" | "thumbnails" | "thumbnail"
type ViewerItem: id: string | number; src: string; contentDescription: string; caption?: string; width?: number; height?: number; thumbnailSrc?: string; fileName?: string; isCustom?: boolean
```

Types of options that are written out above: ImageCropperLook, ImageCropperProps, ImageQualityPickerLook, ImageQualityPickerProps, ImageViewerLook, ImageViewerProps
