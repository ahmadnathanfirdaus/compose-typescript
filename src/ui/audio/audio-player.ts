import { keepFocusInside, key, DisposableEffect, remember, mutableStateOf, Modifier, Element, type WithModifier } from "../../framework.ts";
import { MediaSessionControls, formatMediaTime, type MediaInfo } from "../../video/index.ts";
import { rememberAudioPlayerState, type AudioPlayerState, type PlaylistState } from "../../audio/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { fittingColors } from "../table/fitting-colors.ts";
import { raised } from "../look/relief.ts";
import { useMotionCss } from "../theme/motion-css.ts";
import { Colors, Shapes, Sizes, Typography } from "../theme/theme.ts";
import { Text } from "../text/text.ts";
import { MediaButton } from "../player/media-button.ts";
import { MediaIcons } from "../player/media-icons.ts";
import { usePlayerCss } from "../player/player-css.ts";
import { rememberPositionSeconds, SeekBar } from "../player/seek-bar.ts";
import { DEFAULT_SPEEDS, SpeedMenu, speedText } from "../player/speed-menu.ts";
import { VolumeControl } from "../player/volume-control.ts";
import { AudioPlayerDefaults, type AudioPlayerLabels } from "./labels.ts";
import { WaveformBar } from "./waveform-bar.ts";

/** `label` is the time and the name of the artist, `track` the part that still has to come, and `indicator` the part that was played. */
export type AudioPlayerColors = "container" | "content" | "label" | "track" | "indicator" | "error";
/** `button` is every small button, and `controls` the row they are in. */
export type AudioPlayerParts = "button" | "playButton" | "seekBar" | "time" | "controls" | "artwork" | "title" | "text";
/** It has no plate of its own, because it often lies on a card or in a chat bubble: give it `colors.container` and `contentPadding`. */
export interface AudioPlayerLook extends Look<AudioPlayerColors, AudioPlayerParts> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { audioPlayer: AudioPlayerLook }
}

export interface AudioPlayerProps extends WithModifier, AudioPlayerLook {
  src?: string;
  /** Several formats, best first. */
  sources?: readonly { src: string; type?: string }[];
  /** Instead of src: plays one track after the other. */
  playlist?: PlaylistState;
  /** Leave it out when nothing else has to control the audio. */
  player?: AudioPlayerState;
  /** The name of the player for screen readers, e.g. "Voice message from Sari". */
  contentDescription: string;
  /** Default: "full". "compact" is one row, for chat bubbles. */
  variant?: "compact" | "full";
  /** Shown until the file itself tells its length. Then nothing has to be loaded before playing. */
  durationMs?: number | null;
  /** From computeWaveform(). Replaces the plain seek bar. */
  waveform?: readonly number[];
  /** Default: "none" when durationMs is given, otherwise "metadata". */
  preload?: "none" | "metadata" | "auto";
  loop?: boolean;
  /** Default for compact: 1, 1.5, and 2. An empty list hides the choice. */
  speeds?: readonly number[];
  /** For the lock screen and media keys. Filled in by itself with a playlist. */
  mediaInfo?: MediaInfo;
  labels?: Partial<AudioPlayerLabels>;
}

/** What is playing now, from a playlist or from the props. */
interface Item {
  sources: readonly { src: string; type?: string }[];
  durationMs: number | null;
  waveform?: readonly number[];
  info?: MediaInfo;
}
const itemOf = (p: AudioPlayerProps): Item => {
  const track = p.playlist?.current;
  if (!track) return { sources: p.sources ?? (p.src ? [{ src: p.src }] : []), durationMs: p.durationMs ?? null, waveform: p.waveform, info: p.mediaInfo };
  const { src, title, artist, album, artwork, durationMs = null, waveform } = track;
  return { sources: [{ src }], durationMs, waveform, info: { title, artist, album, artwork: artwork ? [{ src: artwork }] : undefined } };
};

const COMPACT_SPEEDS: readonly number[] = [1, 1.5, 2];
/** Pressing "previous" later than this goes to the start of the track first, as on every music player. */
const RESTART_AFTER_MILLIS = 3000;

interface PartProps {
  player: AudioPlayerState;
  labels: AudioPlayerLabels;
  item: Item;
  look: AudioPlayerLook;
}

/**
 * Plays a voice message, a song, or a playlist. The exported HTML has a plain <audio controls>.
 *
 *   AudioPlayer({ variant: "compact", src, durationMs, waveform, contentDescription: "Voice message" });
 */
