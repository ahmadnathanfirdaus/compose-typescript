import { ImageError } from "../../image/image-error.ts";
import type { DetectedCode } from "../types.ts";
import type { FromWorker, ReadJob, ToWorker } from "./messages.ts";
import type { JobRunner } from "./run-job.ts";

/** The part of Worker that is used, so tests can bring their own. */
export interface WorkerLike {
  postMessage(message: ToWorker, transfer: Transferable[]): void;
  terminate(): void;
  onmessage: ((event: MessageEvent<FromWorker>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
}
interface Waiting {
  resolve: (codes: DetectedCode[]) => void;
  reject: (error: Error) => void;
}
interface Session {
  worker: WorkerLike;
  waiting: Map<number, Waiting>;
  /** null when the worker did not start, for example because of a content security policy. */
  ready: Promise<{ hasCanvas: boolean } | null>;
  idle?: ReturnType<typeof setTimeout>;
}
const transfersOf = (job: ReadJob): Transferable[] =>
  job.kind === "pixels" ? [job.pixels.data.buffer as ArrayBuffer] : job.kind === "file" ? [] : [job.bitmap];

/**
 * The decoder of the library, in a worker that starts when somebody scans and stops when it had nothing to do for a while.
 * `loadPage`: does the work on the page instead, where workers do not start.
 */
export class LibraryClient {
  private session: Session | null = null;
  private page: Promise<JobRunner> | null = null;
  private isBlocked = false;
  private nextId = 0;

  constructor(private readonly create: () => WorkerLike, private readonly loadPage: () => Promise<JobRunner>, private readonly idleMillis = 20_000) {}

  /** Downloads and starts it, so the first picture does not wait. */
  async prepare(): Promise<{ hasCanvas: boolean }> {
    if (!this.isBlocked) {
      this.session ??= this.start();
      const { session } = this;
      const ready = await session?.ready;
      if (session && !session.waiting.size) this.rest(session);
      if (ready) return ready;
    }
    await this.runOnPage();
    // Only now: without a connection neither of them loads, and later both may.
    this.isBlocked = true;
    return { hasCanvas: true };
  }

  async read(job: ReadJob): Promise<DetectedCode[]> {
    const { hasCanvas } = await this.prepare();
    const { session } = this;
    if (!session || (!hasCanvas && job.kind !== "pixels")) return (await this.runOnPage()).run(job);
    clearTimeout(session.idle);
    const id = this.nextId++;
    try {
      return await new Promise((resolve, reject) => {
        session.waiting.set(id, { resolve, reject });
        session.worker.postMessage({ id, job }, transfersOf(job));
      });
    } catch (error) {
      if (job.kind === "file" && error instanceof ImageError && error.kind === "decode") return (await this.runOnPage()).run(job);
      throw error;
    } finally {
      session.waiting.delete(id);
      if (!session.waiting.size) this.rest(session);
    }
  }

  private runOnPage(): Promise<JobRunner> {
    this.page ??= this.loadPage();
    // Without a connection it may work the next time.
    this.page.catch(() => { this.page = null; });
    return this.page;
  }

  private rest(session: Session): void {
    clearTimeout(session.idle);
    session.idle = setTimeout(() => this.end(session), this.idleMillis);
  }

  private end(session: Session): void {
    clearTimeout(session.idle);
    session.worker.terminate();
    if (this.session === session) this.session = null;
    for (const { reject } of session.waiting.values()) reject(new ImageError("worker"));
    session.waiting.clear();
  }

  private start(): Session | null {
    let worker: WorkerLike;
    try {
      worker = this.create();
    } catch {
      return null;
    }
    const session: Session = { worker, waiting: new Map(), ready: Promise.resolve(null) };
    session.ready = new Promise((resolve) => {
      worker.onmessage = ({ data }) => {
        if (data.type === "ready") return resolve({ hasCanvas: data.hasCanvas });
        const job = session.waiting.get(data.id);
        if (data.type === "done") job?.resolve(data.codes);
        else job?.reject(data.kind === "other" ? new Error(data.message) : new ImageError(data.kind, { message: data.message }));
      };
      worker.onerror = (event) => {
        event.preventDefault?.();
        this.end(session);
        resolve(null);
      };
    });
    return session;
  }
}

/** One for the whole page. */
export const library = new LibraryClient(
  // Vite recognizes exactly this form and builds the worker as a file of its own.
  () => new Worker(new URL("./code-worker.ts", import.meta.url), { type: "module" }),
  async () => (await import("./page-runner.ts")).createPageRunner(),
);
