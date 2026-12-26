import { Modifier } from "../../framework.ts";
import { BasicRadarChart, type BasicRadarChartProps, type ChartWithoutLook, type DressedDataChartProps } from "../../charts/index.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { Colors } from "../theme/theme.ts";
import { dress, fades, surfaceOf, withChartLook, type ChartColors, type ChartLook, type ChartParts } from "./chart-look.ts";

export type RadarChartParts = ChartParts | "axis" | "grid" | "line" | "area" | "point";
export interface RadarChartLook extends Look<ChartColors, RadarChartParts>, Pick<ChartLook, "palette" | "patterns"> {}
declare module "../look/customize.ts" {
  interface MaterialComponents { radarChart: RadarChartLook }
}
export interface RadarChartProps<T> extends ChartWithoutLook<BasicRadarChartProps<T>>, DressedDataChartProps, RadarChartLook {}

/**
 * Compares a few things by several qualities at once. All axes have the same scale, so give it values of the same kind, such as points out of ten.
 *
 *   RadarChart({ title: "Two phones", data: qualities, label: (q) => q.name, max: 10, series: [{ name: "One", value: (q) => q.one }, { name: "Two", value: (q) => q.two }] });
 */
export const RadarChart = <T>(props: RadarChartProps<T>): void => {
  const p = withChartLook({ ...props, ...(lookFor("radarChart", props) as RadarChartProps<T>) });
  const { parts = {}, colors = {}, pointModifier } = p;
  const ring = Modifier.css({ stroke: surfaceOf(p), "stroke-width": "2", "paint-order": "stroke" });
  BasicRadarChart<T>({
    pointRadius: 4, points: "all", ...p, ...dress<T>(p, "ring", p.data.length > 0),
    gridModifier: Modifier.color(colors.grid ?? Colors.divider).css({ "stroke-opacity": "1" }).overrideWith(parts.grid),
    labelModifier: Modifier.color(colors.label ?? Colors.textPrimary).overrideWith(parts.axis),
    lineModifier: ({ isFaded }) => fades(isFaded).css({ "stroke-width": "2" }).overrideWith(parts.line),
    areaModifier: ({ isFaded }) => fades(isFaded).css({ "fill-opacity": "0" }).overrideWith(parts.area),
    pointModifier: (state) => ring.then(fades(state.isFaded)).overrideWith(parts.point).overrideWith(typeof pointModifier === "function" ? pointModifier(state) : pointModifier),
  });
};
