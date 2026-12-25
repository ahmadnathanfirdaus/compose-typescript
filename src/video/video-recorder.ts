import { rememberCamera, type CameraOptions, type CameraState } from "../device/camera.ts";
import { KeepScreenOn } from "../device/keep-screen-on.ts";
import { rememberMicrophone, type MicrophoneState } from "../device/microphone.ts";
import { DisposableEffect } from "../runtime/effects.ts";
import { remember } from "../runtime/remember.ts";
import { captureWithRecorder, type MediaCapture } from "./playback/media-capture.ts";
import { RecordingState, type RecordingOptions } from "./playback/recording-state.ts";
import { bestRecordingType } from "./playback/recording-types.ts";
import { readVideoInfo } from "./video-file.ts";

/** Only read when the state is created. */
export interface VideoRecorderOptions extends RecordingOptions, Omit<CameraOptions, "audio"> {
  /** Default: true */
  sound?: boolean;
  /** Default: 2500000, about 19 MB per minute. */
  videoBitsPerSecond?: number;
}
export interface VideoRecording {
  /** MP4 where the browser can record that, otherwise WebM. */
  file: File;
  durationMs: number;
  /** null when this browser cannot read what it recorded. */
  width: number | null;
  height: number | null;
}

/** The browser's own default goes up with the resolution, to sizes nobody wants to upload. */
const VIDEO_BITS_PER_SECOND = 2_500_000;
const AUDIO_BITS_PER_SECOND = 128_000;

class VideoRecorderState extends RecordingState<VideoRecording> {
  protected readonly subject = "the video recorder";

  constructor(private readonly options: VideoRecorderOptions, readonly camera: CameraState, readonly microphone: MicrophoneState) {
    super(options);
  }

  /** false in the first composition, and where the camera cannot be recorded. */
  get isSupported(): boolean { return this.camera.isSupported && bestRecordingType("video") !== null; }

  /**
   * Turns the camera on for a preview, and asks for everything that recording needs. Optional: start() does the same,
   * but then the questions of the browser come after pressing the record button.
   */
  readonly open = async (): Promise<boolean> => {
    if (!this.camera.isActive && !(await this.camera.start())) return false;
    if ((this.options.sound ?? true) && !this.microphone.isActive && !(await this.microphone.start())) return false;
    return true;
  };
  /** Front or back. Not while recording: that would end the picture of the recording. */
  readonly switchCamera = async (): Promise<boolean> => {
    if (this.status !== "idle" && this.status !== "finished") return false;
    return this.camera.switchFacing();
  };
  /** Same as finish(). */
  readonly stop = (): Promise<VideoRecording | null> => this.finish();

  protected override async openStream(): Promise<MediaStream | null> {
    const hadPreview = this.camera.isActive;
    if (!(await this.open()) || !this.camera.stream) {
      if (!hadPreview) this.camera.stop();
      return null;
    }
    return new MediaStream([...this.camera.stream.getVideoTracks(), ...(this.microphone.stream?.getAudioTracks() ?? [])]);
  }
  protected override closeStream(): void {
    this.camera.stop();
    this.microphone.stop();
  }
  protected override get deviceFailure() { return this.camera.error ?? this.microphone.error; }

  protected override async createCapture(stream: MediaStream, onEnded: () => void): Promise<MediaCapture> {
    const type = bestRecordingType("video");
    if (!type) throw new DOMException("MediaRecorder", "NotSupportedError");
    const { videoBitsPerSecond = VIDEO_BITS_PER_SECOND } = this.options;
    return captureWithRecorder(stream, { type, onEnded, videoBitsPerSecond, audioBitsPerSecond: AUDIO_BITS_PER_SECOND });
  }
  protected override async complete(file: File, durationMs: number): Promise<VideoRecording> {
    // From the file: a phone that is held upright reports the size of its camera the other way around.
    const { width, height } = await readVideoInfo(file);
    return { file, durationMs, width, height };
  }
}
export type { VideoRecorderState };

/**
 * Records from the camera and microphone. Show the picture with CameraPreview({ camera: recorder.camera }).
 * The camera goes off when the recording ends or the composable leaves, and an unfinished recording is dropped.
 *
 *   const recorder = rememberVideoRecorder({ facing: "front", maxDurationMs: 60_000 });
 *   Button({ onClick: () => void recorder.start() }, () => Text("Record"));
 *   Button({ onClick: () => void recorder.stop().then((r) => r && upload(r.file)) }, () => Text("Stop"));
 */
export const rememberVideoRecorder = (options: VideoRecorderOptions = {}): VideoRecorderState => {
  const { facing, deviceId, resolution = { width: 1280, height: 720 } } = options;
  const camera = rememberCamera({ facing, deviceId, resolution });
  // Nothing shows its level by itself, and measuring costs battery.
  const microphone = rememberMicrophone({ measureLevel: false });
  const recorder = remember(() => new VideoRecorderState(options, camera, microphone));
  DisposableEffect(recorder, () => recorder.cancel);
  KeepScreenOn({ enabled: recorder.isRecording });
  return recorder;
};
