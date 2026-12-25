import { mutableStateOf } from "../../runtime/state.ts";
import { structuralEqualityPolicy } from "../../runtime/state-policy.ts";
import { claimSound, releaseSound } from "./exclusive-sound.ts";
import { LivePosition } from "./live-position.ts";
import { errorOf, playbackError, type PlaybackError, type PlaybackErrorKind } from "./playback-error.ts";
import { savedPosition, savePosition } from "./position-memory.ts";

/** Only read when the state is created. */
export interface PlaybackOptions {
  startAtMs?: number;
  /**
   * Continue where the person stopped last time, on this device. Give a name that belongs to this one file, such as
   * its id, and wrap the player in key(id) when the file can change.
   */
  rememberPositionAs?: string;
  /** 0..1 */
  volume?: number;
  muted?: boolean;
  /** 1 is normal speed. */
  rate?: number;
  /** Default: true. Starting with sound pauses the other player that has sound. */
  exclusiveSound?: boolean;
}

/** HTMLMediaElement.HAVE_METADATA and HAVE_FUTURE_DATA, which test browsers lack. */
const [HAVE_METADATA, HAVE_FUTURE_DATA] = [1, 3];
const EVENTS = [
  "loadstart", "loadedmetadata", "loadeddata", "durationchange", "canplay", "canplaythrough", "progress", "emptied", "stalled", "waiting",
  "play", "playing", "pause", "ended", "seeking", "seeked", "timeupdate", "volumechange", "ratechange",
];
const SAVE_EVERY_MILLIS = 5000;
/** Smaller steps are left to smoothPositionMs. */
const POSITION_STEP_MILLIS = 200;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * Playback of one <audio> or <video>, as state. Before it is on the page everything has a neutral value, so the
 * first composition is the same as in the exported HTML.
 */
export class PlaybackState {
  private readonly playing = mutableStateOf(false);
  private readonly loading = mutableStateOf(false);
  private readonly ended = mutableStateOf(false);
  private readonly position: { value: number };
  private readonly length = mutableStateOf<{ durationMs: number | null; isLive: boolean }>({ durationMs: null, isLive: false }, structuralEqualityPolicy());
  private readonly buffered = mutableStateOf(0);
  private readonly loudness: { value: number };
  private readonly silent: { value: boolean };
  private readonly speed: { value: number };
  private readonly volumeWorks = mutableStateOf(true);
  private readonly failure = mutableStateOf<PlaybackError | null>(null);
  private readonly attempts = mutableStateOf(0);
  private readonly jumpCount = mutableStateOf(0);
  private readonly live = new LivePosition(() => this.currentMs(), () => this.playing.value);

  protected media: HTMLMediaElement | null = null;
  /** play() was asked for and nothing has stopped it since. Survives a change of file. */
  private wanted = false;
  /** Where to go once the browser knows the file. */
  private pendingSeek: number | null;
  private hasSource = false;
  private lastSave = 0;

  constructor(private readonly options: PlaybackOptions = {}) {
    this.pendingSeek = options.startAtMs ?? null;
    this.position = mutableStateOf(options.startAtMs ?? 0);
    this.loudness = mutableStateOf(clamp(options.volume ?? 1, 0, 1));
    this.silent = mutableStateOf(options.muted ?? false);
    this.speed = mutableStateOf(options.rate ?? 1);
  }

  /** Also true while waiting for data; see isLoading. */
  get isPlaying(): boolean { return this.playing.value; }
  /** Wants to play, but has to wait for the network. */
  get isLoading(): boolean { return this.loading.value; }
  get hasEnded(): boolean { return this.ended.value; }
  /** Changes about four times per second while playing. */
  get positionMs(): number { return this.position.value; }
  /**
   * Changes every frame while playing. Read it in a function that runs without recomposition:
   *
   *   Modifier.graphicsLayer(() => ({ scaleX: player.smoothPositionMs / durationMs }))
   */
  get smoothPositionMs(): number { return this.live.value; }
  /** null until known, and for live streams. */
  get durationMs(): number | null { return this.length.value.durationMs; }
  /** No end is known: a live stream, or a recording that does not say how long it is. */
  get isLive(): boolean { return this.length.value.isLive; }
  /** Loaded without a gap from the current position up to here. */
  get bufferedMs(): number { return this.buffered.value; }
  get volume(): number { return this.loudness.value; }
  get isMuted(): boolean { return this.silent.value; }
  /** false on iPhone, where only the buttons of the phone change the volume. */
  get canSetVolume(): boolean { return this.volumeWorks.value; }
  get rate(): number { return this.speed.value; }
  get error(): PlaybackError | null { return this.failure.value; }

