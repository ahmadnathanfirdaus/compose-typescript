import { remember, mutableStateOf, animatedStyle, Modifier, Element, type ModifierChain, type WithModifier } from "../../framework.ts";
import { formatMediaTime, seekable } from "../../video/index.ts";
import type { AudioPlayerState } from "../../audio/index.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { Colors, Sizes } from "../theme/theme.ts";
import { rememberPositionSeconds } from "../player/seek-bar.ts";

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
  /** Default: Colors.primaryText */
  color?: string;
}
/** Only the picture, for example of a recording that is still going on. */
export const Waveform = (p: WaveformProps): void => {
  Element("div", { modifier: Modifier.css({ position: "relative", "flex-grow": "1", "min-width": "0" }).height(32).overrideWith(p.modifier) }, () => {
    Bars(outline(p.peaks), Math.max(1, p.peaks.length) * STEP, p.color ?? Colors.primaryText);
  });
};

/** `indicator` is the part that was played, the same as `color`, and `track` the rest, the same as `restColor`. */
export interface WaveformBarLook extends Pick<Look<"indicator" | "track">, "colors"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { waveformBar: WaveformBarLook }
}

export interface WaveformBarProps extends WaveformProps, WaveformBarLook {
  player: AudioPlayerState;
  /** Used until the file itself tells how long it is. */
  durationMs?: number | null;
  label: string;
  /** "1:05 of 3:20" in the language of the page. */
  positionText: (position: string, duration: string) => string;
  /** The part that still has to come. Default: Colors.controlOutline */
  restColor?: string;
}
/** A seek bar that shows how loud the audio is. Works with a pointer and with the keyboard. */
export const WaveformBar = (p: WaveformBarProps): void => {
  const { colors = {} } = lookFor("waveformBar", p);
  const { player, peaks } = p;
  const durationMs = player.durationMs ?? p.durationMs ?? null;
  const scrub = remember(() => mutableStateOf<number | null>(null));
  const positionMs = rememberPositionSeconds(player) * 1000;
  const rest = () => (durationMs ? Math.max(0, 1 - (scrub.value ?? player.smoothPositionMs) / durationMs) : 1);
  const [d, width] = [outline(peaks), Math.max(1, peaks.length) * STEP];

  Element("div", {
    modifier: Modifier.css({ display: "flex", "align-items": "center", "flex-grow": "1", "min-width": "0" }).height(Sizes.row).overrideWith(p.modifier).then(seekable({
      durationMs, positionMs, label: p.label, valueText: p.positionText(formatMediaTime(positionMs), formatMediaTime(durationMs)),
      onSeek: player.seekTo, onScrub: (v) => (scrub.value = v),
    })),
  }, () => {
    Element("div", { modifier: Modifier.css({ position: "relative", flex: "1" }).height(32) }, () => {
      Bars(d, width, p.restColor ?? colors.track ?? Colors.controlOutline);
      Bars(d, width, p.color ?? colors.indicator ?? Colors.primaryText, animatedStyle(() => ({ "clip-path": `inset(0 ${rest() * 100}% 0 0)` })));
    });
  });
};
