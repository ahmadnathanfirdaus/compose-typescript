# compose-typescript/network

## Functions, classes, and constants

```text
HttpError = class (kind: "network" | "parse" | "status" | "timeout", message: string, detail?: { status?: number; body?: unknown; cause?: unknown })
HttpError: kind, status, body, isRetryable
bearerToken(options: { token: () => string | null | undefined; refresh?: () => Promise<string | null> }): Interceptor
createEventStream(config): EventStream<E>
createEventStream config: url: string | ((lastEventId: string) => string); withCredentials?: boolean; retryDelayMillis?: number; createSource?: (url: string, init: EventSourceInit) => EventSource
createHttpClient(config): HttpClient
createHttpClient config: baseUrl: string; timeoutMillis?: number; retries?: number; retryDelayMillis?: number; headers?: () => Record<string, string>; interceptors?: readonly Interceptor[]; cache?: CacheLimits; fetch?: (url: string, init: RequestInit) => Promise<Response>
createHttpClient config: createXhr?: () => XMLHttpRequest
createRealtimeClient(config: { url: string; retryDelayMillis?: number; createSocket?: (url: string) => WebSocket }): RealtimeClient<E, Sent>
fileNameOf(response: Response, url: string): string
saveBlob(blob: Blob, fileName: string)
```

## Types

```text
type BearerTokenConfig: token: () => string | null | undefined; refresh?: () => Promise<string | null>
type CacheLimits: maxEntries?: number; maxChars?: number
type CachePolicy: ttlMillis: number; staleMillis?: number; tags?: readonly string[]
type CacheTarget: prefix?: string; tag?: string
type DownloadedFile: blob: Blob; fileName: string
type EventStream: readonly isConnected: State<boolean>; connect(): void; disconnect(): void; on<T extends E["type"]>(type: T, listener: (event: Extract<E, { type: T }>) => void): () => void
type GetOptions: cache?: CachePolicy; onRevalidated?: (value: T) => void; merge?: boolean; query?: Query; headers?: Record<string, string>; signal?: AbortSignal; timeoutMillis?: number; skipInterceptors?: boolean; onUploadProgress?: ProgressListener; onDownloadProgress?: ProgressListener
type HttpCache: invalidate(target: CacheTarget): void; clear(): void
type HttpClient: readonly cache: HttpCache; get<T>(path: string, options?: GetOptions<T>): Promise<T>; post<T>(path: string, body: unknown, options?: RequestOptions): Promise<T>; put<T>(path: string, body: unknown, options?: RequestOptions): Promise<T>
type HttpClient: patch<T>(path: string, body: unknown, options?: RequestOptions): Promise<T>; delete<T>(path: string, options?: RequestOptions & { body?: unknown }): Promise<T>; download(path: string, options?: RequestOptions): Promise<DownloadedFile>
type HttpErrorKind = "network" | "timeout" | "status" | "parse"
type HttpRequest: method: string; url: string; headers: Readonly<Record<string, string>>; signal: AbortSignal; body?: BodyInit
type Interceptor = (request: HttpRequest, next: SendRequest) => Promise<Response>
type ProgressListener = (transferredBytes: number, totalBytes: number | null) => void
type RealtimeClient: readonly isConnected: State<boolean>; connect(): void; disconnect(): void; on<T extends E["type"]>(type: T, listener: (event: Extract<E, { type: T }>) => void): () => void; send(event: Sent): void
type RealtimeClientConfig: url: string; retryDelayMillis?: number; createSocket?: (url: string) => WebSocket
type RealtimeEvent: type: string
type RequestOptions: query?: Query; headers?: Record<string, string>; signal?: AbortSignal; timeoutMillis?: number; skipInterceptors?: boolean; onUploadProgress?: ProgressListener; onDownloadProgress?: ProgressListener
type SendRequest = (request: HttpRequest) => Promise<Response>
```

Types of options that are written out above: EventStreamConfig, HttpClientConfig
