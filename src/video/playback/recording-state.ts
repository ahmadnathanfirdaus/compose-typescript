import { mutableStateOf } from "../../runtime/state.ts";
import { deviceError, type DeviceError } from "../../permissions/device-error.ts";
import { silencePlayback } from "./exclusive-sound.ts";
import type { MediaCapture } from "./media-capture.ts";
import { plainType, recordingFile } from "./recording-types.ts";
import { withWebmDuration } from "./webm-duration.ts";

/**
 * "starting" waits for permission and the device, and "finishing" for the browser to complete the file.
 * "finished" also comes by itself, at the time limit or when the device is unplugged.
 */
export type RecordingStatus = "idle" | "starting" | "recording" | "paused" | "finishing" | "finished";

export interface RecordingOptions {
  /** The recording finishes by itself after this. */
  maxDurationMs?: number;
  /** Name of the file, without extension. */
  fileName?: string;
}

const TICK_MILLIS = 100;

/** What recording sound and recording video have in common: the steps, the time, and the file at the end. */
export abstract class RecordingState<R extends { file: File; durationMs: number }> {
  protected abstract readonly subject: string;
  private readonly step = mutableStateOf<RecordingStatus>("idle");
  private readonly elapsed = mutableStateOf(0);
  private readonly failure = mutableStateOf<DeviceError | null>(null);
  private readonly finished = mutableStateOf<R | null>(null);
  private capture: MediaCapture | null = null;
  private completing: Promise<R | null> | null = null;
  private timer: ReturnType<typeof setInterval> | undefined;
  /** When the part that is being recorded started, and what was recorded before that. */
  private since = 0;
  private before = 0;
  /** Counts attempts, so what comes back from an older one is dropped. */
  private turn = 0;

  constructor(private readonly limits: RecordingOptions) {}

  get status(): RecordingStatus { return this.step.value; }
  get isRecording(): boolean { return this.step.value === "recording"; }
  get isPaused(): boolean { return this.step.value === "paused"; }
  /** Recorded so far, without pauses. Changes ten times per second. */
  get elapsedMs(): number { return this.elapsed.value; }
  get remainingMs(): number | null {
    return this.limits.maxDurationMs === undefined ? null : Math.max(0, this.limits.maxDurationMs - this.elapsed.value);
  }
  /** The recording once the status is "finished". */
  get result(): R | null { return this.finished.value; }
  get error(): DeviceError | null { return this.failure.value; }

  /** Opens the devices. null when that failed; `deviceFailure` then has the reason. */
  protected abstract openStream(): Promise<MediaStream | null>;
  protected abstract closeStream(): void;
  protected abstract get deviceFailure(): DeviceError | null;
  protected abstract createCapture(stream: MediaStream, onEnded: () => void): Promise<MediaCapture>;
  protected abstract complete(file: File, durationMs: number): Promise<R>;
  /** Ten times per second while recording. */
  protected onTick(): void {}
  protected onStart(): void {}

  /**
   * Call it from a click: the first time it asks for permission. Pauses what the page is playing. An earlier result
   * is dropped. true once it records.
   */
  readonly start = async (): Promise<boolean> => {
    if (this.step.value !== "idle" && this.step.value !== "finished") return false;
    const turn = ++this.turn;
    this.reset();
    this.step.value = "starting";
    silencePlayback();
    const stream = await this.openStream();
    if (turn !== this.turn) return false;
    if (!stream) return this.stopWith(this.deviceFailure ?? deviceError("unknown", this.subject));
    try {
      const capture = await this.createCapture(stream, () => void this.finish());
      if (turn !== this.turn) {
        capture.cancel();
        return false;
      }
      this.capture = capture;
    } catch (e) {
      if (turn !== this.turn) return false;
      this.closeStream();
      return this.stopWith(deviceError((e as Error | null)?.name === "NotSupportedError" ? "unsupported" : "unknown", this.subject, e));
    }
    this.onStart();
    this.run();
    return true;
  };
  private stopWith(error: DeviceError): false {
    this.failure.value = error;
    this.step.value = "idle";
    return false;
  }
  private reset(): void {
    this.stopClock();
    this.capture = null;
    this.completing = null;
    this.before = 0;
    this.elapsed.value = 0;
    this.finished.value = null;
    this.failure.value = null;
  }

  private now(): number {
    return this.step.value === "recording" ? this.before + performance.now() - this.since : this.before;
  }
  private run(): void {
    this.since = performance.now();
    this.step.value = "recording";
    this.timer = setInterval(() => {
      const { maxDurationMs = Infinity } = this.limits;
      this.elapsed.value = Math.min(maxDurationMs, this.now());
      this.onTick();
      if (this.elapsed.value >= maxDurationMs) void this.finish();
    }, TICK_MILLIS);
  }
  private stopClock(): void {
    clearInterval(this.timer);
    this.before = this.now();
    this.elapsed.value = this.before;
  }

  readonly pause = (): void => {
    if (this.step.value !== "recording") return;
    this.capture!.pause();
    this.stopClock();
    this.step.value = "paused";
  };
  readonly resume = (): void => {
    if (this.step.value !== "paused") return;
    this.capture!.resume();
    this.run();
  };

  /** Ends the recording and gives it. The devices are released. null when nothing was being recorded. */
  readonly finish = async (): Promise<R | null> => {
    if (this.completing) return this.completing;
    if (!this.capture) return this.finished.value;
    return (this.completing = this.completeCapture(this.capture, this.turn));
  };
  private async completeCapture(capture: MediaCapture, turn: number): Promise<R | null> {
    this.stopClock();
    const durationMs = Math.round(this.before);
    this.step.value = "finishing";
    try {
      const blob = await capture.stop();
      if (turn !== this.turn) return null;
      this.closeStream();
      this.capture = null;
      if (!blob.size) throw new Error("The recording is empty.");
      // Without its length the recording still plays, so a file that is built differently is no reason to lose it.
      const complete = plainType(blob.type).endsWith("/webm") ? await withWebmDuration(blob, durationMs).catch(() => blob) : blob;
      const result = await this.complete(recordingFile(complete, this.limits.fileName ?? "recording"), durationMs);
      if (turn !== this.turn) return null;
      this.finished.value = result;
      this.step.value = "finished";
      return result;
    } catch (e) {
      if (turn !== this.turn) return null;
      this.closeStream();
      this.capture = null;
      this.stopWith(deviceError("unknown", this.subject, e));
      return null;
    }
  }

  /** Throws the recording away, also a finished one, and releases the devices. */
  readonly cancel = (): void => {
    this.turn++;
    this.capture?.cancel();
    this.step.value = "idle";
    this.reset();
    this.closeStream();
  };
}
