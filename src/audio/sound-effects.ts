import { DisposableEffect } from "../runtime/effects.ts";
import { remember } from "../runtime/remember.ts";
import { mutableStateOf } from "../runtime/state.ts";

/** Browsers limit how many of these a page may have, and only let them make sound after a click. */
let context: AudioContext | null = null;
let users = 0;
const UNLOCK_EVENTS = ["pointerdown", "pointerup", "keydown"];

const unlock = (): void => {
  if (typeof AudioContext === "undefined") return stopListening();
  context ??= new AudioContext();
  if (context.state === "running") return stopListening();
  // Not every one of these events counts as permission in every browser, so keep listening until it works.
  void context.resume().then(stopListening, () => {});
};
const stopListening = (): void => {
  for (const type of UNLOCK_EVENTS) document.removeEventListener(type, unlock, true);
};
const joinContext = (): (() => void) => {
  if (!users++) for (const type of UNLOCK_EVENTS) document.addEventListener(type, unlock, true);
  return () => {
    if (--users) return;
    stopListening();
    void context?.close().catch(() => {});
    context = null;
  };
};

export interface SoundEffectsOptions {
  /** 0..1. Default: 1 */
  volume?: number;
  /** Default: true. Give people a switch for this. */
  enabled?: boolean;
}
export interface PlaySoundOptions {
  /** 0..1, on top of the general volume. */
  volume?: number;
  /** 1 is normal; higher is faster and higher in tone. */
  rate?: number;
}

class SoundEffectsState<Name extends string> {
  private readonly loudness: { value: number };
  private readonly enabled: { value: boolean };
  private readonly ready = mutableStateOf(false);
  private readonly buffers = new Map<string, AudioBuffer>();

  constructor(private readonly sounds: Record<Name, string>, { volume = 1, enabled = true }: SoundEffectsOptions) {
    this.loudness = mutableStateOf(volume);
    this.enabled = mutableStateOf(enabled);
  }

  /** Every sound that could be loaded is there. */
  get isReady(): boolean { return this.ready.value; }
  get isEnabled(): boolean { return this.enabled.value; }
  get volume(): number { return this.loudness.value; }
  readonly setEnabled = (enabled: boolean): void => { this.enabled.value = enabled; };
  readonly setVolume = (volume: number): void => { this.loudness.value = Math.min(1, Math.max(0, volume)); };

  /**
   * Never throws and never waits: a sound that is not loaded, or not allowed yet, is simply not heard. So never
   * tell something with a sound alone.
   */
  readonly play = (name: Name, { volume = 1, rate = 1 }: PlaySoundOptions = {}): void => {
    const buffer = this.buffers.get(name);
    if (!this.enabled.value || !this.loudness.value || !buffer || !context) return;
    // iPhones suspend it when the app goes to the background. Waiting for it here would play the sound too late.
    if (context.state !== "running") void context.resume().catch(() => {});
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    gain.gain.value = volume * this.loudness.value;
    source.connect(gain).connect(context.destination);
    source.start();
  };

  /** @internal */
  readonly load = (): (() => void) => {
    const leave = joinContext();
    const controller = new AbortController();
    const { signal } = controller;
    const loadOne = async ([name, src]: [string, string]) => {
      try {
        const answer = await fetch(src, { signal });
        if (!answer.ok) return;
        // This kind of context may decode before the first click.
        const buffer = await new OfflineAudioContext(1, 1, 44_100).decodeAudioData(await answer.arrayBuffer());
        if (!signal.aborted) this.buffers.set(name, buffer);
      } catch {
        // Offline, or a format this browser does not know. The page works without sound.
      }
    };
    void Promise.all(Object.entries<string>(this.sounds).map(loadOne)).then(() => {
      if (!signal.aborted) this.ready.value = true;
    });
    return () => {
      controller.abort();
      leave();
      this.buffers.clear();
      this.ready.value = false;
    };
  };
}
export type { SoundEffectsState };

/**
 * Short sounds for the interface, loaded ahead so they come without delay:
 *
 *   const sounds = rememberSoundEffects({ sent: "/sounds/sent.mp3", received: "/sounds/received.mp3" });
 *   Button({ onClick: () => { send(); sounds.play("sent"); } }, () => Text("Send"));
 */
export const rememberSoundEffects = <Name extends string>(sounds: Record<Name, string>, options: SoundEffectsOptions = {}): SoundEffectsState<Name> => {
  const state = remember(JSON.stringify(sounds), () => new SoundEffectsState(sounds, options));
  DisposableEffect(state, state.load);
  return state;
};
