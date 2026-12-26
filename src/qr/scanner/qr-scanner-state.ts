import type { CameraState } from "../../device/index.ts";
import { ImageError } from "../../image/image-error.ts";
import { deviceError, type DeviceError } from "../../permissions/device-error.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { structuralEqualityPolicy } from "../../runtime/state-policy.ts";
import { codeReaders, type CodeReader, type PictureSource } from "../reader/code-reader.ts";
import type { CodeFormat, DetectedCode, PictureSize } from "../types.ts";
import { FrameSource, type Frame, type Preview } from "./frame-source.ts";
import { RepeatFilter } from "./repeat-filter.ts";
import { ScanSizes } from "./scan-sizes.ts";
import { nearestFirst, visibleArea } from "./visible-area.ts";

/** Why reading a picture gave nothing: there is no code in it, or it could not be opened. */
export type PictureProblem = "no-code" | "not-readable";

export interface ScanRules {
  formats: readonly CodeFormat[];
  repeatAfterMillis: number;
  multiple: boolean;
  framesPerSecond: number;
}

/** A mark that goes away with every blurred picture would flicker. */
const HOLD_MILLIS = 300;
/** A single picture may fail, for example while the phone is turned. */
const MOST_FAILURES = 8;

const pause = (millis: number, signal: AbortSignal): Promise<void> => new Promise((resolve) => {
  const timer = setTimeout(resolve, millis);
  signal.addEventListener("abort", () => { clearTimeout(timer); resolve(); }, { once: true });
});

export class QrScannerState {
  private readonly inView = mutableStateOf<readonly DetectedCode[]>([], structuralEqualityPolicy());
  private readonly last = mutableStateOf<DetectedCode | null>(null);
  private readonly size = mutableStateOf<PictureSize | null>(null, structuralEqualityPolicy());
  private readonly paused = mutableStateOf(false);
  private readonly reading = mutableStateOf(false);
  private readonly problem = mutableStateOf<PictureProblem | null>(null);
  private readonly failure = mutableStateOf<DeviceError | null>(null);
  private readonly previews = new Set<Preview>();
  private readonly repeats: RepeatFilter;
  private reader: Promise<CodeReader | null> | null = null;
  private lastFound = 0;

  constructor(
    /** For the light, the zoom, and choosing another camera. Start and stop it here, not there. */
    readonly camera: CameraState,
    private readonly rules: ScanRules,
    private readonly tell: (code: DetectedCode) => void,
  ) {
    this.repeats = new RepeatFilter(rules.repeatAfterMillis);
  }

  /** Whether this browser has a camera to offer. scanImage() works without one too. */
  get isSupported(): boolean { return this.camera.isSupported; }
  get unsupportedReason(): DeviceError | null { return this.camera.unsupportedReason; }
  /** Why the camera is off, or why nothing can be read. The next start() clears it. */
  get error(): DeviceError | null { return this.camera.error ?? this.failure.value; }
  get isActive(): boolean { return this.camera.isActive; }
  /** Waiting for the person's answer or for the camera. */
  get isStarting(): boolean { return this.camera.isStarting; }
  /** The camera is on, but codes are not read. */
  get isPaused(): boolean { return this.paused.value; }
  /** What is in view now, the one nearest to the middle first. For marking them on the picture. */
  get codes(): readonly DetectedCode[] { return this.inView.value; }
  /** What onScan got last. A new object for every scan. */
  get lastScan(): DetectedCode | null { return this.last.value; }
  /** Size of the picture that `corners` of `codes` belong to. null until the first one was read. */
  get frameSize(): PictureSize | null { return this.size.value; }
  get isReadingImage(): boolean { return this.reading.value; }
  /** What went wrong with the last scanImage(). */
  get imageProblem(): PictureProblem | null { return this.problem.value; }

  /** Call it from a click the first time: it asks for permission. true once the camera is on and codes can be read. */
  readonly start = async (): Promise<boolean> => {
    this.failure.value = null;
    this.problem.value = null;
    this.paused.value = false;
    this.size.value = null;
    this.repeats.forget();
    // Downloads what it needs while the person answers and the camera gets ready.
    const reader = this.prepare();
    if (!(await this.camera.start())) return false;
    if (await reader) return true;
    this.camera.stop();
    return false;
  };

