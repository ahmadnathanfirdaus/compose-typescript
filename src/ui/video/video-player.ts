import {
  keepFocusInside, DisposableEffect, remember, rememberElementRef, mutableStateOf, onKeyEvent, Modifier, Element, type Content,
  type ElementRef,
} from "../../framework.ts";
import {
  AutoplayWhenVisible, MediaSessionControls, rememberPlayerState, VideoSurface,
  type AutoplayWhenVisibleProps, type MediaInfo, type PlayerState, type VideoSurfaceProps,
} from "../../video/index.ts";
import { rememberFullscreen, type FullscreenState } from "../../device/index.ts";
import { CaptionLines, CenterButton, ErrorMessage, LoadingSpinner, SkipFeedback } from "./player-overlays.ts";
import { ControlBar } from "./control-bar.ts";
import { ControlsVisibility } from "./controls-visibility.ts";
import { VideoPlayerDefaults, type VideoPlayerLabels } from "./labels.ts";
import { lookFor, lookModifier } from "../look/customize.ts";
import { useUiTheme } from "../theme/theme.ts";
import type { VideoPlayerLook } from "./look.ts";
import { BLACK, onPicture } from "../player/on-picture.ts";
import { usePlayerCss } from "../player/player-css.ts";
import { DEFAULT_SPEEDS } from "../player/speed-menu.ts";
import { startPictureGestures, type PictureGestures } from "./player-gestures.ts";
import { handleShortcut } from "./player-shortcuts.ts";
import type { SeekPreviews } from "./seek-previews.ts";

export interface VideoPlayerProps extends Omit<VideoSurfaceProps, "player" | "controls" | "contentDescription" | "ref">, VideoPlayerLook {
  /** Leave it out when nothing else has to control the video. */
  player?: PlayerState;
  /** What the video is about. The name of the player for screen readers. */
  contentDescription: string;
  /** Size of the video, so the page does not move once it loads. */
  width?: number;
  height?: number;
  /** Width divided by height, for when the size is not known or should be the same for all videos. Default: 16 / 9 */
  aspectRatio?: number;
  /** Shown until the file itself tells its length. */
  durationMs?: number | null;
  /** Default: "own". "native" gives the controls of the browser, and "none" gives no controls at all. */
  controls?: "own" | "native" | "none";
  /** Small pictures above the seek bar. */
  previews?: SeekPreviews;
  /** Playback speeds to choose from. An empty list hides the menu. */
  speeds?: readonly number[];
  /** Play without sound while in view. Pass options to change when; see AutoplayWhenVisible. */
  autoplayWhenVisible?: boolean | Omit<AutoplayWhenVisibleProps, "player">;
  /** For the lock screen and media keys. */
  mediaInfo?: MediaInfo;
  /** Covers the picture once the video is over, for example with the next one. */
  endContent?: Content;
  labels?: Partial<VideoPlayerLabels>;
}

/** The whole player where the browser can do that, and the player of the phone itself on iPhones. */
const rememberPlayerFullscreen = (root: ElementRef, video: ElementRef<HTMLVideoElement>): { screen: FullscreenState; isWhole: boolean } => {
  const whole = rememberFullscreen(root);
  const native = rememberFullscreen(video);
  return whole.isSupported ? { screen: whole, isWhole: true } : { screen: native, isWhole: false };
};

/** Android turns the screen for a wide video. Elsewhere this is refused, which is fine. */
const turnScreen = (player: PlayerState): void => {
  const { size } = player;
  const orientation = screen.orientation as (ScreenOrientation & { lock?(o: string): Promise<void> }) | undefined;
  if (size && size.width > size.height) void orientation?.lock?.("landscape").catch(() => {});
};

const SKIP_FEEDBACK_MILLIS = 650;

/**
 * A video with its own controls. The exported HTML has a plain <video controls>, so it also plays before the page has
 * come to life and without JavaScript.
 *
 *   VideoPlayer({ src: "/film.mp4", poster: "/film.jpg", width: 1920, height: 1080, contentDescription: "Our film" });
 */
