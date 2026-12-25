import { mutableStateOf } from "../runtime/state.ts";
import { ResumableUpload } from "./resumable-upload.ts";
import type { PlainUpload, ResumableTransport, UploadHandle } from "./types.ts";
import { localUploadRecords, uploadRecordKey, type UploadRecordStore } from "./upload-records.ts";
import { UploadTask } from "./upload-task.ts";

/** How files are sent. With both, large files go in parts and small ones in one request. */
export interface UploadMethod<R> {
  /** May run again after a lost connection, also when the server did receive the file but its answer got lost. */
  upload?: PlainUpload<R>;
  transport?: ResumableTransport<R>;
}
export interface UploadOptions<R> extends UploadMethod<R> {
  /**
   * Keeps apart sessions that may not continue each other, e.g. one per account and purpose. The same file
   * picked again only continues an unfinished upload with the same scope.
   */
  scope?: string;
}
export interface UploadManagerConfig<R> extends UploadOptions<R> {
  /** With both ways to send: from this size on, use the transport. Defaults to 8 MB. */
  resumableFromBytes?: number;
  /** Files sent at the same time. Defaults to 3. */
  maxConcurrent?: number;
  /** Attempts after a temporary failure without any progress in between. Defaults to 5. */
  retries?: number;
  /** Delay before the first retry; doubles up to 30 seconds. Defaults to 1 second. */
  retryDelayMillis?: number;
  /** Shortest time between two progress updates of a file. Defaults to 100 ms. */
  progressIntervalMillis?: number;
  /** Where unfinished sessions are remembered. Defaults to localStorage; null for nowhere. */
  records?: UploadRecordStore | null;
}

/** All properties are state. */
export interface UploadManager<R = unknown> {
  readonly uploads: readonly UploadHandle<R>[];
  /** 0..1 over everything in the list by size, leaving out what was cancelled. */
  readonly progress: number;
  /** true while something is being sent or waits for its turn, a retry, or the connection. */
  readonly isActive: boolean;
  readonly isOffline: boolean;
  /** Options replace those of the manager for this file, e.g. a transport that knows its description. */
  add(file: File, options?: UploadOptions<R>): UploadHandle<R>;
  addAll(files: Iterable<File>, options?: UploadOptions<R>): UploadHandle<R>[];
  pauseAll(): void;
  resumeAll(): void;
  cancelAll(): void;
  /** Takes one upload out of the list, and cancels it when it is not finished. */
  remove(upload: UploadHandle<R>): void;
  /** Takes out what is done or cancelled. Failed uploads stay, so they can be retried. */
  removeFinished(): void;
  /** For onCleared() of a ViewModel: stops everything and empties the list. Sessions can still be continued later. */
  dispose(): void;
}

const NO_RECORDS: UploadRecordStore = { find: () => null, save: () => {}, remove: () => {}, clear: () => {} };

let lastId = 0;

/**
 * A queue of uploads that survives a lost connection.
 *
 *   private readonly manager = createUploadManager<MediaItem>({
 *     upload: (file, { signal, onProgress }) => http.post("/media", toForm(file), { signal, onUploadProgress: onProgress }),
 *   });
 */