  /** @internal Changes with every retry(). */
  get attempt(): number { return this.attempts.value; }
  /** @internal Changes whenever the position moved other than by playing. */
  get jumps(): number { return this.jumpCount.value; }
  /** @internal Whether the exported HTML starts without sound. */
  get startsMuted(): boolean { return this.options.muted ?? false; }

  /**
   * Browsers only allow sound after a click or key press on the page. false when it did not start, also when the player
   * is not on the page yet; it then starts as soon as it is.
   */
  readonly play = async (): Promise<boolean> => {
    this.wanted = true;
    if (!this.media) return false;
    if (this.failure.value) this.reload();
    return this.start();
  };
  private async start(): Promise<boolean> {
    try {
      await this.media!.play();
      return true;
    } catch (e) {
      // Anything else is a pause or another file in between, or arrives as an error event as well.
      if ((e as Error | null)?.name === "NotAllowedError") this.wanted = false;
      return false;
    }
  }
  readonly pause = (): void => {
    this.wanted = false;
    this.media?.pause();
  };
  readonly togglePlaying = (): void => {
    if (this.playing.value) this.pause();
    else void this.play();
  };

  readonly seekTo = (positionMs: number): void => {
    const target = clamp(positionMs, 0, this.length.value.durationMs ?? Infinity);
    const { media } = this;
    if (media && media.readyState >= HAVE_METADATA) {
      this.pendingSeek = null;
      media.currentTime = target / 1000;
    } else {
      this.pendingSeek = target;
    }
    this.position.value = target;
    this.ended.value = false;
    this.live.changed();
  };
  readonly seekBy = (deltaMs: number): void => this.seekTo(this.currentMs() + deltaMs);

  /** 0..1. Turning it up also ends muting. */
  readonly setVolume = (volume: number): void => {
    this.loudness.value = clamp(volume, 0, 1);
    if (this.media) this.media.volume = this.loudness.value;
    if (this.loudness.value > 0 && this.silent.value) this.setMuted(false);
  };
  readonly setMuted = (muted: boolean): void => {
    this.silent.value = muted;
    if (this.media) this.media.muted = muted;
  };
  readonly toggleMuted = (): void => this.setMuted(!this.silent.value);
  readonly setRate = (rate: number): void => {
    this.speed.value = rate;
    this.applyRate();
  };
  private applyRate(): void {
    if (!this.media) return;
    // Loading a file resets the speed to the default one.
    this.media.defaultPlaybackRate = this.media.playbackRate = this.speed.value;
  }

  /** Loads again after an error, and continues from the same position. */
  readonly retry = (): void => {
    this.reload();
    if (this.wanted && this.media) void this.start();
  };
  private reload(): void {
    this.pendingSeek = this.position.value || null;
    this.failure.value = null;
    this.attempts.value++;
    this.media?.load();
  }

  /** @internal For adapters and players that notice a problem themselves. */
  readonly fail = (kind: PlaybackErrorKind, cause?: unknown): void => {
    this.failure.value = playbackError(kind, cause);
    this.loading.value = false;
  };

  /** @internal An adapter takes over from the browser, which has just reported that it cannot play this. */
  readonly clearError = (): void => {
    this.failure.value = null;
  };

  /** @internal Called once the element is on the page. */
  connect(media: HTMLMediaElement): () => void {
    this.media = media;
    this.hasSource = false;
    // Before listening, because every change here is reported as if the person made it.
    this.volumeWorks.value = canSetVolume(media);
    if (this.loudness.value !== 1) media.volume = this.loudness.value;
    if (this.silent.value) media.muted = true;
    if (this.speed.value !== 1) this.applyRate();
    const controller = new AbortController();
    const { signal } = controller;
    for (const type of EVENTS) media.addEventListener(type, () => this.onEvent(type), { signal });
    // Errors of <source> do not bubble, but they can be caught on the way down.
    media.addEventListener("error", (e) => this.onError(e.target as Element), { signal, capture: true });
    window.addEventListener("pagehide", () => this.save(), { signal });

    const { rememberPositionAs } = this.options;
    // The person may already have started the browser's own controls of the exported page.
    if (media.currentTime > 0) this.pendingSeek = null;
    else if (rememberPositionAs) this.pendingSeek = savedPosition(rememberPositionAs) ?? this.pendingSeek;
    // An error from before the page came to life has no event anymore.
    if (media.error) this.failure.value = errorOf(media);
    this.sync();
    if (this.wanted) void this.start();

    return () => {
      this.save();
      controller.abort();
      media.pause();
      releaseSound(this);
      this.media = null;
      this.playing.value = this.loading.value = false;
    };
  }

