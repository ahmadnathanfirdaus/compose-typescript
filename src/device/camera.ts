import { mutableStateOf } from "../runtime/state.ts";
import { structuralEqualityPolicy } from "../runtime/state-policy.ts";
import { deviceError } from "../permissions/device-error.ts";
import { NO_FEATURES, applyToTrack, facingOf, readFeatures, type CameraFacing, type ZoomRange } from "./camera-features.ts";
import { photographStream, type PhotoOptions } from "./camera-photo.ts";
import { CaptureState } from "./capture-state.ts";
import { rememberDeviceState } from "./device-state.ts";
import { cameraDevices, followMediaDevices, refreshMediaDevices, type MediaDevice } from "./media-devices.ts";
import { openMedia } from "./shared-media.ts";

export interface Resolution {
  width: number;
  height: number;
}
/** Only read when the state is created; change things later with the methods. */
export interface CameraOptions {
  /** Default: "back". Computers use their webcam either way. */
  facing?: CameraFacing;
  deviceId?: string;
  /** What to aim for; the camera picks the nearest it can do. Default: 1920 x 1080 */
  resolution?: Resolution;
  /** Also open the microphone, so recording a video takes one question instead of two. */
  audio?: boolean;
}

class CameraState extends CaptureState {
  protected readonly subject = "the camera";
  private readonly wantedFacing = mutableStateOf<CameraFacing>("back");
  private readonly wantedId = mutableStateOf<string | null>(null);
  private readonly wantedResolution: Resolution;
  private readonly actual = mutableStateOf<{ facing: CameraFacing; deviceId: string | null; resolution: Resolution | null } | null>(
    null, structuralEqualityPolicy());
  private readonly features = mutableStateOf(NO_FEATURES, structuralEqualityPolicy());
  private readonly torch = mutableStateOf(false);
  private readonly zoomLevel = mutableStateOf(1);
  private readonly previews = new Set<HTMLVideoElement>();

  constructor(private readonly options: CameraOptions) {
    super();
    this.wantedFacing.value = options.facing ?? "back";
    this.wantedId.value = options.deviceId ?? null;
    this.wantedResolution = options.resolution ?? { width: 1920, height: 1080 };
  }

  /** Every camera of this device. Empty until mounted. */
  get devices(): readonly MediaDevice[] { return cameraDevices.value; }
  get canSwitch(): boolean { return this.devices.length > 1; }
  /** Where the camera in use points, or the one chosen for the next start(). */
  get facing(): CameraFacing { return this.actual.value?.facing ?? this.wantedFacing.value; }
  get deviceId(): string | null { return this.actual.value?.deviceId ?? this.wantedId.value; }
  /** What the camera really delivers. null while off. */
  get resolution(): Resolution | null { return this.actual.value?.resolution ?? null; }
  get hasTorch(): boolean { return this.features.value.hasTorch; }
  get isTorchOn(): boolean { return this.torch.value; }
  /** null when this camera cannot zoom. */
  get zoomRange(): ZoomRange | null { return this.features.value.zoomRange; }
  get zoom(): number { return this.zoomLevel.value; }

  protected hasApi() { return Boolean(navigator.mediaDevices?.getUserMedia); }
  protected override onEnter() {
    const stop = super.onEnter();
    const leave = followMediaDevices(() => {});
    return () => {
      stop();
      leave();
    };
  }

  private get track(): MediaStreamTrack | undefined { return this.stream?.getVideoTracks()[0]; }

  /** Call from a click the first time: it asks for permission. true once the camera is on. */
  readonly start = (): Promise<boolean> => {
    const { width, height } = this.wantedResolution;
    const id = this.wantedId.value;
    const audio = this.options.audio ?? false;
    return this.open(audio ? ["camera", "microphone"] : ["camera"], () => openMedia({
      video: {
        // "ideal", so a computer with only a webcam still works when "back" was asked for.
        ...(id ? { deviceId: { exact: id } } : { facingMode: { ideal: this.wantedFacing.value === "front" ? "user" : "environment" } }),
        width: { ideal: width }, height: { ideal: height },
      },
      audio,
    }));
  };

