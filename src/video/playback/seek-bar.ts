import type { Content } from "../../runtime/composer.ts";
import { remember } from "../../runtime/remember.ts";
import { derivedStateOf, mutableStateOf } from "../../runtime/state.ts";
import { forcedShape } from "../../style/forced-colors.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Colors, Shapes } from "../../style/theme.ts";
import { Element, type WithModifier } from "../../ui/element.ts";
import { formatMediaTime } from "./media-time.ts";
import type { PlaybackState } from "./playback-state.ts";
import { seekable } from "./seekable.ts";

export interface SeekBarColors {
  track: string;
  buffered: string;
  fill: string;
}
const ON_SURFACE: SeekBarColors = { track: Colors.outline, buffered: Colors.muted, fill: Colors.primary };

export interface SeekBarProps extends WithModifier {
  player: PlaybackState;
  /** Used until the file itself tells how long it is. */
  durationMs?: number | null;
  label: string;
  /** "1:05 of 3:20" in the language of the page. */
  positionText: (position: string, duration: string) => string;
  colors?: SeekBarColors;
  /** Shown above the bar at the time that is pointed at. */
  pointContent?: (positionMs: number) => void;
}

/** Whole seconds, so what shows them reruns once per second instead of on every report of the browser. */
export const rememberPositionSeconds = (player: PlaybackState): number =>
  remember(player, () => derivedStateOf(() => Math.floor(player.positionMs / 1000))).value;

/** Where playback is, what is loaded, and a way to go somewhere else. Used by the video and audio players. */
export const SeekBar = (p: SeekBarProps): void => {
  const { player, colors = ON_SURFACE } = p;
  const durationMs = player.durationMs ?? p.durationMs ?? null;
  const scrub = remember(() => mutableStateOf<number | null>(null));
  const point = remember(() => mutableStateOf<number | null>(null));
  const seconds = rememberPositionSeconds(player);
  const positionMs = seconds * 1000;
  const fraction = (millis: number) => (durationMs ? Math.min(1, millis / durationMs) : 0);
  const played = () => fraction(scrub.value ?? player.smoothPositionMs);

  Element("div", {
    modifier: Modifier.css({ display: "flex", "align-items": "center", position: "relative", "flex-grow": "1", "min-width": "0" })
      .height(44).then(p.modifier).then(seekable({
        durationMs, positionMs, label: p.label, valueText: p.positionText(formatMediaTime(positionMs), formatMediaTime(durationMs)),
        onSeek: player.seekTo, onScrub: (v) => (scrub.value = v), onPoint: (v) => (point.value = v),
      })),
  }, () => {
    Element("div", { modifier: Modifier.css({ position: "relative", overflow: "hidden", flex: "1" }).height(4).borderRadius(Shapes.full).background(colors.track).then(forcedShape("rest")) }, () => {
      Bar(colors.buffered, () => fraction(player.bufferedMs));
      Bar(colors.fill, played, forcedShape("fill"));
    });
    // As wide as the bar and moved as a whole, so the dot follows without layout.
    Element("div", {
      modifier: Modifier.css({ position: "absolute", inset: "0", display: "flex", "align-items": "center", "pointer-events": "none" })
        .graphicsLayer(() => ({ translationX: `${played() * 100}%` })),
    }, () => {
      Element("div", { modifier: Modifier.size(14).borderRadius(Shapes.full).background(colors.fill).then(forcedShape("fill")).css({ "margin-inline-start": "-7px", "flex-shrink": "0" }) });
    });
    if (p.pointContent && durationMs && point.value !== null) PointedTime(fraction(point.value), point.value, p.pointContent);
  });
};

const Bar = (color: string, fraction: () => number, forced?: ModifierChain): void => {
  Element("div", {
    modifier: Modifier.css({ position: "absolute", inset: "0" }).background(color).then(forced)
      // An alpha of its own keeps the empty bar from leaving a line in some browsers.
      .graphicsLayer(() => ({ scaleX: fraction(), alpha: fraction() ? 1 : 0, transformOrigin: "left" })),
  });
};

const PointedTime = (fraction: number, positionMs: number, content: (positionMs: number) => void): void => {
  const show: Content = () => content(positionMs);
  // Stays inside the bar near both ends: at 0 it starts there, at 1 it ends there.
  Element("div", {
    modifier: Modifier.css({ position: "absolute", bottom: "100%", "pointer-events": "none" })
      .style({ left: `${fraction * 100}%`, transform: `translateX(${-fraction * 100}%)` }),
    attrs: { "aria-hidden": "true" },
  }, show);
};