  /** @internal Called for the first file, and again whenever the file changes. `mustLoad` when no src attribute changed. */
  openSource(mustLoad: boolean): void {
    if (!this.hasSource) {
      this.hasSource = true;
      return;
    }
    this.pendingSeek = null;
    this.failure.value = null;
    this.ended.value = false;
    this.position.value = 0;
    this.buffered.value = 0;
    if (mustLoad) this.media?.load();
    this.sync();
    this.live.changed();
    if (this.wanted && this.media) void this.start();
  }
  /** @internal The next file starts by itself, as in a playlist. */
  continueWithNext(): void {
    this.wanted = true;
  }

  private currentMs(): number {
    return this.pendingSeek ?? (this.media ? this.media.currentTime * 1000 : this.position.value);
  }

  protected onEvent(type: string): void {
    const media = this.media!;
    if (type === "play") this.wanted = true;
    if (type === "pause") this.wanted = false;
    if (type === "loadedmetadata" && this.speed.value !== media.playbackRate) this.applyRate();
    if (type === "canplay" && this.wanted && media.paused && !this.failure.value) void this.start();
    this.sync();
    if (type === "play" || type === "seeking" || type === "seeked" || type === "loadedmetadata") this.live.changed();
    if (type === "seeked") this.jumpCount.value++;
    if (type === "pause" || (type === "timeupdate" && Date.now() - this.lastSave > SAVE_EVERY_MILLIS)) this.save();
  }

  private onError(target: Element): void {
    const media = this.media!;
    if (target.localName === "track") return; // captions that do not load are no reason to stop
    // The browser goes on to the next <source>, so only the last one counts.
    if (target.localName === "source" && target !== [...media.querySelectorAll("source")].at(-1)) return;
    // Loading something else in the meantime clears the error.
    if (target === media && !media.error) return;
    this.failure.value = errorOf(media);
    this.sync();
  }

  /** The element is always right; events only tell when to look. */
  protected sync(): void {
    const media = this.media!;
    const { pendingSeek } = this;
    if (pendingSeek !== null && media.readyState >= HAVE_METADATA) {
      this.pendingSeek = null;
      media.currentTime = pendingSeek / 1000;
      this.position.value = pendingSeek;
    }
    const isPlaying = !media.paused && !media.ended && !this.failure.value;
    this.playing.value = isPlaying;
    this.loading.value = isPlaying && media.readyState < HAVE_FUTURE_DATA;
    this.ended.value = media.ended;
    const { duration } = media;
    this.length.value = { durationMs: Number.isFinite(duration) && duration > 0 ? duration * 1000 : null, isLive: duration === Infinity };
    const now = this.currentMs();
    if (!isPlaying || Math.abs(now - this.position.value) >= POSITION_STEP_MILLIS) this.position.value = now;
    this.buffered.value = bufferedUntil(media, now);
    this.loudness.value = media.volume;
    this.silent.value = media.muted;
    if (isPlaying && !media.muted && media.volume > 0) {
      if (this.options.exclusiveSound ?? true) claimSound(this);
    } else {
      releaseSound(this);
    }
  }

  private save(): void {
    const { rememberPositionAs: name } = this.options;
    if (!name || !this.media || this.pendingSeek !== null) return;
    this.lastSave = Date.now();
    savePosition(name, this.media.ended ? 0 : this.currentMs(), this.length.value.durationMs);
  }
}

const bufferedUntil = ({ buffered }: HTMLMediaElement, positionMs: number): number => {
  const at = positionMs / 1000;
  for (let i = 0; i < (buffered?.length ?? 0); i++) {
    // A little slack: after seeking, the position can be just before the first loaded picture.
    if (buffered.start(i) <= at + 0.5 && at <= buffered.end(i)) return buffered.end(i) * 1000;
  }
  return 0;
};

/** iPhones ignore the property without an error. */
const canSetVolume = (media: HTMLMediaElement): boolean => {
  const before = media.volume;
  const other = before > 0.5 ? before - 0.25 : before + 0.25;
  media.volume = other;
  const works = media.volume === other;
  media.volume = before;
  return works;
};
