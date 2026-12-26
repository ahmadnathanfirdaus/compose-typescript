# compose-typescript/files

## Composables that return a value

```text
rememberFilePicker(options): FilePicker
rememberFilePicker options: onPick: (picked: PickedFiles) => void; multiple?: boolean; folder?: boolean; capture?: "user" | "environment"; maxFiles?: number; maxBytes?: number; accept?: string | readonly string[]
rememberObjectUrl(blob: Blob | null): string | null
rememberTransferRate(sentBytes: number, isMoving: boolean): number | null
```

## Functions, classes, and constants

```text
checkFile(file: { name: string; type: string; size: number }, options: { maxBytes?: number; accept?: string | readonly string[] }): FileProblem | null
checkFiles(files: Iterable<File>, limits?: { maxFiles?: number; maxBytes?: number; accept?: string | readonly string[] }): PickedFiles
createUploadManager(config): UploadManager<R>
createUploadManager config: resumableFromBytes?: number; maxConcurrent?: number; retries?: number; retryDelayMillis?: number; progressIntervalMillis?: number; records?: UploadRecordStore | null; scope?: string; upload?: PlainUpload<R>; transport?: ResumableTransport<R>
formatBytes(bytes: number, locale: string): string
hasFiles(data: DataTransfer | null): boolean
isSurelyRefused(data: DataTransfer, accept: PickLimits["accept"]): boolean
localUploadRecords(options?: { storageKey?: string; maxAgeMillis?: number; maxRecords?: number }): UploadRecordStore
matchesAccept(file: { name: string; type: string }, accept: string | readonly string[]): boolean
onPasteFiles(onPick: (picked: PickedFiles) => void, options?): ModifierChain
onPasteFiles options: wholePage?: boolean; maxFiles?: number; maxBytes?: number; accept?: string | readonly string[]
readDrop(data: DataTransfer, limits): Promise<PickedFiles>
readDrop limits: maxFiles?: number; maxBytes?: number; accept?: string | readonly string[]; folder?: boolean
secondsLeft(remainingBytes: number, bytesPerSecond: number | null): number | null
uploadRecordKey(file: File, scope?: string): string
```

## Types

```text
type FileLimits: maxBytes?: number; accept?: string | readonly string[]
type FilePicker: open: () => void
type FileProblem = "type" | "size"
type LocalUploadRecordsOptions: storageKey?: string; maxAgeMillis?: number; maxRecords?: number
type PickProblem = FileProblem | "count" | "folder"
type PickedFiles: files: File[]; rejected: RejectedFile[]
type PlainUpload = ( file: File, options: { signal: AbortSignal; onProgress: (sentBytes: number) => void }, ) => Promise<R>
type RejectedFile: file: File; reason: "count" | "folder" | "size" | "type"
type ResumableSession: id: string; chunkBytes: number; receivedBytes: number
type ResumableTransport: create(file: File, signal: AbortSignal): Promise<ResumableSession>; status(id: string, signal: AbortSignal): Promise<ResumableSession | null>
type ResumableTransport: send(id: string, offset: number, part: Blob, options: { signal: AbortSignal; onProgress: (sentBytes: number) => void }): Promise<ResumableSession>; complete(id: string, signal: AbortSignal): Promise<R>; cancel(id: string): Promise<void>
type UploadHandle: readonly id: string; readonly file: File; readonly status: UploadStatus; readonly progress: number; readonly sentBytes: number; readonly error: Error | null; readonly result: R | null; pause(): void; resume(): void; retry(): void; cancel(): void
type UploadManager: readonly uploads: readonly UploadHandle<R>[]; readonly progress: number; readonly isActive: boolean; readonly isOffline: boolean; add(file: File, options?: UploadOptions<R>): UploadHandle<R>; addAll(files: Iterable<File>, options?: UploadOptions<R>): UploadHandle<R>[]
type UploadManager: pauseAll(): void; resumeAll(): void; cancelAll(): void; remove(upload: UploadHandle<R>): void; removeFinished(): void; dispose(): void
type UploadMethod: upload?: PlainUpload<R>; transport?: ResumableTransport<R>
type UploadOptions: scope?: string; upload?: PlainUpload<R>; transport?: ResumableTransport<R>
type UploadRecordStore: find(key: string): string | null; save(key: string, sessionId: string): void; remove(key: string): void; clear(): void
type UploadStatus = "waiting" | "uploading" | "paused" | "done" | "failed" | "cancelled"
```

Types of options that are written out above: FilePickerOptions, PasteFilesOptions, PickLimits, UploadManagerConfig
