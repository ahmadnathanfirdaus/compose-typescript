import { replaceInBrowser } from "../../../permissions/replace-browser.ts";

export interface FakeMediaInfo {
  /** Infinity for a live stream or a recording without a length. Default: 60000 */
  durationMs?: number;
  /** Default: 1280 x 720. Use 0 for sound without a picture. */
  width?: number;
  height?: number;
}
export interface FakePlaybackOptions {
  /** What is behind an address. `file` is set for object URLs. Default: a minute of video that plays. */
  infoOf?: (src: string, file: Blob | null) => FakeMediaInfo | "unplayable";
  /** Like a browser before the first click: play() is refused unless muted. */
  blocksSound?: boolean;
  /** Types that canPlayType() knows. Default: everything but HLS. */
  canPlayType?: (type: string) => boolean;
  /** Like an iPhone, where the page cannot change the volume. */
  hasFixedVolume?: boolean;
}
export interface FakePlayback {
  /** What plays now. */
  readonly playing: HTMLMediaElement[];
  /** As if the browser loaded the file by itself. play() does this too. */
  load(element: HTMLMediaElement): Promise<void>;
  /** Lets time pass, at the speed of the element. */
  advance(element: HTMLMediaElement, millis: number): void;
  /** The network is too slow: playing waits. false goes on. */
  setStalled(element: HTMLMediaElement, stalled: boolean): void;
  /** Loaded from the start up to here. */
  setBuffered(element: HTMLMediaElement, millis: number): void;
  /** As if loading or decoding failed. */
  fail(element: HTMLMediaElement, kind: "network" | "decode" | "unsupported"): void;
  setBlocksSound(blocks: boolean): void;
}

interface Fake {
  src: string;
  paused: boolean;
  ended: boolean;
  seconds: number;
  duration: number;
  readyState: number;
  width: number;
  height: number;
  volume: number;
  muted: boolean;
  rate: number;
  buffered: number;
  error: { code: number } | null;
}
const CODES = { network: 2, decode: 3, unsupported: 4 };

/**
 * Test browsers cannot play anything. This gives <audio> and <video> a clock that the test moves:
 *
 *   const playback = createFakePlayback();
 *   await player.play();
 *   playback.advance(container.querySelector("video")!, 1500);
 *   afterEach(restoreBrowser);
 *
 * Together with createFakeMediaDevices(), create this one last.
 */
