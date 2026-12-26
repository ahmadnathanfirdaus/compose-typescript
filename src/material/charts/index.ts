/**
 * Charts in the look of Compose Material. The options are those of the Basic charts in `compose-typescript/charts`, where the state and the types of the data come from.
 * They look like those of MUI X by default. The colors are our own, because those there cannot all be told apart by everybody.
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