  /** Also happens by itself when the composable leaves. */
  readonly stop = (): void => {
    this.camera.stop();
    this.paused.value = false;
    this.inView.value = [];
    this.size.value = null;
  };

  /** Keeps the camera on, for a question about what was found. */
  readonly pause = (): void => { this.paused.value = true; };
  /** Codes that are still in view are reported again. */
  readonly resume = (): void => {
    this.repeats.forget();
    this.paused.value = false;
  };

  /** Reads a photo or a screenshot instead, and reports what it says to onScan. Also gives everything it found. */
  readonly scanImage = async (image: Blob | PictureSource): Promise<readonly DetectedCode[]> => {
    this.problem.value = null;
    this.reading.value = true;
    try {
      const reader = await this.prepare();
      if (!reader) return [];
      const codes = await reader.readPicture(image);
      if (!codes.length) this.problem.value = "no-code";
      for (const code of this.rules.multiple ? codes : codes.slice(0, 1)) this.report(code);
      return codes;
    } catch (error) {
      if (!(error instanceof ImageError)) throw error;
      this.problem.value = "not-readable";
      return [];
    } finally {
      this.reading.value = false;
    }
  };

  private prepare(): Promise<CodeReader | null> {
    this.reader ??= codeReaders.open(this.rules.formats).then((reader) => {
      if (!reader) {
        this.reader = null;
        this.failure.value = deviceError("unsupported", "reading these codes");
      }
      return reader;
    }, (cause: unknown) => {
      // It did not load. The next start() tries again.
      this.reader = null;
      this.failure.value = deviceError("unknown", "the code reader", cause);
      return null;
    });
    return this.reader;
  }

  private report(code: DetectedCode): void {
    this.last.value = { ...code };
    try {
      this.tell(code);
    } catch (error) {
      // A mistake in there is reported like one in a click, and does not end the scanning.
      setTimeout(() => { throw error; });
    }
  }

  private see(found: readonly DetectedCode[], { size, preview }: Frame): void {
    const now = performance.now();
    const codes = nearestFirst(found, visibleArea(size, preview));
    this.size.value = size;
    if (codes.length) {
      this.lastFound = now;
      this.inView.value = codes;
    } else if (now - this.lastFound > HOLD_MILLIS) this.inView.value = [];
    this.repeats.look(codes, now);
    // Only the one in the middle counts. Reporting its neighbour next, because this one was reported already, would be a surprise.
    for (const code of this.rules.multiple ? codes : codes.slice(0, 1)) {
      if (this.paused.value || !this.isActive) return;
      if (!this.repeats.isNew(code)) continue;
      this.repeats.remember(code, now);
      this.report(code);
    }
  }

  /** @internal Used by QrScannerPreview. */
  readonly watch = (video: HTMLVideoElement, isCropped: boolean): (() => void) => {
    const preview = { video, isCropped };
    this.previews.add(preview);
    return () => void this.previews.delete(preview);
  };

  /** @internal Reads the pictures of a stream until the result is called. */
  readonly follow = (stream: MediaStream): (() => void) => {
    const controller = new AbortController();
    void this.readAll(stream, controller.signal);
    return () => controller.abort();
  };

  private async readAll(stream: MediaStream, signal: AbortSignal): Promise<void> {
    const reader = await this.prepare();
    if (!reader || signal.aborted) return;
    const source = new FrameSource(stream, this.previews);
    const sizes = new ScanSizes();
    const interval = 1000 / this.rules.framesPerSecond;
    let failures = 0;
    while (!signal.aborted) {
      const before = performance.now();
      const frame = source.current();
      if (frame) {
        const longSide = sizes.next();
        try {
          const found = await reader.readFrame({ video: frame.video, area: visibleArea(frame.size, frame.preview), longSide });
          if (signal.aborted) break;
          failures = 0;
          this.see(found, frame);
        } catch (cause) {
          if (signal.aborted) break;
          if (++failures >= MOST_FAILURES) {
            this.stop();
            this.failure.value = deviceError("unknown", "the code reader", cause);
            break;
          }
        }
        sizes.took(longSide, performance.now() - before);
      }
      const took = performance.now() - before;
      // A slow phone rests half as long as it worked, so it stays cool and the battery lasts.
      await pause(Math.max(interval - took, took / 2), signal);
    }
    source.close();
  }
}
