# compose-typescript/ui/files

## Composables

```text
FileDropZone(props, content?: (zone: FileDropZoneScope) => void)
FileDropZone props: label: string; onPick: (picked: PickedFiles) => void; hint?: string; dropLabel?: string; refusedLabel?: string; wholePage?: boolean; enabled?: boolean; modifier?; shape?; textStyle?; contentPadding?; colors?: { border?, container?, content?, error?, icon?, label?, selected? }
FileDropZone props: parts?: { button?, icon?, text?, title? }; maxBytes?: number; accept?: string | readonly string[]; maxFiles?: number; multiple?: boolean; folder?: boolean
FileThumbnail(p: { file: File; size?: number; modifier?; shape?; colors?: { container?, icon? } })
UploadItem(props)
UploadItem props: upload: UploadHandle<R>; labels: UploadLabels; onRemove?: (upload: UploadHandle<R>) => void; thumbnail?: (upload: UploadHandle<R>) => void; canPause?: boolean; isOffline?: boolean; modifier?; shape?; textStyle?; contentPadding?
UploadItem props: colors?: { container?, content?, error?, indicator?, label?, track? }; parts?: { button?, progress?, text?, title? }; animationSpec?
UploadList(p)
UploadList p: uploads: readonly UploadHandle<R>[]; label: string; labels: UploadLabels; modifier?; shape?; textStyle?; contentPadding?; colors?: { container?, content?, error?, indicator?, label?, track? }; parts?: { button?, progress?, text?, title? }; animationSpec?
UploadList p: onRemove?: (upload: UploadHandle<R>) => void; thumbnail?: (upload: UploadHandle<R>) => void; canPause?: boolean; isOffline?: boolean
UploadSummary(p)
UploadSummary p: manager: UploadManager<R>; label: string; text: (totals: UploadTotals) => string; modifier?; textStyle?; colors?: { indicator?, label?, track? }; parts?: { label?, progress? }; animationSpec?
```

## Types

```text
type DropState = "idle" | "over" | "refused"
type FileDropZoneColors = "container" | "content" | "border" | "label" | "icon" | "selected" | "error"
type FileDropZoneScope: dropState: "idle" | "over" | "refused"; open: () => void
type FileThumbnailProps: file: File; size?: number; modifier?; shape?; colors?: { container?, icon? }
type UploadItemColors = "container" | "content" | "label" | "error" | "track" | "indicator"
type UploadLabels: waiting: string; paused: string; done: string; cancelled: string; failed: (error: Error | null, file: File) => string; pause: (fileName: string) => string; resume: (fileName: string) => string; retry: (fileName: string) => string; cancel: (fileName: string) => string
type UploadLabels: remove: (fileName: string) => string; offline?: string; remaining?: (seconds: number) => string
type UploadTotals: files: number; done: number; failed: number; progress: number; sentBytes: number; totalBytes: number; bytesPerSecond: number | null; secondsLeft: number | null; isOffline: boolean
```

Types of options that are written out above: FileDropZoneLook, FileDropZoneProps, FileThumbnailLook, UploadItemLook, UploadItemProps, UploadListProps, UploadSummaryLook, UploadSummaryProps