export const createFakePlayback = ({
  infoOf = () => ({}), blocksSound = false, canPlayType = (type) => !/mpegurl/i.test(type), hasFixedVolume = false,
}: FakePlaybackOptions = {}): FakePlayback => {
  const states = new WeakMap<HTMLMediaElement, Fake>();
  const known = new Set<HTMLMediaElement>();
  const files = new Map<string, Blob>();
  let blocks = blocksSound;

  const stateOf = (el: HTMLMediaElement): Fake => {
    let state = states.get(el);
    if (!state) {
      state = {
        src: "", paused: true, ended: false, seconds: 0, duration: NaN, readyState: 0, width: 0, height: 0, volume: 1,
        muted: el.hasAttribute("muted"), rate: 1, buffered: 0, error: null,
      };
      states.set(el, state);
      known.add(el);
    }
    return state;
  };
  const fire = (el: Element, ...types: string[]) => types.forEach((type) => el.dispatchEvent(new Event(type)));
  const addressOf = (el: HTMLMediaElement) => el.getAttribute("src") ?? el.querySelector("source")?.getAttribute("src") ?? "";

  const fail = (el: HTMLMediaElement, kind: keyof typeof CODES) => {
    Object.assign(stateOf(el), { error: { code: CODES[kind] }, readyState: 0 });
    fire(el, "error");
  };
  const load = async (el: HTMLMediaElement): Promise<void> => {
    const state = stateOf(el);
    const src = addressOf(el);
    Object.assign(state, { src, seconds: 0, ended: false, paused: true, readyState: 0, duration: NaN, buffered: 0, error: null, rate: el.defaultPlaybackRate });
    fire(el, "emptied");
    if (!src) return;
    await Promise.resolve();
    if (state.src !== src) return;
    const info = infoOf(src, files.get(src) ?? null);
    if (info === "unplayable") return fail(el, "unsupported");
    const { durationMs = 60_000, width = 1280, height = 720 } = info;
    Object.assign(state, { readyState: 4, duration: durationMs / 1000, width, height });
    fire(el, "loadedmetadata", "durationchange", "resize", "loadeddata", "canplay");
  };

  const accessors: Record<string, [get: (state: Fake, el: HTMLMediaElement) => unknown, set?: (state: Fake, value: any, el: HTMLMediaElement) => void]> = {
    paused: [(s) => s.paused],
    ended: [(s) => s.ended],
    error: [(s) => s.error],
    duration: [(s) => s.duration],
    seeking: [() => false],
    // A camera preview has a picture without a file.
    readyState: [(s, el) => (el.srcObject ? 4 : s.readyState)],
    videoWidth: [(s, el) => (el.srcObject ? 1280 : s.width)],
    videoHeight: [(s, el) => (el.srcObject ? 720 : s.height)],
    buffered: [(s) => ({ length: s.buffered ? 1 : 0, start: () => 0, end: () => s.buffered })],
    volume: [(s) => s.volume, (s, value, el) => {
      if (hasFixedVolume || s.volume === value) return;
      s.volume = value;
      fire(el, "volumechange");
    }],
    muted: [(s) => s.muted, (s, value, el) => {
      if (s.muted === value) return;
      s.muted = value;
      fire(el, "volumechange");
    }],
    playbackRate: [(s) => s.rate, (s, value, el) => {
      s.rate = value;
      fire(el, "ratechange");
    }],
    currentTime: [(s) => s.seconds, (s, value, el) => {
      const isSearchingEnd = s.duration === Infinity && value > 1e6;
      if (isSearchingEnd) s.duration = 5;
      s.seconds = Math.min(value, s.duration || Infinity);
      s.ended = false;
      queueMicrotask(() => fire(el, "seeking", ...(isSearchingEnd ? ["durationchange"] : []), "timeupdate", "seeked"));
    }],
  };
  const methods: Record<string, (this: HTMLMediaElement, ...args: any[]) => unknown> = {
    async play() {
      const state = stateOf(this);
      if (blocks && !state.muted) throw new DOMException("Refused", "NotAllowedError");
      if (this.srcObject) return;
      if (state.src !== addressOf(this) || (!state.readyState && !state.error)) await load(this);
      if (state.error) throw new DOMException("No source", "NotSupportedError");
      if (!state.paused) return;
      if (state.ended) Object.assign(state, { ended: false, seconds: 0 });
      state.paused = false;
      fire(this, "play", "playing");
    },
    pause() {
      const state = stateOf(this);
      if (state.paused) return;
      state.paused = true;
      fire(this, "pause");
    },
    load() { void load(this); },
    canPlayType(type: string) { return canPlayType(type) ? "maybe" : ""; },
  };
  for (const prototype of [HTMLVideoElement.prototype, HTMLAudioElement.prototype]) {
    for (const [name, [get, set]] of Object.entries(accessors)) {
      replaceInBrowser(prototype, name, null); // remembers the original
      Object.defineProperty(prototype, name, {
        configurable: true,
        get(this: HTMLMediaElement) { return get(stateOf(this), this); },
        set(this: HTMLMediaElement, value: unknown) { set?.(stateOf(this), value, this); },
      });
    }
    for (const [name, method] of Object.entries(methods)) replaceInBrowser(prototype, name, method);
  }
  let count = 0;
  replaceInBrowser(URL, "createObjectURL", (file: Blob) => {
    const url = `blob:fake/${++count}`;
    files.set(url, file);
    return url;
  });
  replaceInBrowser(URL, "revokeObjectURL", (url: string) => files.delete(url));

  return {
    get playing() { return [...known].filter((el) => !stateOf(el).paused); },
    load,
    advance: (el, millis) => {
      const state = stateOf(el);
      if (state.paused || state.readyState < 3) return;
      state.seconds += (millis / 1000) * state.rate;
      if (state.seconds < state.duration) return fire(el, "timeupdate");
      if (el.loop) {
        state.seconds %= state.duration;
        return fire(el, "seeking", "timeupdate", "seeked");
      }
      Object.assign(state, { seconds: state.duration, paused: true, ended: true });
      fire(el, "timeupdate", "pause", "ended");
    },
    setStalled: (el, stalled) => {
      stateOf(el).readyState = stalled ? 2 : 4;
      fire(el, ...(stalled ? ["waiting"] : ["canplay", "playing"]));
    },
    setBuffered: (el, millis) => {
      stateOf(el).buffered = millis / 1000;
      fire(el, "progress");
    },
    fail,
    setBlocksSound: (next) => { blocks = next; },
  };
};
