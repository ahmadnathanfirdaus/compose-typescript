import { Modifier } from "../../framework.ts";
import { BasicScatterChart, type BasicScatterChartProps, type ChartWithoutLook, type DressedDataChartProps } from "../../charts/index.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { dress, dressAxes, fades, surfaceOf, SYMBOLS, withChartLook, type AxesChartLook, type AxesParts, type ChartColors } from "./chart-look.ts";

export type ScatterChartParts = AxesParts | "point";
export interface ScatterChartLook extends Look<ChartColors, ScatterChartParts>, Pick<AxesChartLook, "palette" | "patterns"> {}
declare module "../look/customize.ts" {
  interface MaterialComponents { scatterChart: ScatterChartLook }
}
export interface ScatterChartProps<T> extends ChartWithoutLook<BasicScatterChartProps<T>>, DressedDataChartProps, ScatterChartLook {}

/**
 * Shows whether two numbers belong together, and with `size` a third one. The pointer only has to be near a point.
 *
 *   ScatterChart({ title: "Weight and consumption", series: [{ name: "Petrol", data: cars }], x: (car) => car.weight, y: (car) => car.liters, label: (car) => car.name });
 */
export const ScatterChart = <T>(props: ScatterChartProps<T>): void => {
  const p = withChartLook({ ...props, ...(lookFor("scatterChart", props) as ScatterChartProps<T>) });
  const { parts = {}, pointModifier } = p;
  const look = Modifier.css({ stroke: surfaceOf(p), "stroke-width": "1", "fill-opacity": p.size ? "0.7" : "0.9" });
  BasicScatterChart<T>({
    pointRadius: 4, grid: "none", ...p, ...dress<T>(p, "point", p.series.some(({ data }) => data.length > 0)), ...dressAxes(p),
    // The size of a bubble says something, and of circles it can be compared best.
    series: p.size ? p.series : p.series.map((series, i) => ({ symbol: SYMBOLS[i % SYMBOLS.length], ...series })),
    pointModifier: (state) => look.then(fades(state.isFaded)).overrideWith(parts.point).overrideWith(typeof pointModifier === "function" ? pointModifier(state) : pointModifier),
  });
};
