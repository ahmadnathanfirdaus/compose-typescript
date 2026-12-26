import { widgetCss, Modifier, Element, type Size, type WithModifier } from "../../framework.ts";
import { useMotionCss } from "../theme/motion-css.ts";
import { Colors } from "../theme/theme.ts";

export interface ProgressIndicatorProps extends WithModifier {
  /** What is going on, for screen readers. */
  label: string;
  /** 0 to 1. Without it, the indicator shows work of unknown length. */
  progress?: number;
  /** Read instead of the percentage, e.g. "3 of 8 files". */
  valueText?: string;
}

const useProgressCss = widgetCss("progress", [
  `@keyframes k-progress{from{background-position:150% 0}to{background-position:-50% 0}}`,
  `progress[data-k-progress]{appearance:none;border:0;display:block;overflow:hidden;background-color:var(--ui-colors-surfaceVariant);border-radius:var(--ui-corners-extraSmall)}`,
  `progress[data-k-progress]::-webkit-progress-bar{background:transparent}`,
  `progress[data-k-progress]::-webkit-progress-value{background:var(--ui-colors-primary)}`,
  `progress[data-k-progress]::-moz-progress-bar{background:var(--ui-colors-primary)}`,
  `progress[data-k-progress]:indeterminate::-moz-progress-bar{background:transparent}`,
  `progress[data-k-progress]:indeterminate{background-image:linear-gradient(var(--ui-colors-primary),var(--ui-colors-primary));background-size:50% 100%;background-repeat:no-repeat;background-position:50% 0}`,
  `@media (prefers-reduced-motion:no-preference){progress[data-k-progress]:indeterminate{animation:k-progress 1.4s ease-in-out infinite}` +
    `progress[data-k-progress]::-webkit-progress-value{transition:width var(--ui-motion-fast) linear}[data-k-progress] circle{transition:stroke-dashoffset var(--ui-motion-fast) linear}}`,
  "@media (forced-colors:active){progress[data-k-progress]{forced-color-adjust:none;background-color:Canvas;border:1px solid CanvasText;--ui-colors-primary:Highlight}}",
  // Nothing moves, but it still shows that something is going on.
  `@media (prefers-reduced-motion:reduce){progress[data-k-progress]:indeterminate,[data-k-progress=spin]{animation:k-pulse 2s ease-in-out infinite}}`,
]);

const percentOf = (progress: number): number => Math.round(Math.min(1, Math.max(0, progress)) * 100);

export const CircularProgressIndicator = (p: ProgressIndicatorProps & { size?: number; strokeWidth?: number }): void => {
  useProgressCss();
  useMotionCss();
  const { size = 24, strokeWidth = 3, progress } = p;
  if (progress === undefined) {
    Element("div", {
      modifier: Modifier.size(size).borderRadius("50%")
        .css({ border: `${strokeWidth}px solid ${Colors.outline}`, "border-top-color": Colors.primary, "flex-shrink": "0" }).then(p.modifier),
      attrs: { role: "progressbar", "aria-label": p.label, "aria-valuetext": p.valueText, "data-k-motion": "spin", "data-k-progress": "spin" },
    });
    return;
  }
  const percent = percentOf(progress);
  const ring = { cx: size / 2, cy: size / 2, r: (size - strokeWidth) / 2, fill: "none", "stroke-width": strokeWidth };
  Element("svg", {
    modifier: Modifier.size(size).rotate(-90).css({ "flex-shrink": "0" }).then(p.modifier),
    attrs: {
      viewBox: `0 0 ${size} ${size}`, role: "progressbar", "aria-label": p.label, "aria-valuenow": percent, "aria-valuemin": 0,
      "aria-valuemax": 100, "aria-valuetext": p.valueText, "data-k-progress": "",
    },
  }, () => {
    Element("circle", { modifier: Modifier.css({ stroke: Colors.outline }), attrs: ring });
    // With a path length of 100, the dash is simply the percentage.
    Element("circle", {
      modifier: Modifier.css({ stroke: Colors.primary }),
      attrs: { ...ring, pathLength: 100, "stroke-dasharray": 100, "stroke-dashoffset": 100 - percent },
    });
  });
};

export const LinearProgressIndicator = (p: ProgressIndicatorProps): void => {
  useProgressCss();
  Element("progress", {
    modifier: Modifier.fillMaxWidth().height(6).then(p.modifier),
    attrs: { "aria-label": p.label, "aria-valuetext": p.valueText, value: p.progress, max: 1, "data-k-progress": "" },
  });
};

const useSkeletonCss = widgetCss("skeleton", [
  `@keyframes k-shimmer{from{translate:-100% 0}to{translate:100% 0}}`,
  `[data-k-skeleton]{position:relative;overflow:hidden}`,
  `@media (prefers-reduced-motion:no-preference){[data-k-skeleton]::after{content:"";position:absolute;inset:0;` +
    `background:linear-gradient(90deg,transparent,color-mix(in oklab,var(--ui-colors-onSurface) 8%,transparent),transparent);animation:k-shimmer 1.6s ease-in-out infinite}}`,
]);

/** Placeholder shape while content loads. */
export const Skeleton = (p: WithModifier & { width?: Size; height?: Size } = {}): void => {
  useSkeletonCss();
  Element("div", {
    modifier: Modifier.width(p.width ?? "100%").height(p.height ?? 16).borderRadius(6).background(Colors.surfaceVariant).then(p.modifier),
    attrs: { "aria-hidden": "true", "data-k-skeleton": "" },
  });
};
