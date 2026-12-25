import { remember } from "../runtime/remember.ts";
import { mutableStateOf } from "../runtime/state.ts";
import { structuralEqualityPolicy } from "../runtime/state-policy.ts";
import { PlaybackState, type PlaybackOptions } from "./playback/playback-state.ts";

export interface VideoSize {
  width: number;
  height: number;
}
export interface CaptionTrack {
  /** Language code, e.g. "id". */
  language: string;
  label: string;
}

/** Safari had picture in picture before there was a standard, and iPhones still answer better to this one. */
type SafariVideo = HTMLVideoElement & {
  webkitSupportsPresentationMode?(mode: string): boolean;
  webkitSetPresentationMode?(mode: string): void;
  webkitPresentationMode?: string;
};

const isCaption = (t: TextTrack) => t.kind === "captions" || t.kind === "subtitles";
/** The text without its tags. */
const textOf = (cue: TextTrackCue): string => {
  const { text = "", getCueAsHTML } = cue as VTTCue;
  return getCueAsHTML ? getCueAsHTML.call(cue).textContent ?? "" : text.replace(/<[^>]*>/g, "");
};

class PlayerState extends PlaybackState {
  private readonly dimensions = mutableStateOf<VideoSize | null>(null, structuralEqualityPolicy());
  private readonly pip = mutableStateOf({ isSupported: false, isActive: false }, structuralEqualityPolicy());
  private readonly tracks = mutableStateOf<CaptionTrack[]>([], structuralEqualityPolicy());
  private readonly caption = mutableStateOf<string | null>(null);
  private readonly cues = mutableStateOf<string[]>([], structuralEqualityPolicy());
  /** What "captions on" goes back to. */
  private lastCaption: string | null = null;
  private browserDrawsCaptions = true;

  /** The size of the picture itself. null until known. */
  get size(): VideoSize | null { return this.dimensions.value; }

  get canUsePictureInPicture(): boolean { return this.pip.value.isSupported; }
  get isPictureInPicture(): boolean { return this.pip.value.isActive; }

  get captionTracks(): readonly CaptionTrack[] { return this.tracks.value; }
  /** Language of the captions that are on, or null. */
  get captionLanguage(): string | null { return this.caption.value; }
  /** @internal The lines to draw now. */
  get captionLines(): readonly string[] { return this.cues.value; }

  /** The element, for things not covered here. null until it is on the page. */
  get element(): HTMLVideoElement | null { return this.media as HTMLVideoElement | null; }

  readonly setCaptionLanguage = (language: string | null): void => {
    this.caption.value = language;
    if (language !== null) this.lastCaption = language;
    this.applyCaptions();
  };
  readonly toggleCaptions = (): void =>
    this.setCaptionLanguage(this.caption.value === null ? this.lastCaption ?? this.tracks.value[0]?.language ?? null : null);

  /** @internal Our own lines stay clear of the controls; the browser draws them where ours cannot be, such as its own full screen. */
  setBrowserDrawsCaptions(value: boolean): void {
    this.browserDrawsCaptions = value;
    this.applyCaptions();
  }

  private captionsOfMedia(): TextTrack[] {
    return [...(this.media?.textTracks ?? [])].filter(isCaption);
  }
  private applyCaptions(): void {
    const byBrowser = this.browserDrawsCaptions || this.pip.value.isActive;
    let isOn = false;
    for (const track of this.captionsOfMedia()) {
      const isChosen: boolean = !isOn && track.language === this.caption.value;
      isOn ||= isChosen;
      const mode = isChosen ? (byBrowser ? "showing" : "hidden") : "disabled";
      if (track.mode !== mode) track.mode = mode;
    }
    this.showCues();
  }
  private showCues(): void {
    const active = this.captionsOfMedia().find((t) => t.mode === "hidden")?.activeCues;
    this.cues.value = active ? [...active].flatMap((cue) => textOf(cue).split("\n")) : [];
  }
  /** Tracks come from <track>, and later from streams. */
  private readTracks(signal: AbortSignal): void {
    const found = this.captionsOfMedia();
    this.tracks.value = found.map((t) => ({ language: t.language, label: t.label || t.language }));
    for (const track of found) track.addEventListener("cuechange", () => this.showCues(), { signal });
    // The browser has switched on the one marked as default.
    const showing = found.find((t) => t.mode === "showing");
    if (showing && this.caption.value === null && this.lastCaption === null) this.setCaptionLanguage(showing.language);
    else this.applyCaptions();
  }

