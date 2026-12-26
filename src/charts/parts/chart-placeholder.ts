import { Element, type WithModifier } from "../../foundation/element.ts";
import { Modifier } from "../../style/modifier.ts";
import { arcPath } from "../shape/arc-path.ts";
import { useChartCss } from "../frame/chart-css.ts";

export interface ChartPlaceholderProps extends WithModifier {
  /** What it looks like. The default is "bar". */
  kind?: "bar" | "line" | "point" | "ring";
}
/** Uneven, so it looks like data, but fixed: the exported HTML has to match the browser. */
const HEIGHTS = [38, 62, 50, 78, 58, 88, 70];
const across = (i: number) => ((i + 0.5) / HEIGHTS.length) * 100;

/** Shapes without a meaning, for a chart whose data is on its way: `placeholder: () => ChartPlaceholder({ modifier: Modifier.color("#ddd") })`. */
export const ChartPlaceholder = ({ kind = "bar", modifier }: ChartPlaceholderProps): void => {
  useChartCss();
  const look = Modifier.attr("data-k-placeholder", kind).then(modifier);
  if (kind === "ring") return Element("svg", { modifier: look, attrs: { "aria-hidden": "true", viewBox: "-100 -100 200 200", width: "100%", height: "100%" } }, () => {
    Element("path", { attrs: { d: arcPath({ startAngle: 0, endAngle: 360, innerRadius: 62, outerRadius: 100 }) } });
  });
  if (kind === "line") return Element("svg", { modifier: look, attrs: { "aria-hidden": "true", viewBox: "0 0 100 100", preserveAspectRatio: "none", width: "100%", height: "100%" } }, () => {
    Element("path", { attrs: { d: `M${HEIGHTS.map((n, i) => `${(i / (HEIGHTS.length - 1)) * 100},${100 - n}`).join("L")}`, "stroke-width": 3, "stroke-linejoin": "round", "stroke-linecap": "round", "vector-effect": "non-scaling-stroke" } });
  });
  Element("svg", { modifier: look, attrs: { "aria-hidden": "true", width: "100%", height: "100%" } }, () => {
    HEIGHTS.forEach((n, i) => {
      if (kind === "point") Element("circle", { attrs: { cx: `${across(i).toFixed(2)}%`, cy: `${100 - n}%`, r: 7 } });
      else Element("rect", { attrs: { x: `${(across(i) - 4).toFixed(2)}%`, y: `${100 - n}%`, width: "8%", height: `${n}%`, rx: 3 } });
    });
  });
};
