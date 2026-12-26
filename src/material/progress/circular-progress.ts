import { Element, Modifier, px, type Size, type WithModifier } from "../../framework.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { colorRole, type ColorName } from "../theme/color-roles.ts";
import { createTransition } from "../theme/theme.ts";
import { partOf, progressAttrs, type ProgressValue } from "./progress-value.ts";
import { Spinner } from "./spinner.ts";

export interface CircularProgressDefaults extends Pick<Look<"indicator" | "track", "svg" | "track" | "circle">, "colors" | "parts"> {
  /** Default: 40 */
  size?: Size;
  /** Of the line, for a circle of 44px. It grows and shrinks with the size. Default: 3.6 */
  thickness?: number;
  /** Default: "primary" */
  color?: ColorName | "inherit";
  /** A pale ring behind it, which shows what is left. */
  enableTrackSlot?: boolean;
  /** Only turns, without getting longer and shorter, which costs a busy page less. */
  disableShrink?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { circularProgress: CircularProgressDefaults }
}
export interface CircularProgressProps extends WithModifier, CircularProgressDefaults, ProgressValue {
  /** Default: "determinate" with a `value`, and "indeterminate" without */
  variant?: "determinate" | "indeterminate";
}

/** A circle that turns while something is on its way, or shows how far it is: `CircularProgress({ contentDescription: "Loading" })`. */
export const CircularProgress = (props: CircularProgressProps): void => {
  const p = { ...props, ...lookFor("circularProgress", props) };
  const { size = 40, thickness = 3.6, color = "primary", value, colors = {}, parts = {} } = p;
  const isKnown = (p.variant ?? (value === undefined ? "indeterminate" : "determinate")) === "determinate";
  const indicator = colors.indicator ?? (color === "inherit" ? "inherit" : colorRole(color).text);
  const ring = { cx: 44, cy: 44, r: (44 - thickness) / 2, fill: "none", stroke: "currentColor", "stroke-width": thickness };
  const track = p.enableTrackSlot || colors.track
    ? () => Element("circle", { modifier: (colors.track ? Modifier.css({ stroke: colors.track }) : Modifier.css({ "stroke-opacity": "var(--m-track)" })).css({ "stroke-dasharray": "none", animation: "none" }).overrideWith(parts.track), attrs: ring })
    : undefined;
  const root = Modifier.size(px(size)).css({ display: "inline-block", "flex-shrink": "0", "vertical-align": "middle", "--m-track": "0.12" }).dark((at) => at.css({ "--m-track": "0.24" })).color(indicator);
  Element("span", { modifier: root.attrs(progressAttrs(p, isKnown)).overrideWith(p.modifier) }, () => {
    if (!isKnown) return Spinner("100%", parts.svg, thickness, { isSteady: p.disableShrink, track, circle: parts.circle });
    const length = Math.PI * (44 - thickness);
    Element("svg", { modifier: Modifier.size("100%").css({ display: "block", rotate: "-90deg" }).overrideWith(parts.svg), attrs: { viewBox: "22 22 44 44", "aria-hidden": "true" } }, () => {
      track?.();
      const drawn = Modifier.style({ "stroke-dasharray": length.toFixed(3), "stroke-dashoffset": `${((1 - partOf(value ?? 0, p)) * length).toFixed(3)}px` });
      Element("circle", { modifier: drawn.transition(createTransition("stroke-dashoffset")).overrideWith(parts.circle), attrs: ring });
    });
  });
};
