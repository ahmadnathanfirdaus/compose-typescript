import { replaceInBrowser } from "../permissions/replace-browser.ts";

/** What computeWaveform() and rememberSoundEffects() find in a file. "unreadable" is a format this browser does not know. */
export const createFakeAudioDecoder = (samples: readonly number[] | "unreadable" = [0.1, 0.5, 1, 0.5]): void => {
  replaceInBrowser(globalThis, "OfflineAudioContext", class {
    decodeAudioData = async () => {
      if (samples === "unreadable") throw new DOMException("Unknown format", "EncodingError");
      const data = Float32Array.from(samples);
      return { getChannelData: () => data, duration: 1, length: data.length };
    };
  });
};

export interface FakeSoundOutput {
  /** Every sound that was started, in order. */
  readonly played: { volume: number; rate: number }[];
  readonly state: "none" | "suspended" | "running" | "closed";
}
/** Listens to rememberSoundEffects(). Replaces the AudioContext of createFakeMediaDevices(), so use one of the two. */
export const createFakeSoundOutput = (): FakeSoundOutput => {
  const played: { volume: number; rate: number }[] = [];
  let state: FakeSoundOutput["state"] = "none";
  replaceInBrowser(globalThis, "AudioContext", class {
    destination = {};
    constructor() { state = "suspended"; }
    get state() { return state; }
    resume = async () => { state = "running"; };
    close = async () => { state = "closed"; };
    createGain = () => ({ gain: { value: 1 }, connect: () => {} });
    createBufferSource = () => {
      let output: { gain: { value: number } };
      const source = {
        buffer: null, playbackRate: { value: 1 },
        connect: (node: typeof output) => (output = node),
        start: () => void played.push({ volume: output.gain.value, rate: source.playbackRate.value }),
      };
      return source;
    };
  });
  return { played, get state() { return state; } };
};