export const VideoPlayer = (props: VideoPlayerProps): void => {
  const p: VideoPlayerProps = { ...props, ...lookFor("videoPlayer", props) };
  const { colors = {}, parts = {} } = p;
  useUiTheme();
  const own = rememberPlayerState();
  const player = p.player ?? own;
  const labels = { ...VideoPlayerDefaults.labels, ...p.labels };
  const [root, video] = [rememberElementRef(), rememberElementRef<HTMLVideoElement>()];
  const isOnPage = remember(() => mutableStateOf(false));
  DisposableEffect(true, () => { isOnPage.value = true; });
  const controls = p.controls ?? "own";
  const hasOwn = controls === "own" && isOnPage.value;
  const visibility = remember(() => new ControlsVisibility());
  const { screen, isWhole } = rememberPlayerFullscreen(root, video);
  const skipped = remember(() => mutableStateOf<{ deltaMs: number } | null>(null));
  const { isPlaying, error } = player;
  const isShown = !isPlaying || visibility.isAwake;
  const browserDraws = !hasOwn || (screen.isFullscreen && !isWhole);

  const toggleFullscreen = () => {
    if (screen.isFullscreen) return void screen.exit();
    void screen.open().then((opened) => opened && turnScreen(player));
  };
  const onSkip = (deltaMs: number) => { skipped.value = { deltaMs }; };

  usePlayerCss();
  DisposableEffect(player, browserDraws, () => player.setBrowserDrawsCaptions(browserDraws));
  DisposableEffect(isPlaying, visibility.wake);
  DisposableEffect(skipped.value, () => {
    if (!skipped.value) return;
    const timer = setTimeout(() => (skipped.value = null), SKIP_FEEDBACK_MILLIS);
    return () => clearTimeout(timer);
  });

  const interactive = Modifier.attrs({ role: "group", "aria-label": p.contentDescription, tabindex: -1 })
    .css({ cursor: isShown ? "auto" : "none" })
    // Before the shortcuts, which keep their keys to themselves.
    .attach({ name: "controls-visibility", key: visibility, value: null, setup: visibility.connect })
    // "Try again" is gone as soon as it is pressed.
    .then(keepFocusInside())
    .then(onKeyEvent((e) => handleShortcut(e, { player, toggleFullscreen })));
  const ratio = p.aspectRatio ?? (p.width && p.height ? p.width / p.height : 16 / 9);

  Element("div", {
    ref: root,
    modifier: Modifier.fillMaxWidth().aspectRatio(ratio).position("relative").css({ overflow: "hidden", background: colors.container ?? BLACK }).then(onPicture)
      .css(colors.content ? { color: colors.content } : {}).attr("data-k-media-player", "").then(hasOwn ? interactive : undefined)
      .overrideWith(lookModifier({ shape: p.shape, textStyle: p.textStyle })).overrideWith(p.modifier),
  }, () => {
    VideoSurface({
      player, ref: video, src: p.src, sources: p.sources, poster: p.poster, captions: p.captions, loop: p.loop, preload: p.preload,
      contentScale: p.contentScale, crossOrigin: p.crossOrigin, streamAdapter: p.streamAdapter,
      controls: controls === "native" || (controls === "own" && !hasOwn), contentDescription: hasOwn ? undefined : p.contentDescription,
    });
    if (!hasOwn) return;
    CaptionLines({ player, isRaised: isShown, line: parts.caption });
    Element("div", {
      modifier: Modifier.position("absolute").css({ inset: "0", "touch-action": "manipulation" }).attach<PictureGestures>({
        name: "picture-gestures", value: { player, visibility, isShown, toggleFullscreen, onSkip }, setup: startPictureGestures,
      }),
    });
    if (skipped.value) SkipFeedback(skipped.value.deltaMs);
    if (error) return ErrorMessage({ message: labels.error[error.kind], retry: labels.retry, onRetry: () => void player.play(), modifier: parts.error });
    if (player.hasEnded && p.endContent) Element("div", { modifier: Modifier.position("absolute").css({ inset: "0" }) }, p.endContent);
    else if (player.isLoading) LoadingSpinner(labels.loading);
    else if (!isPlaying) {
      // The button goes away with the click. Without this the focus would be lost, and the shortcuts with it.
      CenterButton({ labels, modifier: parts.playButton, hasEnded: player.hasEnded, onClick: () => { void player.play(); root.current?.focus({ preventScroll: true }); } });
    }
    ControlBar({
      player, labels, isShown, durationMs: p.durationMs, speeds: p.speeds ?? DEFAULT_SPEEDS, previews: p.previews, look: { colors, parts },
      fullscreen: screen.isSupported ? { isActive: screen.isFullscreen, toggle: toggleFullscreen } : null,
    });
  });
  if (p.autoplayWhenVisible) AutoplayWhenVisible({ player, ...(typeof p.autoplayWhenVisible === "object" && p.autoplayWhenVisible) });
  if (p.mediaInfo) MediaSessionControls({ player, info: p.mediaInfo });
};
