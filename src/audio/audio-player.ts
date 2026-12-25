import { keepFocusInside } from "../style/modifier/keep-focus.ts";
import { key } from "../runtime/composer.ts";
import { DisposableEffect } from "../runtime/effects.ts";
import { remember } from "../runtime/remember.ts";
import { mutableStateOf } from "../runtime/state.ts";
import { Modifier } from "../style/modifier.ts";
import { Colors, Shapes, Typography } from "../style/theme.ts";
import { Element, type WithModifier } from "../ui/element.ts";
import { Text } from "../ui/text/text.ts";
import { MediaButton } from "../video/playback/media-button.ts";
import { MediaIcons } from "../video/playback/media-icons.ts";
import { MediaSessionControls, type MediaInfo } from "../video/playback/media-session.ts";
import { formatMediaTime } from "../video/playback/media-time.ts";
import { usePlayerCss } from "../video/playback/player-css.ts";
import { rememberPositionSeconds, SeekBar } from "../video/playback/seek-bar.ts";
import { DEFAULT_SPEEDS, SpeedMenu, speedText } from "../video/playback/speed-menu.ts";
import { VolumeControl } from "../video/playback/volume-control.ts";
import { rememberAudioPlayerState, type AudioPlayerState } from "./audio-player-state.ts";
import { AudioPlayerDefaults, type AudioPlayerLabels } from "./labels.ts";
import type { PlaylistState } from "./playlist-state.ts";
import { WaveformBar } from "./waveform-bar.ts";

export interface AudioPlayerProps extends WithModifier {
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
}

/**
 * Plays a voice message, a song, or a playlist. The exported HTML has a plain <audio controls>.
 *
 *   AudioPlayer({ variant: "compact", src, durationMs, waveform, contentDescription: "Voice message" });
 */