export const AudioPlayer = (props: AudioPlayerProps): void => {
  const p: AudioPlayerProps = { ...props, ...lookFor("audioPlayer", props) };
  const look: AudioPlayerLook = { colors: fittingColors(p.colors), parts: p.parts };
  const own = rememberAudioPlayerState();
  const player = p.player ?? own;
  const labels = { ...AudioPlayerDefaults.labels, ...p.labels };
  const isCompact = p.variant === "compact";
  const isOnPage = remember(() => mutableStateOf(false));
  DisposableEffect(true, () => { isOnPage.value = true; });
  usePlayerCss();
  useMotionCss();

  const { playlist } = p;
  const item = itemOf(p);
  const previous = () => {
    if (player.positionMs > RESTART_AFTER_MILLIS || !playlist?.previous()) player.seekTo(0);
  };
  DisposableEffect(player.hasEnded, () => {
    if (!player.hasEnded || !playlist) return;
    if (playlist.repeat === "one" || (playlist.repeat === "all" && !playlist.hasNext)) {
      player.seekTo(0);
      void player.play();
    } else if (playlist.next()) {
      player.continueWithNext();
    }
  });

  Element("div", {
    modifier: Modifier.fillMaxWidth()
      // As high as the controls of the browser that are here first, so nothing jumps.
      .css({ display: "flex", "flex-direction": "column", "justify-content": "center" }).heightIn({ min: isCompact ? 54 : 96 })
      // The width decides which buttons fit, so it cannot follow from the content: a bubble needs a lower limit.
      .widthIn({ min: isCompact ? 200 : 260 })
      .attrs({ "data-k-media-player": "", role: "group", "aria-label": p.contentDescription }).then(keepFocusInside())
      .css({ ...(p.colors?.container && { background: p.colors.container }), ...(look.colors?.content && { color: look.colors.content }) })
      .overrideWith(lookModifier({ shape: p.shape ?? (p.colors?.container && Shapes.medium), textStyle: p.textStyle, contentPadding: p.contentPadding })).overrideWith(p.modifier),
  }, () => {
    AudioSurface({ player, item, controls: !isOnPage.value, label: p.contentDescription, loop: p.loop, preload: p.preload });
    if (!isOnPage.value) return;
    if (player.error) return AudioError({ player, labels, item, look });
    if (isCompact) CompactControls({ player, labels, item, look, speeds: p.speeds ?? COMPACT_SPEEDS });
    else FullControls({ player, labels, item, look, playlist, onPrevious: previous, speeds: p.speeds ?? DEFAULT_SPEEDS });
  });
  if (item.info) {
    MediaSessionControls({ player, info: item.info, onNext: playlist?.hasNext ? () => void playlist.next() : undefined, onPrevious: playlist ? previous : undefined });
  }
};

const AudioSurface = (p: { player: AudioPlayerState; item: Item; controls: boolean; label: string; loop?: boolean; preload?: "none" | "metadata" | "auto" }): void => {
  const { player, item: { sources, durationMs } } = p;
  Element("audio", {
    modifier: Modifier.fillMaxWidth()
      .attach({ name: "playback", key: player, value: null, setup: (el) => player.connect(el as HTMLAudioElement) })
      .attach({ name: "playback-source", key: sources.map((s) => s.src).join("\n"), value: null, setup: () => player.openSource(sources.length > 1) }),
    attrs: {
      src: sources.length === 1 ? sources[0].src : undefined, controls: p.controls, loop: p.loop, muted: player.startsMuted || undefined,
      preload: p.preload ?? (durationMs === null ? "metadata" : "none"), "aria-label": p.label,
    },
  }, () => {
    if (sources.length > 1) for (const s of sources) key(s.src, () => Element("source", { attrs: { src: s.src, type: s.type } }));
  });
};

const playKey = raised({ color: Colors.primary, contentColor: Colors.onPrimary, edge: Colors.primaryEdge });
const PlayButton = ({ player, labels, look, width }: Omit<PartProps, "item"> & { width: string }): void => {
  const { isPlaying, hasEnded, isLoading } = player;
  MediaButton({
    label: isPlaying ? labels.pause : hasEnded ? labels.replay : labels.play, onClick: player.togglePlaying,
    modifier: playKey.width(width).height(Sizes.row).overrideWith(look.parts?.playButton),
  }, () => {
    Element("span", { modifier: Modifier.css({ display: "inline-flex" }), attrs: { "data-k-motion": isLoading ? "pulse" : undefined } }, () =>
      (isPlaying ? MediaIcons.pause() : MediaIcons.play()));
  });
};

const Progress = ({ player, labels, item, look: { colors = {}, parts } }: PartProps): void => {
  const { track, indicator } = colors;
  const shared = { player, durationMs: item.durationMs, label: labels.seek, positionText: labels.position };
  if (item.waveform?.length) WaveformBar({ ...shared, peaks: item.waveform, color: indicator, restColor: track, modifier: parts?.seekBar });
  else SeekBar({ ...shared, colors: { ...(track && { track }), ...(indicator && { fill: indicator }) }, modifier: Modifier.margin({ horizontal: 10 }).overrideWith(parts?.seekBar) });
};

