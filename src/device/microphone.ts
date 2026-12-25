import { mutableStateOf } from "../runtime/state.ts";
import { deviceError } from "../permissions/device-error.ts";
import { followAudioLevel } from "./audio-level.ts";
import { CaptureState } from "./capture-state.ts";
import { rememberDeviceState } from "./device-state.ts";
import { followMediaDevices, microphoneDevices, refreshMediaDevices, type MediaDevice } from "./media-devices.ts";
import { openMedia } from "./shared-media.ts";

/** Only read when the state is created; change the device later with selectDevice(). */
export interface MicrophoneOptions {
  deviceId?: string;
  /** Default: true, made for speech. Turn off for music. */
  voiceProcessing?: boolean;
  /** Default: true. Turn off when nothing shows the level, to save battery. */
  measureLevel?: boolean;
}

class MicrophoneState extends CaptureState {
  protected readonly subject = "the microphone";
  private readonly wantedId = mutableStateOf<string | null>(null);
  private readonly activeId = mutableStateOf<string | null>(null);
  private readonly muted = mutableStateOf(false);
  private readonly loudness = mutableStateOf(0);
  private stopLevel: (() => void) | null = null;

  constructor(private readonly options: MicrophoneOptions) {
    super();
    this.wantedId.value = options.deviceId ?? null;
  }

  get devices(): readonly MediaDevice[] { return microphoneDevices.value; }
  /** The one in use, or the one chosen for the next start(). */
  get deviceId(): string | null { return this.activeId.value ?? this.wantedId.value; }
  get isMuted(): boolean { return this.muted.value; }
  /** How loud it is now, 0..1. Changes up to once per frame, so read it in a small composable. */
  get level(): number { return this.loudness.value; }

  protected hasApi() { return Boolean(navigator.mediaDevices?.getUserMedia); }
  protected override onEnter() {
    const stop = super.onEnter();
    const leave = followMediaDevices(() => {});
    return () => {
      stop();
      leave();
    };
  }

  /** Call from a click the first time: it asks for permission. true once the microphone is on. */
  readonly start = (): Promise<boolean> => {
    const processing = this.options.voiceProcessing ?? true;
    const id = this.wantedId.value;
    return this.open(["microphone"], () => openMedia({
      audio: {
        ...(id && { deviceId: { exact: id } }),
        echoCancellation: processing, noiseSuppression: processing, autoGainControl: processing,
      },
    }));
  };

  readonly selectDevice = async (id: string): Promise<boolean> => {
    this.wantedId.value = id;
    return !this.isActive || this.start();
  };

  /** Keeps the microphone open but sends silence, so talking again needs no question. */
  readonly setMuted = (muted: boolean): void => {
    this.muted.value = muted;
    this.applyMuted(this.stream);
  };
  private applyMuted(stream: MediaStream | null): void {
    for (const track of stream?.getAudioTracks() ?? []) track.enabled = !this.muted.value;
  }

  protected override onStarted(stream: MediaStream): void {
    this.applyMuted(stream);
    this.activeId.value = stream.getAudioTracks()[0]?.getSettings().deviceId ?? null;
    if (this.options.measureLevel ?? true) {
      this.stopLevel = followAudioLevel(stream, (level) => (this.loudness.value = level));
    }
    void refreshMediaDevices(); // now with names
  }
  protected override onStopped(): void {
    this.stopLevel?.();
    this.stopLevel = null;
    this.loudness.value = 0;
    this.activeId.value = null;
  }
  protected override onEnded(): void {
    this.failure.value = deviceError("not-found", this.subject);
  }
}
export type { MicrophoneState };

export const rememberMicrophone = (options: MicrophoneOptions = {}): MicrophoneState =>
  rememberDeviceState(() => new MicrophoneState(options));