export const AudioPlayer = (p: AudioPlayerProps): void => {
  const own = rememberAudioPlayerState();
  const player = p.player ?? own;
  const labels = { ...AudioPlayerDefaults.labels, ...p.labels };
  const isCompact = p.variant === "compact";
  const isOnPage = remember(() => mutableStateOf(false));
  DisposableEffect(true, () => { isOnPage.value = true; });
  usePlayerCss();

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
      .attrs({ "data-k-media-player": "", role: "group", "aria-label": p.contentDescription }).then(keepFocusInside()).then(p.modifier),
  }, () => {
    AudioSurface({ player, item, controls: !isOnPage.value, label: p.contentDescription, loop: p.loop, preload: p.preload });
    if (!isOnPage.value) return;
    if (player.error) return AudioError({ player, labels, item });
    if (isCompact) CompactControls({ player, labels, item, speeds: p.speeds ?? COMPACT_SPEEDS });
    else FullControls({ player, labels, item, playlist, onPrevious: previous, speeds: p.speeds ?? DEFAULT_SPEEDS });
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

const PlayButton = ({ player, labels, size }: { player: AudioPlayerState; labels: AudioPlayerLabels; size: number }): void => {
  const { isPlaying, hasEnded, isLoading } = player;
  MediaButton({
    label: isPlaying ? labels.pause : hasEnded ? labels.replay : labels.play, onClick: player.togglePlaying,
    modifier: Modifier.size(size).css({ "background-color": Colors.primary }).color(Colors.onPrimary).focus((m) => m.css({ "outline-color": Colors.primary, "outline-offset": "2px" }))
      .hover((m) => m.css({ "background-color": Colors.primary, filter: "brightness(1.1)" })),
  }, () => {
    Element("span", { modifier: Modifier.css({ display: "inline-flex" }), attrs: { "data-k-motion": isLoading ? "pulse" : undefined } }, () =>
      (isPlaying ? MediaIcons.pause() : MediaIcons.play()));
  });
};

const Progress = ({ player, labels, item }: PartProps): void => {
  const shared = { player, durationMs: item.durationMs, label: labels.seek, positionText: labels.position };
  if (item.waveform?.length) WaveformBar({ ...shared, peaks: item.waveform });
  else SeekBar({ ...shared, modifier: Modifier.margin({ horizontal: 8 }) });
};

const Time = (millis: number | null): void => {
  Text(formatMediaTime(millis), {
    style: Typography.labelSmall, color: Colors.muted, modifier: Modifier.css({ "font-variant-numeric": "tabular-nums", "flex-shrink": "0" }),
  });
};

const CompactControls = (p: PartProps & { speeds: readonly number[] }): void => {
  const { player, labels, item, speeds } = p;
  const { rate } = player;
  const positionMs = rememberPositionSeconds(player) * 1000;
  const isStarted = positionMs > 0 || player.isPlaying;
  Element("div", { modifier: Modifier.css({ display: "flex", "align-items": "center", gap: "8px" }) }, () => {
    PlayButton({ player, labels, size: 44 });
    Progress({ player, labels, item });
    // How long it is before playing, and how far it is after that: one number is enough in a bubble.
    Time(isStarted ? positionMs : player.durationMs ?? item.durationMs);
    if (speeds.length > 1) {
      const next = speeds[(speeds.indexOf(rate) + 1) % speeds.length];
      Element("div", { attrs: { "data-k-media-tight": "" } }, () => {
        MediaButton({ label: `${labels.speed}: ${speedText(rate)}`, onClick: () => player.setRate(next) }, () =>
          Text(speedText(rate), { style: Typography.labelSmall, fontWeight: 600 }));
      });
    }
  });
};

const FullControls = (p: PartProps & { playlist?: PlaylistState; onPrevious: () => void; speeds: readonly number[] }): void => {
  const { player, labels, item, playlist, speeds } = p;
  const { info } = item;
  if (info) {
    Element("div", { modifier: Modifier.css({ display: "flex", "align-items": "center", gap: "12px" }).padding({ bottom: 8 }) }, () => {
      const artwork = info.artwork?.[0];
      if (artwork) {
        Element("img", { modifier: Modifier.size(56).borderRadius(Shapes.small).css({ "object-fit": "cover", "flex-shrink": "0" }), attrs: { src: artwork.src, alt: "" } });
      }
      Element("div", { modifier: Modifier.css({ display: "flex", "flex-direction": "column" }).weight() }, () => {
        Text(info.title, { style: Typography.titleSmall, maxLines: 1 });
        if (info.artist) Text(info.artist, { style: Typography.bodySmall, color: Colors.muted, maxLines: 1 });
      });
    });
  }
  Element("div", { modifier: Modifier.css({ display: "flex", "align-items": "center", gap: "8px" }) }, () => {
    Time(rememberPositionSeconds(player) * 1000);
    Progress({ player, labels, item });
    Time(player.durationMs ?? item.durationMs);
  });
  Element("div", { modifier: Modifier.css({ display: "flex", "align-items": "center", "justify-content": "center", gap: "4px" }) }, () => {
    if (playlist) {
      const { isShuffled, repeat } = playlist;
      MediaButton({ label: labels.shuffle, pressed: isShuffled, onClick: () => playlist.setShuffled(!isShuffled) }, MediaIcons.shuffle);
      MediaButton({ label: labels.previous, onClick: p.onPrevious }, MediaIcons.previous);
      PlayButton({ player, labels, size: 52 });
      MediaButton({ label: labels.next, enabled: playlist.hasNext, onClick: () => void playlist.next() }, MediaIcons.next);
      MediaButton({ label: labels.repeat[repeat], onClick: playlist.cycleRepeat, modifier: repeat === "off" ? undefined : Modifier.color(Colors.primary) }, () => {
        MediaIcons.repeat();
        if (repeat === "one") Text("1", { fontSize: "0.625rem", fontWeight: 700, modifier: Modifier.css({ "align-self": "flex-start" }).margin({ top: 8, left: -2 }) });
      });
    } else {
      PlayButton({ player, labels, size: 52 });
    }
    if (speeds.length) Element("div", { attrs: { "data-k-media-extra": "" } }, () => SpeedMenu({ player, speeds, label: labels.speed }));
    Element("div", { attrs: { "data-k-media-extra": "" }, modifier: Modifier.color(Colors.onSurface) }, () => {
      Element("div", { modifier: Modifier.css({ display: "flex", "align-items": "center" }) }, () => VolumeControl({ player, labels }));
    });
  });
};

const AudioError = ({ player, labels }: PartProps): void => {
  Element("div", { modifier: Modifier.css({ display: "flex", "align-items": "center", gap: "8px" }), attrs: { role: "alert" } }, () => {
    Text(labels.error, { style: Typography.bodySmall, color: Colors.error, modifier: Modifier.weight() });
    MediaButton({ label: labels.retry, onClick: () => void player.play() }, MediaIcons.replay);
  });
};
