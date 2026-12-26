import { Element, type WithModifier } from "../../foundation/element.ts";
import { Modifier } from "../../style/modifier.ts";
import type { ChartSeriesInfo } from "../data/chart-model.ts";
import { symbolPath, type ChartSymbol } from "../shape/symbol-path.ts";

export interface ChartSwatchProps extends WithModifier {
  /** The shape of the points of the series. Without it the sample is a square, or a line. */
  symbol?: ChartSymbol;
  /** `kind` of the series, so the sample looks like what is drawn: a short line for "line" and "area", with the symbol on it. */
  kind?: ChartSeriesInfo["kind"];
}
/** A sample of the color of a series, for a legend or a tooltip. It is SVG, so it is there in print too. */
export const ChartSwatch = ({ symbol, kind, modifier }: ChartSwatchProps): void => {
  const isLine = kind === "line" || kind === "area";
  Element("svg", { modifier: Modifier.attr("data-k-swatch", isLine ? "line" : "").then(modifier), attrs: { viewBox: isLine ? "-10 -5 20 10" : "-5 -5 10 10", "aria-hidden": "true" } }, () => {
    if (isLine) Element("path", { attrs: { "data-k-sample": "line", d: "M-9,0H9" } });
    if (symbol) Element("path", { attrs: { d: symbolPath(symbol, 3.8), fill: "currentColor" } });
    else if (!isLine) Element("rect", { attrs: { "data-k-sample": "", x: -5, y: -5, width: 10, height: 10 } });
  });
};