export const createUploadManager = <R = unknown>(config: UploadManagerConfig<R>): UploadManager<R> => {
  const {
    resumableFromBytes = 8 * 1024 * 1024, maxConcurrent = 3, retries = 5, retryDelayMillis = 1000, progressIntervalMillis = 100,
  } = config;
  const records = config.records === null ? NO_RECORDS : config.records ?? localUploadRecords();
  const uploads = mutableStateOf<readonly UploadTask<R>[]>([]);
  const offline = mutableStateOf(false);
  /** Files with a record in use, so the same file added twice does not write into one session. */
  const claims = new Map<string, string>();
  let isListening = false;

  const isUnfinished = (task: UploadTask<R>): boolean => task.status === "waiting" || task.status === "uploading";

  const followConnection = (): void => {
    offline.value = typeof navigator !== "undefined" && navigator.onLine === false;
    if (offline.value) for (const task of uploads.value) task.interrupt();
    else for (const task of uploads.value) task.wake();
    schedule();
  };
  /** Only listens while there is something to do, so a forgotten manager does not stay in memory. */
  const listen = (wanted: boolean): void => {
    if (wanted === isListening || typeof window === "undefined") return;
    isListening = wanted;
    for (const event of ["online", "offline"]) {
      if (wanted) window.addEventListener(event, followConnection);
      else window.removeEventListener(event, followConnection);
    }
    offline.value = wanted && navigator.onLine === false;
  };

  const schedule = (): void => {
    listen(uploads.value.some(isUnfinished));
    if (offline.value) return;
    let room = maxConcurrent - uploads.value.filter((task) => task.status === "uploading").length;
    for (const task of uploads.value) {
      if (room <= 0) return;
      if (task.status !== "waiting" || !task.isReady) continue;
      room--;
      task.start();
    }
  };

  const onChange = (task: UploadTask<R>): void => {
    if (task.status === "done" || task.status === "cancelled") {
      for (const [key, owner] of claims) if (owner === task.id) claims.delete(key);
    }
    schedule();
  };
  const onQueued = (task: UploadTask<R>): void => {
    // Retrying or resuming something that was taken out of the list puts it back.
    if (!uploads.value.includes(task)) uploads.value = [...uploads.value, task];
    schedule();
  };

  const createTask = (file: File, options: UploadOptions<R>): UploadTask<R> => {
    const { upload, transport } = options.upload || options.transport ? options : config;
    const isResumable = transport !== undefined && (!upload || file.size >= resumableFromBytes);
    if (!isResumable && !upload) throw new Error("Pass upload or transport, so files can be sent.");
    const recordKey = uploadRecordKey(file, options.scope ?? config.scope);
    const id = `upload-${++lastId}`;
    const createResumable = () => {
      const owner = claims.get(recordKey) ?? id;
      claims.set(recordKey, owner);
      return new ResumableUpload(file, transport!, records, owner === id ? recordKey : null);
    };
    return new UploadTask<R>({
      id,
      file,
      ...(isResumable ? { createResumable } : { plain: upload }),
      retries, retryDelayMillis, progressIntervalMillis,
      isOffline: () => offline.value,
      onQueued,
      onChange,
    });
  };

  const addAll = (files: Iterable<File>, options: UploadOptions<R> = {}): UploadHandle<R>[] => {
    const added = [...files].map((file) => createTask(file, options));
    uploads.value = [...uploads.value, ...added];
    schedule();
    return added;
  };
  /** From the back, so that stopping one does not start the next one first. */
  const stopEach = (stop: (task: UploadTask<R>) => void): void => {
    for (const task of [...uploads.value].reverse()) stop(task);
  };

  return {
    get uploads() {
      return uploads.value;
    },
    get progress() {
      const counted = uploads.value.filter((task) => task.status !== "cancelled");
      const total = counted.reduce((sum, task) => sum + task.file.size, 0);
      if (!total) return counted.length && counted.every((task) => task.status === "done") ? 1 : 0;
      return counted.reduce((sum, task) => sum + task.progress * task.file.size, 0) / total;
    },
    get isActive() {
      return uploads.value.some(isUnfinished);
    },
    get isOffline() {
      return offline.value;
    },
    add: (file, options) => addAll([file], options)[0],
    addAll,
    pauseAll: () => stopEach((task) => task.pause()),
    resumeAll() {
      for (const task of uploads.value) task.resume();
    },
    cancelAll: () => stopEach((task) => task.cancel()),
    remove(upload) {
      upload.cancel();
      uploads.value = uploads.value.filter((task) => task !== upload);
      schedule();
    },
    removeFinished() {
      uploads.value = uploads.value.filter((task) => task.status !== "done" && task.status !== "cancelled");
    },
    dispose() {
      stopEach((task) => task.pause());
      uploads.value = [];
      claims.clear();
      schedule();
    },
  };
};
