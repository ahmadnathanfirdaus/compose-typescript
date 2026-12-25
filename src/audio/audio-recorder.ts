import { KeepScreenOn } from "../device/keep-screen-on.ts";
import { rememberMicrophone, type MicrophoneOptions, type MicrophoneState } from "../device/microphone.ts";
import { DisposableEffect } from "../runtime/effects.ts";
import { remember } from "../runtime/remember.ts";
import { mutableStateOf } from "../runtime/state.ts";
import { captureWithRecorder, type MediaCapture } from "../video/playback/media-capture.ts";
import { RecordingState, type RecordingOptions } from "../video/playback/recording-state.ts";
import { bestRecordingType } from "../video/playback/recording-types.ts";
import { computeWaveform, waveformOfLevels } from "./waveform.ts";

/** Only read when the state is created. */
export interface AudioRecorderOptions extends RecordingOptions, Pick<MicrophoneOptions, "deviceId" | "voiceProcessing"> {
  /** Default: 64000, plenty for speech. Use 128000 or more for music. */
  bitsPerSecond?: number;
  /** Bars in the waveform. Default: 60 */
  waveformBars?: number;
}
export interface AudioRecording {
  /** M4A where the browser can record that, otherwise WebM or Ogg, and WAV as a last resort. */
  file: File;
  durationMs: number;
  /** For WaveformBar. Send it along, so the receiver does not have to load the file for it. */
  waveform: number[];
}

const SPEECH_BITS_PER_SECOND = 64_000;
/** What fits next to a timer on a phone. */
const RECENT_LEVELS = 40;

class AudioRecorderState extends RecordingState<AudioRecording> {
  protected readonly subject = "the audio recorder";
  private readonly recent = mutableStateOf<readonly number[]>([]);
  private levels: number[] = [];

  constructor(private readonly options: AudioRecorderOptions, readonly microphone: MicrophoneState) {
    super(options);
  }

  /** false in the first composition, and where there is no microphone access. */
  get isSupported(): boolean { return this.microphone.isSupported; }
  /** How loud it is now, 0..1. Changes up to once per frame, so read it in a small composable. */
  get level(): number { return this.microphone.level; }
  /** The last 40 levels, ten per second, oldest first. For Waveform() while recording. */
  get recentLevels(): readonly number[] { return this.recent.value; }

  protected override async openStream(): Promise<MediaStream | null> {
    return (await this.microphone.start()) ? this.microphone.stream : null;
  }
  protected override closeStream(): void {
    this.microphone.stop();
  }
  protected override get deviceFailure() { return this.microphone.error; }

  protected override async createCapture(stream: MediaStream, onEnded: () => void): Promise<MediaCapture> {
    const type = bestRecordingType("audio");
    if (type) return captureWithRecorder(stream, { type, onEnded, audioBitsPerSecond: this.options.bitsPerSecond ?? SPEECH_BITS_PER_SECOND });
    // Hardly any browser needs this, so it is only loaded when one does.
    const { captureAsWav } = await import("./wav-capture.ts");
    return captureAsWav(stream);
  }

  protected override onStart(): void {
    this.levels = [];
    this.recent.value = [];
  }
  protected override onTick(): void {
    this.levels.push(this.level);
    this.recent.value = [...this.recent.value, this.level].slice(-RECENT_LEVELS);
  }

  protected override async complete(file: File, durationMs: number): Promise<AudioRecording> {
    const { waveformBars: bars } = this.options;
    // The measured levels are good enough when a browser cannot read what it has just recorded.
    const waveform = await computeWaveform(file, { bars }).catch(() => waveformOfLevels(this.levels, bars));
    return { file, durationMs, waveform };
  }
}
export type { AudioRecorderState };

/**
 * Records from the microphone. Choose another one with `recorder.microphone.selectDevice(id)` before starting.
 * Everything is released when the recording ends or the composable leaves, and an unfinished recording is dropped.
 *
 *   const recorder = rememberAudioRecorder({ maxDurationMs: 5 * 60_000 });
 *   Button({ onClick: () => void recorder.start() }, () => Text("Record"));
 *   Button({ onClick: () => void recorder.finish().then((r) => r && send(r)) }, () => Text("Send"));
 */
export const rememberAudioRecorder = (options: AudioRecorderOptions = {}): AudioRecorderState => {
  const { deviceId, voiceProcessing } = options;
  const microphone = rememberMicrophone({ deviceId, voiceProcessing });
  const recorder = remember(() => new AudioRecorderState(options, microphone));
  DisposableEffect(recorder, () => recorder.cancel);
  // Phones stop the microphone together with the screen.
  KeepScreenOn({ enabled: recorder.isRecording });
  return recorder;
};
