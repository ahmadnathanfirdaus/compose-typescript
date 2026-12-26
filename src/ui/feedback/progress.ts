import { mix, widgetCss, Modifier, Element, type WithModifier } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { sunken } from "../look/relief.ts";
import { edgeOf } from "../theme/color-from-accent.ts";
import { useMotionCss } from "../theme/motion-css.ts";
import { Colors, Shapes } from "../theme/theme.ts";

/** `indicator` is how far it is, and `track` what is left. */
export interface ProgressLook extends Look<"track" | "indicator"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { circularProgressIndicator: ProgressLook; linearProgressIndicator: ProgressLook }
}

export interface ProgressIndicatorProps extends WithModifier, ProgressLook {
  /** What is going on, for screen readers. */
  label: string;
  /** 0 to 1. Without it, the indicator shows work of unknown length. */
  progress?: number;
  /** Read instead of the percentage, e.g. "3 of 8 files". */
  valueText?: string;
}

const BAR = "progress[data-k-progress]";
// The darker line around the filled part keeps it apart from the well, also with a light accent.
const FILL = "background:var(--k-fill);box-shadow:inset 0 0 0 1px var(--k-fill-edge);border-radius:inherit";
const useProgressCss = widgetCss("progress", [
  `@keyframes k-progress{from{background-position:150% 0}to{background-position:-50% 0}}`,
  `${BAR}{appearance:none;border:0;display:block;overflow:hidden}`,
  `${BAR}::-webkit-progress-bar{background:transparent;border-radius:inherit}`,
  `${BAR}::-webkit-progress-value{${FILL}}`,
  `${BAR}::-moz-progress-bar{${FILL}}`,
  `${BAR}:indeterminate::-moz-progress-bar{background:transparent;box-shadow:none}`,
  // Important, because the color of the track is an atomic class and takes the picture away.
  `${BAR}:indeterminate{background-image:linear-gradient(var(--k-fill),var(--k-fill))!important;background-size:50% 100%!important;background-repeat:no-repeat!important}`,
  `@media (prefers-reduced-motion:no-preference){${BAR}:indeterminate{animation:k-progress 1.4s ease-in-out infinite}` +
    `${BAR}::-webkit-progress-value{transition:width var(--ui-motion-fast) linear}[data-k-progress] circle{transition:stroke-dashoffset var(--ui-motion-fast) linear}}`,
  `@media (forced-colors:active){${BAR}{forced-color-adjust:none;background-color:Canvas!important;border:1px solid CanvasText;--k-fill:Highlight!important;--k-fill-edge:Highlight!important}}`,
  "@media (forced-colors:active){[data-k-progress=spin]{forced-color-adjust:none;border-color:GrayText!important;border-top-color:Highlight!important}" +
    "[data-k-progress] circle{stroke:GrayText!important}[data-k-progress] circle+circle{stroke:Highlight!important}}",
  // Nothing moves, but it still shows that something is going on.
  `@media (prefers-reduced-motion:reduce){${BAR}:indeterminate{background-position:50% 0!important}${BAR}:indeterminate,[data-k-progress=spin]{animation:k-pulse 2s ease-in-out infinite}}`,
]);

const percentOf = (progress: number): number => Math.round(Math.min(1, Math.max(0, progress)) * 100);

export interface CircularProgressIndicatorProps extends ProgressIndicatorProps {
  size?: number;
  strokeWidth?: number;
}
/** A plain ring. Its color is the accent as a line, which can be seen on every surface. */
export const CircularProgressIndicator = (props: CircularProgressIndicatorProps): void => {
  const p = { ...props, ...lookFor("circularProgressIndicator", props) };
  useProgressCss();
  useMotionCss();
  const { size = 24, strokeWidth = 3, progress } = p;
  const { track = mix(Colors.onSurface, 16, "transparent"), indicator = Colors.primaryText } = p.colors ?? {};
  if (progress === undefined) {
    Element("div", {
      modifier: Modifier.size(size).borderRadius("50%")
        .css({ border: `${strokeWidth}px solid ${track}`, "border-top-color": indicator, "flex-shrink": "0" }).overrideWith(p.modifier),
      attrs: { role: "progressbar", "aria-label": p.label, "aria-valuetext": p.valueText, "data-k-motion": "spin", "data-k-progress": "spin" },
    });
    return;
  }
  const percent = percentOf(progress);
  const ring = { cx: size / 2, cy: size / 2, r: (size - strokeWidth) / 2, fill: "none", "stroke-width": strokeWidth };
  Element("svg", {
    modifier: Modifier.size(size).rotate(-90).css({ "flex-shrink": "0" }).overrideWith(p.modifier),
    attrs: {
      viewBox: `0 0 ${size} ${size}`, role: "progressbar", "aria-label": p.label, "aria-valuenow": percent, "aria-valuemin": 0,
      "aria-valuemax": 100, "aria-valuetext": p.valueText, "data-k-progress": "",
    },
  }, () => {
    Element("circle", { modifier: Modifier.css({ stroke: track }), attrs: ring });
    // With a path length of 100, the dash is simply the percentage.
    Element("circle", {
      modifier: Modifier.css({ stroke: indicator }),
      attrs: { ...ring, pathLength: 100, "stroke-dasharray": 100, "stroke-dashoffset": 100 - percent },
    });
  });
};

/** A well that fills. */
export const LinearProgressIndicator = (props: ProgressIndicatorProps): void => {
  const p = { ...props, ...lookFor("linearProgressIndicator", props) };
  useProgressCss();
  const { track = Colors.off, indicator } = p.colors ?? {};
  const fill = { "--k-fill": indicator ?? Colors.primary, "--k-fill-edge": indicator ? edgeOf(indicator) : Colors.primaryEdge };
  Element("progress", {
    modifier: sunken(track, Shapes.extraSmall).css(fill).fillMaxWidth().height(10).overrideWith(lookModifier(p)).overrideWith(p.modifier),
    attrs: { "aria-label": p.label, "aria-valuetext": p.valueText, value: p.progress, max: 1, "data-k-progress": "" },
  });
};

/** In its own file, but other folders look for it here. */
export { Skeleton } from "./skeleton.ts";
