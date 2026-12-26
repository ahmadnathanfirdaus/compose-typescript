import type { BasicLineChartProps, ChartWithoutLook, DressedDataChartProps } from "../../charts/index.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { withChartLook, type AxesChartLook, type AxesParts, type ChartColors } from "./chart-look.ts";
import { drawChart } from "./combo-chart.ts";

export type LineChartParts = AxesParts | "line" | "point";
export interface LineChartLook extends Look<ChartColors, LineChartParts>, Pick<AxesChartLook, "palette" | "patterns"> {}
declare module "../look/customize.ts" {
  interface MaterialComponents { lineChart: LineChartLook }
}
export interface LineChartProps<T> extends ChartWithoutLook<BasicLineChartProps<T>>, DressedDataChartProps, LineChartLook {}

/**
 * Shows how something changes. A missing value is a gap in the line, and thousands of points are fine.
 *
 *   LineChart({ title: "Visitors", data: days, x: (row) => row.day, series: [{ name: "Visitors", value: (row) => row.visitors }] });
 */
export const LineChart = <T>(props: LineChartProps<T>): void => {
  const p = withChartLook({ ...props, ...(lookFor("lineChart", props) as LineChartProps<T>) });
  drawChart({ ...p, series: p.series.map((series) => ({ ...series, kind: series.kind ?? "line" })) }, "line");
};
