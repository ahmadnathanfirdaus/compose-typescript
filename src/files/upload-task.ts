import { mutableStateOf } from "../runtime/state.ts";
import { ProgressThrottle } from "./progress-throttle.ts";
import type { ResumableUpload } from "./resumable-upload.ts";
import type { PlainUpload, UploadHandle, UploadStatus } from "./types.ts";
import { isTemporary, toError } from "./upload-errors.ts";

export interface UploadTaskConfig<R> {
  id: string;
  file: File;
  /** Exactly one of the two ways to send. */
  plain?: PlainUpload<R>;
  /** Called again after a cancelled upload is retried, because that one starts from nothing. */
  createResumable?: () => ResumableUpload<R>;
  retries: number;
  retryDelayMillis: number;
  progressIntervalMillis: number;
  isOffline: () => boolean;
  /** The person wants this upload to run (again). */
  onQueued: (task: UploadTask<R>) => void;
  /** The upload may start now, or made room for another. */
  onChange: (task: UploadTask<R>) => void;
}

const MAX_DELAY_MS = 30_000;

/** One file in the queue. The manager decides when start() is called; everything else happens here. */
export class UploadTask<R> implements UploadHandle<R> {
  readonly id: string;
  readonly file: File;
  /** false during the pause before a retry. */
  isReady = true;

  private readonly statusState = mutableStateOf<UploadStatus>("waiting");
  private readonly sentState = mutableStateOf(0);
  private readonly errorState = mutableStateOf<Error | null>(null);
  private readonly resultState = mutableStateOf<R | null>(null);
  private readonly throttle: ProgressThrottle;
  private resumable: ResumableUpload<R> | undefined;
  private controller = new AbortController();
  /** Settles when the last run really ended, which can be later than its cancellation. */
  private lastRun: Promise<void> = Promise.resolve();
  private failures = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly config: UploadTaskConfig<R>) {
    this.id = config.id;
    this.file = config.file;
    this.resumable = config.createResumable?.();
    this.throttle = new ProgressThrottle(config.progressIntervalMillis, (bytes) => (this.sentState.value = bytes));
  }

  get status(): UploadStatus {
    return this.statusState.value;
  }
  get sentBytes(): number {
    return this.sentState.value;
  }
  get progress(): number {
    if (this.status === "done") return 1;
    return this.file.size ? this.sentBytes / this.file.size : 0;
  }
  get error(): Error | null {
    return this.errorState.value;
  }
  get result(): R | null {
    return this.resultState.value;
  }

  // Arrow functions, so a handler can be passed as `onClick: upload.pause`.
  pause = (): void => {
    if (this.status === "waiting" || (this.status === "uploading" && !this.isFinishing)) {
      this.stop("paused");
      this.config.onChange(this);
    }
  };
  resume = (): void => {
    if (this.status === "paused") this.enqueue();
  };
  retry = (): void => {
    if (this.status !== "failed" && this.status !== "cancelled") return;
    if (this.status === "cancelled") this.resumable = this.config.createResumable?.();
    this.resumable?.allowStartingOver();
    this.enqueue();
  };
  cancel = (): void => {
    if (this.status === "done" || this.status === "cancelled") return;
    this.stop("cancelled");
    this.report(0);
    this.throttle.flush();
    this.resumable?.discard();
    this.config.onChange(this);
  };

  start(): void {
    this.statusState.value = "uploading";
    this.controller = new AbortController();
    this.lastRun = this.run(this.controller.signal, this.lastRun, this.resumable);
  }

  /** The connection is gone: wait, without counting it as a failure. */
  interrupt(): void {
    if (this.status !== "uploading") return;
    this.stop("waiting");
    this.isReady = true;
  }
  /** The connection is back, so there is no reason to sit out the pause. */
  wake(): void {
    if (this.status !== "waiting") return;
    clearTimeout(this.timer);
    this.failures = 0;
    this.isReady = true;
  }

  private get isFinishing(): boolean {
    return this.resumable ? this.resumable.isCompleting : this.throttle.latest >= this.file.size;
  }

  private async run(signal: AbortSignal, previous: Promise<void>, resumable: ResumableUpload<R> | undefined): Promise<void> {
    await previous;
    if (signal.aborted) return;
    const onProgress = (bytes: number) => {
      if (!signal.aborted) this.report(bytes);
    };
    try {
      // Whatever an earlier attempt in one request sent is gone.
      if (!resumable) this.report(0);
      const result = await (resumable
        ? resumable.run({ signal, onProgress, onAdvance: () => (this.failures = 0) })
        : this.config.plain!(this.file, { signal, onProgress }));
      // An answer that arrives just after a pause still counts.
      if (this.statusState.value !== "cancelled") this.finish(result);
    } catch (e) {
      if (!signal.aborted) this.fail(e);
    } finally {
      // The session may have been created while the upload was being cancelled.
      if (this.statusState.value === "cancelled" || resumable !== this.resumable) resumable?.discard();
      this.config.onChange(this);
    }
  }

  private finish(result: R): void {
    this.stop("done");
    this.report(this.file.size);
    this.throttle.flush();
    this.errorState.value = null;
    this.resultState.value = result;
  }

  private fail(cause: unknown): void {
    this.throttle.flush();
    this.errorState.value = toError(cause);
    if (!isTemporary(cause)) this.statusState.value = "failed";
    else if (this.config.isOffline()) this.statusState.value = "waiting";
    else if (this.failures >= this.config.retries) this.statusState.value = "failed";
    else {
      this.statusState.value = "waiting";
      this.isReady = false;
      this.timer = setTimeout(() => {
        this.isReady = true;
        this.config.onChange(this);
      }, Math.min(this.config.retryDelayMillis * 2 ** this.failures++, MAX_DELAY_MS));
    }
  }

  private stop(status: UploadStatus): void {
    clearTimeout(this.timer);
    this.statusState.value = status;
    this.controller.abort(new DOMException("The upload was stopped.", "AbortError"));
    this.throttle.flush();
  }
  private enqueue(): void {
    this.failures = 0;
    this.isReady = true;
    this.errorState.value = null;
    this.statusState.value = "waiting";
    this.config.onQueued(this);
  }
  /** A form is a little larger than its file, so what was sent is cut off at the size of the file. */
  private report(bytes: number): void {
    this.throttle.report(Math.min(bytes, this.file.size));
  }
}
