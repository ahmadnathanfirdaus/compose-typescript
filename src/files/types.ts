/** "waiting" covers the queue, the pause before a retry, and being offline. */
export type UploadStatus = "waiting" | "uploading" | "paused" | "done" | "failed" | "cancelled";

/** One upload in progress. The properties are state, so a progress bar recomposes by itself. */
export interface UploadHandle<R = unknown> {
  readonly id: string;
  readonly file: File;
  readonly status: UploadStatus;
  /** 0..1. Can go back when the server lost something or the upload had to start over. */
  readonly progress: number;
  readonly sentBytes: number;
  /** Why the last attempt failed. Also set while waiting for a retry. */
  readonly error: Error | null;
  /** What the server answered, once done. */
  readonly result: R | null;
  /** Stops sending. Has no effect while the server is finishing a file it already has completely. */
  pause(): void;
  /** Continues where the server is, or from the start for uploads in one request. */
  resume(): void;
  /** Tries again after "failed" or "cancelled". */
  retry(): void;
  cancel(): void;
}

export interface ResumableSession {
  id: string;
  /** Size of one part, chosen by the server. */
  chunkBytes: number;
  /** How much the server already has. */
  receivedBytes: number;
}
/**
 * How a backend accepts large files in parts. Apps implement this once for their API.
 *
 * Errors decide what happens next, and those of HttpClient already fit:
 * - `isRetryable: true` tries again after a while
 * - `status` 409 asks the server where to continue
 * - `status` 404 or 410 means the session is gone, so the upload starts over, once
 * - anything else makes the upload fail
 *
 * Set a time limit per part, so a dead connection is noticed.
 */
export interface ResumableTransport<R = unknown> {
  create(file: File, signal: AbortSignal): Promise<ResumableSession>;
  /** null when the session is gone and the upload has to start over. */
  status(id: string, signal: AbortSignal): Promise<ResumableSession | null>;
  /** `sentBytes` counts within this part. */
  send(id: string, offset: number, part: Blob, options: { signal: AbortSignal; onProgress: (sentBytes: number) => void }): Promise<ResumableSession>;
  /** May be called again when its answer got lost, so answering twice with the same result avoids sending a file twice. */
  complete(id: string, signal: AbortSignal): Promise<R>;
  cancel(id: string): Promise<void>;
}

/** Sends a file in one request. `onProgress` fits `onUploadProgress` of HttpClient. */
export type PlainUpload<R = unknown> = (
  file: File,
  options: { signal: AbortSignal; onProgress: (sentBytes: number) => void },
) => Promise<R>;
