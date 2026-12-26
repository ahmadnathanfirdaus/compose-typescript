import { Modifier, px, type ModifierChain, type Size } from "../../framework.ts";
import { forcedShape } from "../../building-blocks/index.ts";
import { edgeOf } from "../theme/color-from-accent.ts";
import { Colors, Motion } from "../theme/theme.ts";

/** How far the thumb stands out. Whatever holds it says so, since pressing the text next to a switch presses its thumb too. */
const UP = "--thumb-up";
const SPEED = "--thumb-speed";
export const THUMB_DOWN: Record<string, string> = { [UP]: "0px", [SPEED]: Motion.press };

/** For what holds a thumb. `height` is one of Sizes. */
export const holdsThumb = (height: string, enabled = true): ModifierChain => Modifier.css(enabled ? { [UP]: height } : THUMB_DOWN);
/** The same, and hovering anywhere on it raises the thumb, while pressing puts it down. */
export const movesThumb = (height: string, enabled: boolean): ModifierChain => {
  const m = holdsThumb(height, enabled);
  return enabled ? m.hover((h) => h.css({ [UP]: `calc(${height} + min(${height}, 1px))` })).active((h) => h.css(THUMB_DOWN)) : m;
};

export interface ThumbLook {
  color?: string;
  edge?: string;
  shape: Size;
  /** The same as in holdsThumb(). */
  height: string;
  /** For what else moves, e.g. "inset-inline-start 180ms". */
  transition?: string;
}
/** The key on a track. */
export const thumbLook = ({ color, edge, shape, height, transition }: ThumbLook): ModifierChain => {
  const side = edge ?? (color ? edgeOf(color) : Colors.controlOutline);
  const moves = ["box-shadow", "translate"].map((name) => `${name} var(${SPEED}, ${Motion.fast}) ease-out`);
  return Modifier.css({ display: "block", "flex-shrink": "0" }).background(color ?? Colors.thumb).borderRadius(px(shape))
    .css({ "box-shadow": `0 var(${UP}) 0 ${side}, 0 0 0 1px ${side}`, translate: `0 calc(${height} / -2 + (${height} - var(${UP})) * ${Motion.travel})` })
    .transition([...moves, transition].filter(Boolean).join(", ")).then(forcedShape("knob"));
};
