/**
 * Charts in the look of Compose UI. The options are those of the Basic charts in `compose-typescript/charts`, where the state and the types of the data come from.
 * Shapes lie flat, because they cannot be pressed. What floats is the tooltip, and what stands out are the keys of the legend, which hide a series.
 */
export { BarChart, type BarChartLook, type BarChartParts, type BarChartProps } from "./bar-chart.ts";
export { LineChart, type LineChartLook, type LineChartParts, type LineChartProps } from "./line-chart.ts";
export { AreaChart, type AreaChartLook, type AreaChartParts, type AreaChartProps } from "./area-chart.ts";
export { ComboChart, type ComboChartLook, type ComboChartParts, type ComboChartProps, type ValueLabels } from "./combo-chart.ts";
export { ScatterChart, type ScatterChartLook, type ScatterChartParts, type ScatterChartProps } from "./scatter-chart.ts";
export { PieChart, type PieChartLook, type PieChartParts, type PieChartProps } from "./pie-chart.ts";
export { RadarChart, type RadarChartLook, type RadarChartParts, type RadarChartProps } from "./radar-chart.ts";
export { Gauge, type GaugeColors, type GaugeLook, type GaugeParts, type GaugeProps } from "./gauge.ts";
export { Sparkline, type SparklineColors, type SparklineLook, type SparklineParts, type SparklineProps } from "./sparkline.ts";
export type { AxesParts, ChartColors, ChartLook, ChartParts } from "./chart-look.ts";
export { chartColors } from "./palette.ts";
