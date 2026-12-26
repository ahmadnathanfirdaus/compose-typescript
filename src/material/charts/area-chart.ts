import type { BasicAreaChartProps, ChartWithoutLook, DressedDataChartProps } from "../../charts/index.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { withChartLook, type AxesChartLook, type AxesParts, type ChartColors } from "./chart-look.ts";
import { drawChart } from "./combo-chart.ts";

export type AreaChartParts = AxesParts | "line" | "area" | "point";
export interface AreaChartLook extends Look<ChartColors, AreaChartParts>, Pick<AxesChartLook, "palette" | "patterns"> {}
declare module "../look/customize.ts" {
  interface MaterialComponents { areaChart: AreaChartLook }
}
export interface AreaChartProps<T> extends ChartWithoutLook<BasicAreaChartProps<T>>, DressedDataChartProps, AreaChartLook {}

/**
 * Lines with the area below them. With `stacked`, how a whole is made up over time.
 *
 *   AreaChart({ title: "Traffic", stacked: true, data: days, x: (row) => row.day, series: [{ name: "Phones", value: (row) => row.phones }, { name: "Computers", value: (row) => row.computers }] });
 */
export const AreaChart = <T>(props: AreaChartProps<T>): void => {
  const p = withChartLook({ ...props, ...(lookFor("areaChart", props) as AreaChartProps<T>) });
  drawChart({ ...p, series: p.series.map((series) => ({ ...series, kind: series.kind ?? "area" })) }, "line");
};