const Time = (millis: number | null, { colors, parts }: AudioPlayerLook): void => {
  Text(formatMediaTime(millis), {
    style: Typography.labelSmall, color: colors?.label ?? Colors.muted, modifier: Modifier.css({ "font-variant-numeric": "tabular-nums", "flex-shrink": "0" }).overrideWith(parts?.time),
  });
};

const CompactControls = (p: PartProps & { speeds: readonly number[] }): void => {
  const { player, labels, item, speeds, look } = p;
  const { rate } = player;
  const positionMs = rememberPositionSeconds(player) * 1000;
  const isStarted = positionMs > 0 || player.isPlaying;
  Element("div", { modifier: Modifier.css({ display: "flex", "align-items": "center", gap: "8px" }).overrideWith(look.parts?.controls) }, () => {
    PlayButton({ player, labels, look, width: Sizes.row });
    Progress({ player, labels, item, look });
    // How long it is before playing, and how far it is after that: one number is enough in a bubble.
    Time(isStarted ? positionMs : player.durationMs ?? item.durationMs, look);
    if (speeds.length > 1) {
      const next = speeds[(speeds.indexOf(rate) + 1) % speeds.length];
      Element("div", { attrs: { "data-k-media-tight": "" } }, () => {
        MediaButton({ label: `${labels.speed}: ${speedText(rate)}`, onClick: () => player.setRate(next), modifier: look.parts?.button }, () =>
          Text(speedText(rate), { style: Typography.labelSmall }));
      });
    }
  });
};

const FullControls = (p: PartProps & { playlist?: PlaylistState; onPrevious: () => void; speeds: readonly number[] }): void => {
  const { player, labels, item, playlist, speeds, look } = p;
  const { colors = {}, parts = {} } = look;
  const { button } = parts;
  const { info } = item;
  if (info) {
    Element("div", { modifier: Modifier.css({ display: "flex", "align-items": "center", gap: "12px" }).padding({ bottom: 8 }) }, () => {
      const artwork = info.artwork?.[0];
      if (artwork) {
        Element("img", { modifier: Modifier.size(56).borderRadius(Shapes.small).css({ "object-fit": "cover", "flex-shrink": "0" }).overrideWith(parts.artwork), attrs: { src: artwork.src, alt: "" } });
      }
      Element("div", { modifier: Modifier.css({ display: "flex", "flex-direction": "column" }).weight() }, () => {
        Text(info.title, { style: Typography.titleSmall, maxLines: 1, modifier: parts.title });
        if (info.artist) Text(info.artist, { style: Typography.bodySmall, color: colors.label ?? Colors.muted, maxLines: 1, modifier: parts.text });
      });
    });
  }
  Element("div", { modifier: Modifier.css({ display: "flex", "align-items": "center", gap: "8px" }) }, () => {
    Time(rememberPositionSeconds(player) * 1000, look);
    Progress({ player, labels, item, look });
    Time(player.durationMs ?? item.durationMs, look);
  });
  Element("div", { modifier: Modifier.css({ display: "flex", "align-items": "center", "justify-content": "center", gap: "4px" }).overrideWith(parts.controls) }, () => {
    if (playlist) {
      const { isShuffled, repeat } = playlist;
      MediaButton({ label: labels.shuffle, pressed: isShuffled, onClick: () => playlist.setShuffled(!isShuffled), modifier: button }, MediaIcons.shuffle);
      MediaButton({ label: labels.previous, onClick: p.onPrevious, modifier: button }, MediaIcons.previous);
      PlayButton({ player, labels, look, width: "64px" });
      MediaButton({ label: labels.next, enabled: playlist.hasNext, onClick: () => void playlist.next(), modifier: button }, MediaIcons.next);
      MediaButton({ label: labels.repeat[repeat], onClick: playlist.cycleRepeat, isOn: repeat !== "off", modifier: button }, () => (repeat === "one" ? MediaIcons.repeatOne() : MediaIcons.repeat()));
    } else {
      PlayButton({ player, labels, look, width: "64px" });
    }
    if (speeds.length) Element("div", { attrs: { "data-k-media-extra": "" } }, () => SpeedMenu({ player, speeds, label: labels.speed, button }));
    Element("div", { attrs: { "data-k-media-extra": "" } }, () => {
      Element("div", { modifier: Modifier.css({ display: "flex", "align-items": "center" }) }, () => VolumeControl({ player, labels, button, look: { colors: { track: colors.track, indicator: colors.indicator } } }));
    });
  });
};

const AudioError = ({ player, labels, look: { colors, parts } }: PartProps): void => {
  Element("div", { modifier: Modifier.css({ display: "flex", "align-items": "center", gap: "8px" }), attrs: { role: "alert" } }, () => {
    Text(labels.error, { style: Typography.bodySmall, color: colors?.error ?? Colors.error, modifier: Modifier.weight() });
    MediaButton({ label: labels.retry, onClick: () => void player.play(), modifier: parts?.button }, MediaIcons.replay);
  });
};