  /** The browser switches on the default track only after the page got it, and its own menu changes tracks too. */
  private followBrowser(): void {
    const showing = this.captionsOfMedia().find((t) => t.mode === "showing");
    if (this.browserDrawsCaptions) {
      this.caption.value = showing?.language ?? null;
      this.lastCaption = this.caption.value ?? this.lastCaption;
    } else if (showing && this.caption.value === null && this.lastCaption === null) {
      this.setCaptionLanguage(showing.language);
    } else if (showing && !this.pip.value.isActive) {
      this.applyCaptions();
    }
  }

  /** Only from a click or key press. */
  readonly togglePictureInPicture = async (): Promise<void> => {
    const video = this.media as SafariVideo | null;
    if (!video) return;
    try {
      if (video.webkitSetPresentationMode) {
        video.webkitSetPresentationMode(this.isPictureInPicture ? "inline" : "picture-in-picture");
      } else if (this.isPictureInPicture) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      // Refused, or the video has no picture yet. The button simply stays as it was.
    }
  };
  private readPictureInPicture(): void {
    const video = this.media as SafariVideo;
    this.pip.value = {
      isSupported: video.webkitSupportsPresentationMode?.("picture-in-picture")
        ?? Boolean(document.pictureInPictureEnabled && video.requestPictureInPicture),
      isActive: video.webkitPresentationMode === "picture-in-picture" || document.pictureInPictureElement === video,
    };
    this.applyCaptions();
  }

  /** @internal */
  override connect(media: HTMLVideoElement): () => void {
    const disconnect = super.connect(media);
    let tracks = new AbortController();
    const readTracks = () => {
      tracks.abort();
      tracks = new AbortController();
      this.readTracks(tracks.signal);
    };
    const events = new AbortController();
    const { signal } = events;
    media.textTracks?.addEventListener?.("addtrack", readTracks, { signal });
    media.textTracks?.addEventListener?.("removetrack", readTracks, { signal });
    media.textTracks?.addEventListener?.("change", () => this.followBrowser(), { signal });
    media.addEventListener("resize", () => this.sync(), { signal });
    for (const type of ["enterpictureinpicture", "leavepictureinpicture", "webkitpresentationmodechanged"]) {
      media.addEventListener(type, () => this.readPictureInPicture(), { signal });
    }
    readTracks();
    this.readPictureInPicture();
    return () => {
      if (document.pictureInPictureElement === media) void document.exitPictureInPicture().catch(() => {});
      tracks.abort();
      events.abort();
      disconnect();
      this.cues.value = [];
    };
  }

  protected override sync(): void {
    super.sync();
    const { videoWidth: width, videoHeight: height } = this.media as HTMLVideoElement;
    this.dimensions.value = width && height ? { width, height } : null;
  }
}
export type { PlayerState };

/**
 * Controls one video and tells how it is doing. Pass it to VideoPlayer or VideoSurface, one at a time.
 *
 *   const player = rememberPlayerState({ startAtMs: 30_000 });
 *   VideoPlayer({ player, src: "/film.mp4", contentDescription: "Film" });
 *   Button({ onClick: player.togglePlaying }, () => Text(player.isPlaying ? "Pause" : "Play"));
 */
export const rememberPlayerState = (options: PlaybackOptions = {}): PlayerState => remember(() => new PlayerState(options));
