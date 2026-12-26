import { Element, Modifier, px, widgetCss, type Content, type ModifierChain, type Size } from "../../framework.ts";

const useSpinnerCss = widgetCss("material-spinner", [
  "@keyframes m-spin{to{rotate:360deg}}",
  "@keyframes m-dash{0%{stroke-dasharray:1px 200px;stroke-dashoffset:0}50%{stroke-dasharray:100px 200px;stroke-dashoffset:-15px}to{stroke-dasharray:1px 200px;stroke-dashoffset:-126px}}",
  "[data-m-spinner] circle{stroke-dasharray:80px 200px}",
  "@media (prefers-reduced-motion:no-preference){[data-m-spinner]{animation:m-spin 1.4s linear infinite}[data-m-spinner] circle{animation:m-dash 1.4s ease-in-out infinite}}",
  "[data-m-spinner=steady] circle{animation:none}",
]);

interface SpinnerParts {
  /** It keeps its length. */
  isSteady?: boolean;
  /** Below the line that turns. */
  track?: Content;
  circle?: ModifierChain;
}
/** Internal: the turning circle, in the color of the text. It says nothing to screen readers. */
export const Spinner = (size: Size, modifier?: ModifierChain, thickness = 3.6, { isSteady, track, circle }: SpinnerParts = {}): void => {
  useSpinnerCss();
  Element("svg", { modifier: Modifier.size(px(size)).css({ display: "block", "flex-shrink": "0" }).attrs({ "data-m-spinner": isSteady ? "steady" : "", "aria-hidden": "true" }).overrideWith(modifier), attrs: { viewBox: "22 22 44 44" } }, () => {
    track?.();
    Element("circle", { modifier: circle, attrs: { cx: 44, cy: 44, r: (44 - thickness) / 2, fill: "none", stroke: "currentColor", "stroke-width": thickness } });
  });
};
