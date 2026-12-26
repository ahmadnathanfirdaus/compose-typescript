import type { BasicBarChartProps, ChartWithoutLook, DressedDataChartProps } from "../../charts/index.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { withChartLook, type AxesChartLook, type AxesParts, type ChartColors } from "./chart-look.ts";
import { drawChart, type ValueLabels } from "./combo-chart.ts";

export type BarChartParts = AxesParts | "bar" | "valueLabel";
export interface BarChartLook extends Look<ChartColors, BarChartParts>, Pick<AxesChartLook, "palette" | "patterns"> {}
declare module "../look/customize.ts" {
  interface MaterialComponents { barChart: BarChartLook }
}
export interface BarChartProps<T> extends ChartWithoutLook<BasicBarChartProps<T>>, DressedDataChartProps, ValueLabels<T>, BarChartLook {}

/**
 * Compares amounts: bars next to each other, on top of each other with `stacked`, or from the start to the end with `orientation: "horizontal"`.
 *
 *   BarChart({ title: "Sales", data: months, x: (row) => row.month, series: [{ name: "Sold", value: (row) => row.sold }] });
 */
export const BarChart = <T>(props: BarChartProps<T>): void => {
  const p = withChartLook({ ...props, ...(lookFor("barChart", props) as BarChartProps<T>) });
  drawChart({ ...p, series: p.series.map((series) => ({ ...series, kind: series.kind ?? "bar" })) }, "bar");
};
