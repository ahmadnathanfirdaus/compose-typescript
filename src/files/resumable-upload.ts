import type { ResumableSession, ResumableTransport } from "./types.ts";
import { SessionGoneError, isConflict, isGone, isTemporary, statusOf } from "./upload-errors.ts";
import type { UploadRecordStore } from "./upload-records.ts";

export interface ResumableRunOptions {
  signal: AbortSignal;
  /** Bytes the server has, plus what is on its way. */
  onProgress: (sentBytes: number) => void;
  /** The server confirmed more than ever before, so earlier failures no longer count. */
  onAdvance: () => void;
}

/** Answers in a row that did not bring the upload any further, before giving up. */
const MAX_STUCK = 5;

/** The upload of one file in parts. After a failure, run() continues with what the server already has. */
export class ResumableUpload<R> {
  /** true once the server has every byte and is asked for the result. */
  isCompleting = false;
  /** Survives a failure, so that a lost answer is asked for again instead of checking the session. */
  private hasSentAll = false;
  private sessionId: string | null = null;
  private hasLookedUp = false;
  private hasStartedOver = false;
  private confirmed = 0;

  constructor(
    private readonly file: File,
    private readonly transport: ResumableTransport<R>,
    private readonly records: UploadRecordStore,
    /** null when another upload of the same file is already using the record. */
    private readonly recordKey: string | null,
  ) {}

  async run(options: ResumableRunOptions): Promise<R> {
    let hasConflicted = false;
    for (;;) {
      try {
        if (!this.hasSentAll) await this.sendParts(options);
        return await this.complete(options.signal);
      } catch (e) {
        options.signal.throwIfAborted();
        if (this.sessionId && isGone(e)) this.startOver(e);
        else if (this.hasSentAll && isConflict(e) && !hasConflicted) {
          // The server misses something after all, so ask it where to continue.
          hasConflicted = true;
          this.hasSentAll = false;
        } else throw e;
      }
    }
  }

  /** Tells the server to drop what it has, and forgets the session. */
  discard(): void {
    // A file that is still in the queue may have a session from an earlier visit.
    const id = this.sessionId ?? (this.hasLookedUp || !this.recordKey ? null : this.records.find(this.recordKey));
    this.forget();
    this.hasStartedOver = false;
    // Nobody waits for this. When it fails, the session expires on the server by itself.
    if (id) this.transport.cancel(id).catch(() => {});
  }

  /** A person asking for another try gets another chance to start over as well. */
  allowStartingOver(): void {
    this.hasStartedOver = false;
  }

  private async sendParts(options: ResumableRunOptions): Promise<void> {
    const { signal, onProgress } = options;
    let session = await this.openSession(signal);
    signal.throwIfAborted();
    let stuck = 0;
    onProgress(session.receivedBytes);
    while (session.receivedBytes < this.file.size) {
      const next = await this.sendPart(session, options);
      signal.throwIfAborted();
      if (next.receivedBytes > this.confirmed) {
        this.confirmed = next.receivedBytes;
        stuck = 0;
        options.onAdvance();
      } else if (next.receivedBytes <= session.receivedBytes && ++stuck >= MAX_STUCK) {
        throw new Error("The server did not accept the next part of the file.");
      }
      session = next;
      onProgress(session.receivedBytes);
    }
    this.hasSentAll = true;
  }

  private async complete(signal: AbortSignal): Promise<R> {
    this.isCompleting = true;
    try {
      const result = await this.transport.complete(this.sessionId!, signal);
      this.forget();
      return result;
    } catch (e) {
      // The server has everything and does not want it: another try with the same session would end the same way.
      const status = statusOf(e);
      if (!signal.aborted && !isTemporary(e) && status !== null && [400, 413, 415, 422].includes(status)) this.discard();
      throw e;
    } finally {
      this.isCompleting = false;
    }
  }

  private async sendPart(session: ResumableSession, { signal, onProgress }: ResumableRunOptions): Promise<ResumableSession> {
    const offset = session.receivedBytes;
    const part = this.file.slice(offset, offset + session.chunkBytes);
    try {
      return this.checked(await this.transport.send(session.id, offset, part, {
        signal,
        onProgress: (sent) => onProgress(offset + Math.min(sent, part.size)),
      }));
    } catch (e) {
      signal.throwIfAborted();
      if (!isConflict(e)) throw e;
      // An earlier part arrived although its answer got lost, or another tab is sending the same file.
      const current = await this.askStatus(session.id, signal);
      if (!current) throw new SessionGoneError();
      return current;
    }
  }

  private async openSession(signal: AbortSignal): Promise<ResumableSession> {
    if (!this.sessionId && !this.hasLookedUp && this.recordKey) this.sessionId = this.records.find(this.recordKey);
    const isFromRecord = !this.hasLookedUp && this.sessionId !== null;
    if (this.sessionId) {
      const known = await this.askStatus(this.sessionId, signal);
      this.hasLookedUp = true;
      if (known) {
        this.confirmed = known.receivedBytes;
        return known;
      }
      // An old record that expired costs no work of this upload, so it does not count as starting over.
      if (!isFromRecord) throw new SessionGoneError();
      this.forget();
    }
    this.hasLookedUp = true;
    const created = this.checked(await this.transport.create(this.file, signal));
    this.sessionId = created.id;
    this.confirmed = created.receivedBytes;
    if (this.recordKey) this.records.save(this.recordKey, created.id);
    return created;
  }

  private async askStatus(id: string, signal: AbortSignal): Promise<ResumableSession | null> {
    try {
      const session = await this.transport.status(id, signal);
      signal.throwIfAborted();
      // More bytes than the file has: this session belongs to something else.
      return session && session.receivedBytes <= this.file.size ? this.checked(session) : null;
    } catch (e) {
      if (!signal.aborted && isGone(e)) return null;
      throw e;
    }
  }

  private checked(session: ResumableSession): ResumableSession {
    if (session.chunkBytes > 0 && session.receivedBytes >= 0) return session;
    throw new Error("The upload session from the server is not valid.");
  }

  private startOver(cause: unknown): void {
    if (this.hasStartedOver) throw new Error("The upload session keeps disappearing on the server.", { cause });
    this.hasStartedOver = true;
    this.forget();
  }

  private forget(): void {
    this.sessionId = null;
    this.hasSentAll = false;
    this.confirmed = 0;
    if (this.recordKey) this.records.remove(this.recordKey);
  }
}
