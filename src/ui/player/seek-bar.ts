import { mix, remember, derivedStateOf, mutableStateOf, Modifier, Element, type Content, type ModifierChain, type WithModifier } from "../../framework.ts";
import { forcedShape } from "../../building-blocks/index.ts";
import { formatMediaTime, seekable, type PlaybackState } from "../../video/index.ts";
import { movesThumb, thumbLook, THUMB_DOWN } from "../form/thumb.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { sunken } from "../look/relief.ts";
import { asText } from "../theme/color-from-accent.ts";
import { Colors, Shapes, Sizes } from "../theme/theme.ts";

/** `fill` is the part that was played, `buffered` the part that is loaded, and `edge` the side of the thumb. */
export interface SeekBarColors {
  track?: string;
  buffered?: string;
  fill?: string;
  thumb?: string;
  edge?: string;
}
/** `shape` is that of the thumb. */
export interface SeekBarLook extends Pick<Look<keyof SeekBarColors, "track" | "fill" | "thumb">, "shape" | "colors" | "parts"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { seekBar: SeekBarLook }
}
export const SeekBarDefaults = {
  colors: { track: Colors.off, buffered: mix(Colors.onSurface, 30, "transparent"), fill: Colors.primary },
  /** For a bar on a picture, inside something with dark colors. */
  onPicture: { track: mix(Colors.onSurface, 25, "transparent"), buffered: mix(Colors.onSurface, 35, "transparent"), fill: Colors.primary },
} satisfies Record<string, SeekBarColors>;

export interface SeekBarProps extends WithModifier, SeekBarLook {
  player: PlaybackState;
  /** Used until the file itself tells how long it is. */
  durationMs?: number | null;
  label: string;
  /** "1:05 of 3:20" in the language of the page. */
  positionText: (position: string, duration: string) => string;
  /** Shown above the bar at the time that is pointed at. */
  pointContent?: (positionMs: number) => void;
}

/** Whole seconds, so what shows them reruns once per second instead of on every report of the browser. */
export const rememberPositionSeconds = (player: PlaybackState): number =>
  remember(player, () => derivedStateOf(() => Math.floor(player.positionMs / 1000))).value;

/** Where playback is, what is loaded, and a way to go somewhere else. Used by the video and audio players. */
export const SeekBar = (props: SeekBarProps): void => {
  const p: SeekBarProps = { ...props, ...lookFor("seekBar", props) };
  const { player, parts = {} } = p;
  const { track, buffered, fill, thumb, edge } = { ...SeekBarDefaults.colors, ...p.colors } as SeekBarColors;
  const line = p.colors?.fill ? asText(p.colors.fill) : Colors.primaryText;
  const durationMs = player.durationMs ?? p.durationMs ?? null;
  const scrub = remember(() => mutableStateOf<number | null>(null));
  const point = remember(() => mutableStateOf<number | null>(null));
  const seconds = rememberPositionSeconds(player);
  const positionMs = seconds * 1000;
  const fraction = (millis: number) => (durationMs ? Math.min(1, millis / durationMs) : 0);
  const played = () => fraction(scrub.value ?? player.smoothPositionMs);

  Element("div", {
    modifier: Modifier.css({ display: "flex", "align-items": "center", position: "relative", "flex-grow": "1", "min-width": "0" })
      .height(Sizes.row).then(movesThumb(Sizes.edge, true)).overrideWith(p.modifier).then(seekable({
        durationMs, positionMs, label: p.label, valueText: p.positionText(formatMediaTime(positionMs), formatMediaTime(durationMs)),
        onSeek: player.seekTo, onScrub: (v) => (scrub.value = v), onPoint: (v) => (point.value = v),
      })),
  }, () => {
    Element("div", {
      modifier: sunken(track, 4).border(1, Colors.controlOutline).css({ position: "relative", overflow: "hidden", flex: "1" }).height(8).then(forcedShape("rest")).overrideWith(parts.track),
    }, () => {
      Bar(Modifier.background(buffered!), () => fraction(player.bufferedMs));
      Bar(Modifier.background(fill!).shadow(`inset 0 0 0 1px ${line}`).then(forcedShape("fill")).overrideWith(parts.fill), played);
    });
    // As wide as the bar and moved as a whole, so the thumb follows without layout.
    Element("div", {
      modifier: Modifier.css({ position: "absolute", inset: "0", display: "flex", "align-items": "center", "pointer-events": "none" })
        .graphicsLayer(() => ({ translationX: `${played() * 100}%` })),
    }, () => {
      const key = thumbLook({ color: thumb, edge, shape: p.shape ?? Shapes.extraSmall, height: Sizes.edge }).width(THUMB).height(24).css({ "margin-inline-start": `${THUMB / -2}px` });
      Element("div", { modifier: (scrub.value === null ? key : key.css(THUMB_DOWN)).overrideWith(parts.thumb) });
    });
    if (p.pointContent && durationMs && point.value !== null) PointedTime(fraction(point.value), point.value, p.pointContent);
  });
};

const THUMB = 18;

const Bar = (look: ModifierChain, fraction: () => number): void => {
  Element("div", {
    modifier: Modifier.css({ position: "absolute", inset: "0" }).then(look)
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
