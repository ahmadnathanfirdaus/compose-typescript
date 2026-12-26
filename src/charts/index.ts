/**
 * Charts without a look. Places, axes, the keyboard, and what screen readers need are here. Colors, line widths, corners, fonts, and texts come from outside: from
 * a design system, or from the modifiers of each part. An app that draws no chart downloads nothing of it.
 */
export {
  BasicAreaChart, BasicBarChart, BasicChart, BasicLineChart,
  type AreaLook, type BarLook, type BasicAreaChartProps, type BasicBarChartProps, type BasicChartProps, type BasicLineChartProps, type LineLook, type SeriesChartProps,
} from "./kinds/basic-chart.ts";
export { BasicScatterChart, type BasicScatterChartProps } from "./kinds/basic-scatter-chart.ts";
export { BasicPieChart, type BasicPieChartProps } from "./kinds/basic-pie-chart.ts";
export { BasicRadarChart, type BasicRadarChartProps } from "./kinds/basic-radar-chart.ts";
export { BasicGauge, type BasicGaugeProps } from "./kinds/basic-gauge.ts";
export { BasicSparkline, type BasicSparklineProps } from "./kinds/basic-sparkline.ts";
export type { AxesProps } from "./kinds/axes-look.ts";
/** For the charts of a design system. */
export { chartName, type ChartWithoutLook, type DressedChartProps, type DressedDataChartProps } from "./kinds/without-look.ts";

export { ChartState, rememberChartState, type ChartStateOptions, type ChartTarget } from "./data/chart-state.ts";
export type { ChartPatternUse } from "./frame/pattern-look.ts";
export type { ChartHighlight, ChartItem, ChartItemState, ChartPartModifier, ChartSeriesInfo } from "./data/chart-model.ts";
export type { ChartAxisLook, ChartSeries, ChartX, ChartXAxis, ChartYAxis } from "./data/cartesian-model.ts";
export type { ScatterSeries } from "./data/scatter-model.ts";
export type { RadarSeries } from "./data/radar-model.ts";
export type { ChartLegendItem, ChartProps, ChartTexts, ChartTooltip } from "./frame/chart-context.ts";
export { ChartSwatch, type ChartSwatchProps } from "./frame/chart-swatch.ts";

/** Parts for a chart of one's own, inside of a BasicChart. */
export { ChartAxis, ChartAxisLine, type ChartAxisLineProps, type ChartAxisProps, type ChartSide } from "./parts/chart-axis.ts";
export { ChartGrid, type ChartGridLine, type ChartGridProps } from "./parts/chart-grid.ts";
export { ChartBars, type ChartBarsProps } from "./parts/chart-bars.ts";
export { ChartBarLabels, type ChartBarLabelsProps, type ChartBarLabelState } from "./parts/chart-bar-labels.ts";
export { ChartPlaceholder, type ChartPlaceholderProps } from "./parts/chart-placeholder.ts";
export { ChartAreas, ChartLines, type ChartAreasProps, type ChartLinesProps } from "./parts/chart-lines.ts";
export { ChartPoints, type ChartPointsProps } from "./parts/chart-points.ts";
export { ChartCursor, type ChartCursorProps } from "./parts/chart-cursor.ts";
export { ChartReference, type ChartReferenceProps } from "./parts/chart-reference.ts";
export { ChartLayer, rememberChartPlaces, type ChartLayerProps, type ChartPlaces } from "./parts/chart-layer.ts";

/** Numbers and paths, for drawings that are not a BasicChart at all. */
export type { ChartScale, ChartTick } from "./scale/chart-scale.ts";
export { linearScale, type LinearScaleOptions } from "./scale/linear-scale.ts";
export { logScale, type LogScaleOptions } from "./scale/log-scale.ts";
export { timeScale, type ChartTime, type TimeScaleOptions } from "./scale/time-scale.ts";
export { bandScale, pointScale, type BandScaleOptions, type CategoryScale, type PointScaleOptions } from "./scale/band-scale.ts";
export { stackValues, type StackedValue, type StackOptions } from "./data/stack-values.ts";
export { reducePoints } from "./data/reduce-points.ts";
export { areaPath, linePath, type ChartAreaPoint, type ChartCurve, type ChartPoint } from "./shape/curve-paths.ts";
export { arcPath, pointOnCircle, type ArcShape } from "./shape/arc-path.ts";
export { symbolPath, type ChartSymbol } from "./shape/symbol-path.ts";
export type { ChartNumberFormat } from "./text/number-text.ts";
