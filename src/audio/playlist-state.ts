import { DisposableEffect } from "../runtime/effects.ts";
import { remember } from "../runtime/remember.ts";
import { mutableStateOf } from "../runtime/state.ts";

export interface AudioTrack {
  /** Different for every track. */
  id: string | number;
  src: string;
  title: string;
  artist?: string;
  album?: string;
  /** Address of a square picture. */
  artwork?: string;
  /** Shown before the file is loaded. */
  durationMs?: number | null;
  waveform?: readonly number[];
}
/** "one" plays the same track again and again. */
export type RepeatMode = "off" | "all" | "one";

export interface PlaylistOptions {
  startIndex?: number;
  /** Default: "off" */
  repeat?: RepeatMode;
}

const shuffled = (ids: AudioTrack["id"][]): AudioTrack["id"][] => {
  const out = [...ids];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

class PlaylistState {
  private readonly list: { value: readonly AudioTrack[] };
  private readonly currentId: { value: AudioTrack["id"] | null };
  private readonly repeatMode: { value: RepeatMode };
  /** Ids in playing order while shuffling, or null. */
  private readonly order = mutableStateOf<AudioTrack["id"][] | null>(null);

  constructor(tracks: readonly AudioTrack[], { startIndex = 0, repeat = "off" }: PlaylistOptions) {
    this.list = mutableStateOf(tracks);
    this.currentId = mutableStateOf(tracks[startIndex]?.id ?? null);
    this.repeatMode = mutableStateOf(repeat);
  }

  get tracks(): readonly AudioTrack[] { return this.list.value; }
  /** null only for an empty list. */
  get current(): AudioTrack | null { return this.tracks.find((t) => t.id === this.currentId.value) ?? null; }
  get repeat(): RepeatMode { return this.repeatMode.value; }
  get isShuffled(): boolean { return this.order.value !== null; }
  get hasNext(): boolean { return this.neighbor(1) !== null; }
  get hasPrevious(): boolean { return this.neighbor(-1) !== null; }

  private neighbor(step: 1 | -1): AudioTrack["id"] | null {
    const ids = this.order.value ?? this.tracks.map((t) => t.id);
    const at = ids.indexOf(this.currentId.value!) + step;
    if (at >= 0 && at < ids.length) return ids[at];
    return this.repeat === "all" && ids.length > 1 ? ids.at(at % ids.length)! : null;
  }
  private go(id: AudioTrack["id"] | null): boolean {
    if (id === null) return false;
    this.currentId.value = id;
    return true;
  }

  /** Changes the track; a playing player goes on playing. Call play() of the player as well to start a paused one. */
  readonly select = (id: AudioTrack["id"]): void => {
    if (this.tracks.some((t) => t.id === id)) this.go(id);
  };
  readonly next = (): boolean => this.go(this.neighbor(1));
  readonly previous = (): boolean => this.go(this.neighbor(-1));
  readonly setRepeat = (mode: RepeatMode): void => { this.repeatMode.value = mode; };
  /** off, all, one, and off again. */
  readonly cycleRepeat = (): void =>
    this.setRepeat(({ off: "all", all: "one", one: "off" } as const)[this.repeatMode.value]);
  /** The current track stays; the others follow in a new order. */
  readonly setShuffled = (on: boolean): void => {
    const current = this.currentId.value;
    const others = this.tracks.map((t) => t.id).filter((id) => id !== current);
    this.order.value = on ? [...(current === null ? [] : [current]), ...shuffled(others)] : null;
  };

  /** Keeps the current track when it is still there. */
  readonly setTracks = (tracks: readonly AudioTrack[]): void => {
    const oldIndex = this.tracks.findIndex((t) => t.id === this.currentId.value);
    this.list.value = tracks;
    if (!tracks.some((t) => t.id === this.currentId.value)) {
      this.currentId.value = tracks[Math.min(Math.max(0, oldIndex), tracks.length - 1)]?.id ?? null;
    }
    const { value: order } = this.order;
    if (order) {
      const ids = tracks.map((t) => t.id);
      this.order.value = [...order.filter((id) => ids.includes(id)), ...shuffled(ids.filter((id) => !order.includes(id)))];
    }
  };
}
export type { PlaylistState };

/**
 * What to play and what comes after it. Give it to AudioPlayer, which moves on by itself at the end of a track.
 * Changing `tracks` later keeps the current track.
 */
export const rememberPlaylistState = (tracks: readonly AudioTrack[], options: PlaylistOptions = {}): PlaylistState => {
  const state = remember(() => new PlaylistState(tracks, options));
  DisposableEffect(JSON.stringify(tracks), () => state.setTracks(tracks));
  return state;
};
