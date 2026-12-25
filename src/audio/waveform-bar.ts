import { remember } from "../runtime/remember.ts";
import { mutableStateOf } from "../runtime/state.ts";
import { animatedStyle } from "../animation/animated-style.ts";
import { Modifier, type ModifierChain } from "../style/modifier.ts";
import { Colors } from "../style/theme.ts";
import { Element, type WithModifier } from "../ui/element.ts";
import { formatMediaTime } from "../video/playback/media-time.ts";
import { rememberPositionSeconds } from "../video/playback/seek-bar.ts";
import { seekable } from "../video/playback/seekable.ts";
import type { AudioPlayerState } from "./audio-player-state.ts";

/** Units of the drawing. It is stretched to the size on the page, while the lines keep their thickness. */
const [STEP, HEIGHT] = [4, 32];
const outline = (peaks: readonly number[]): string => peaks.map((peak, i) => {
  // Silence stays visible as a dot.
  const length = Math.max(1, Math.min(1, Math.max(0, peak)) * (HEIGHT - 4));
  return `M${i * STEP + STEP / 2} ${Math.round((HEIGHT - length) * 5) / 10}v${Math.round(length * 10) / 10}`;
}).join("");

const Bars = (d: string, width: number, color: string, modifier?: ModifierChain): void => {
  Element("svg", {
    modifier: Modifier.color(color).css({ position: "absolute", inset: "0" }).fillMaxSize().then(modifier),
    attrs: { viewBox: `0 0 ${width} ${HEIGHT}`, preserveAspectRatio: "none", fill: "none", "aria-hidden": "true" },
  }, () => Element("path", { attrs: { d, stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "vector-effect": "non-scaling-stroke" } }));
};

export interface WaveformProps extends WithModifier {
  /** 0..1 per bar, from computeWaveform() or a recording. */
  peaks: readonly number[];
  /** Default: Colors.primary */
  color?: string;
}
/** Only the picture, for example of a recording that is still going on. */
export const Waveform = (p: WaveformProps): void => {
  Element("div", { modifier: Modifier.css({ position: "relative", "flex-grow": "1", "min-width": "0" }).height(32).then(p.modifier) }, () => {
    Bars(outline(p.peaks), Math.max(1, p.peaks.length) * STEP, p.color ?? Colors.primary);
  });
};

export interface WaveformBarProps extends WaveformProps {
  player: AudioPlayerState;
  /** Used until the file itself tells how long it is. */
  durationMs?: number | null;
  label: string;
  /** "1:05 of 3:20" in the language of the page. */
  positionText: (position: string, duration: string) => string;
  /** The part that still has to come. Default: Colors.outline */
  restColor?: string;
}
/** A seek bar that shows how loud the audio is. Works with a pointer and with the keyboard. */
export const WaveformBar = (p: WaveformBarProps): void => {
  const { player, peaks } = p;
  const durationMs = player.durationMs ?? p.durationMs ?? null;
  const scrub = remember(() => mutableStateOf<number | null>(null));
  const positionMs = rememberPositionSeconds(player) * 1000;
  const rest = () => (durationMs ? Math.max(0, 1 - (scrub.value ?? player.smoothPositionMs) / durationMs) : 1);
  const [d, width] = [outline(peaks), Math.max(1, peaks.length) * STEP];

  Element("div", {
    modifier: Modifier.css({ display: "flex", "align-items": "center", "flex-grow": "1", "min-width": "0" }).height(44).then(p.modifier).then(seekable({
      durationMs, positionMs, label: p.label, valueText: p.positionText(formatMediaTime(positionMs), formatMediaTime(durationMs)),
      onSeek: player.seekTo, onScrub: (v) => (scrub.value = v),
    })),
  }, () => {
    Element("div", { modifier: Modifier.css({ position: "relative", flex: "1" }).height(32) }, () => {
      Bars(d, width, p.restColor ?? Colors.outline);
      Bars(d, width, p.color ?? Colors.primary, animatedStyle(() => ({ "clip-path": `inset(0 ${rest() * 100}% 0 0)` })));
    });
  });
};