  /** From front to back or the other way around. Takes effect right away when the camera is on. */
  readonly switchFacing = async (): Promise<boolean> => {
    this.wantedFacing.value = this.facing === "front" ? "back" : "front";
    this.wantedId.value = null;
    return !this.isActive || this.start();
  };

  readonly selectDevice = async (id: string): Promise<boolean> => {
    this.wantedId.value = id;
    return !this.isActive || this.start();
  };

  readonly setResolution = async (resolution: Resolution): Promise<boolean> => {
    Object.assign(this.wantedResolution, resolution);
    const { track } = this;
    if (!track) return true;
    return this.change(() => track.applyConstraints({ width: { ideal: resolution.width }, height: { ideal: resolution.height } }));
  };

  readonly setTorch = async (on: boolean): Promise<boolean> => {
    const { track } = this;
    if (!track || !this.hasTorch) {
      this.failUnsupported("the camera light");
      return false;
    }
    const done = await this.change(() => applyToTrack(track, { torch: on }));
    if (done && track === this.track) this.torch.value = on;
    return done;
  };

  /** Values outside zoomRange become the nearest one inside. */
  readonly setZoom = async (zoom: number): Promise<boolean> => {
    const { track, zoomRange } = this;
    if (!track || !zoomRange) {
      this.failUnsupported("camera zoom");
      return false;
    }
    const next = Math.min(zoomRange.max, Math.max(zoomRange.min, zoom));
    const done = await this.change(() => applyToTrack(track, { zoom: next }));
    if (done && track === this.track) this.zoomLevel.value = next;
    return done;
  };

  private async change(action: () => Promise<void>): Promise<boolean> {
    const done = await this.attempt(async () => {
      await action();
      return true;
    });
    this.refresh();
    return done ?? false;
  }

  /** The current picture as a file, or null with the reason in `error`. Works without a preview on the page. */
  readonly takePhoto = async (options: PhotoOptions = {}): Promise<File | null> => {
    const { stream } = this;
    if (!stream) {
      this.failure.value = { kind: "unknown", message: "The camera is not on yet." };
      return null;
    }
    return this.attempt(() => photographStream(stream, this.previews, options));
  };

  /** Phones only report size, torch, and zoom once pictures arrive, and the size changes when the phone is turned. */
  private refresh(): void {
    const { track } = this;
    if (!track) return;
    const { width, height, deviceId } = track.getSettings();
    this.actual.value = { facing: facingOf(track), deviceId: deviceId ?? null, resolution: width && height ? { width, height } : null };
    this.features.value = readFeatures(track);
  }

  /** @internal Used by CameraPreview. */
  readonly show = (video: HTMLVideoElement, stream: MediaStream): (() => void) => {
    const refresh = () => this.refresh();
    this.previews.add(video);
    video.addEventListener("loadedmetadata", refresh);
    video.addEventListener("resize", refresh);
    // The property is what makes browsers allow playing without a click.
    video.muted = true;
    video.srcObject = stream;
    void video.play()?.catch(() => {}); // interrupted by the next stream, or paused by the browser to save power
    return () => {
      this.previews.delete(video);
      video.removeEventListener("loadedmetadata", refresh);
      video.removeEventListener("resize", refresh);
      video.srcObject = null;
    };
  };

  protected override onStarted(): void {
    this.refresh();
    const { zoom } = (this.track?.getSettings() ?? {}) as { zoom?: number };
    this.zoomLevel.value = zoom ?? 1;
    void refreshMediaDevices(); // now with names
  }
  protected override onStopped(): void {
    this.actual.value = null;
    this.features.value = NO_FEATURES;
    this.torch.value = false;
    this.zoomLevel.value = 1;
  }
  protected override onEnded(): void {
    this.failure.value = deviceError("not-found", this.subject);
  }
}
export type { CameraState };

/**
 * A camera that is off until start(). Show it with CameraPreview, and give `stream` to a recorder.
 * The light on the device goes out when the composable leaves.
 */
export const rememberCamera = (options: CameraOptions = {}): CameraState => rememberDeviceState(() => new CameraState(options));
