# compose-typescript/charts

## Composables

```text
BasicAreaChart(p)
BasicAreaChart p: data: readonly T[]; x: (row: T) => ChartX; series: readonly ChartSeries<T>[]; contentDescription: string; stacked?: boolean | "percent"; endAxis?: ChartYAxis; xAxis?: ChartXAxis; yAxis?: ChartYAxis; grid?: "x" | "y" | "both" | "none"; hasCursor?: boolean
BasicAreaChart p: references?: readonly ChartReferenceProps[]; gridModifier?: ChartPartModifier<ChartGridLine>; axisModifier?: ModifierChain; axisTitleModifier?: ModifierChain; axisLineModifier?: ModifierChain; tickSize?: number; cursorModifier?: ModifierChain; referenceModifier?: ModifierChain
BasicAreaChart p: referenceLabelModifier?: ModifierChain; summary?: string; state?: ChartState; height?: Size; isInteractive?: boolean; legend?: "top" | "bottom" | "none"; legendItem?: (item: ChartLegendItem) => void; tooltip?: ((tooltip: ChartTooltip<T>) => void) | null
BasicAreaChart p: tooltipFor?: "category" | "item"; highlight?: "category" | "item" | "series"; onItemClick?: (item: ChartItem<T>) => void; table?: "hidden" | "visible" | "none"; mostTableRows?: number; texts?: ChartTexts<T>; empty?: Content; placeholder?: Content; header?: Content
BasicAreaChart p: patterns?: ChartPatternUse | ((series: ChartSeriesInfo) => ChartPatternUse); animationSpec?; seriesModifier?: ChartPartModifier<ChartSeriesInfo>; plotModifier?: ModifierChain; legendModifier?: ModifierChain; legendItemModifier?: ChartPartModifier<ChartLegendItem>
BasicAreaChart p: tooltipModifier?: ModifierChain; tableModifier?: ModifierChain; cellModifier?: ModifierChain; modifier?; areaModifier?: ChartPartModifier; curve?: "linear" | "monotone" | "step" | "step-after" | "step-before"; points?: "active" | "all" | "none"; pointRadius?: number
BasicAreaChart p: symbols?: readonly ChartSymbol[]; lineModifier?: ChartPartModifier; pointModifier?: ChartPartModifier
BasicBarChart(p)
BasicBarChart p: data: readonly T[]; x: (row: T) => ChartX; series: readonly ChartSeries<T>[]; contentDescription: string; orientation?: "vertical" | "horizontal"; stacked?: boolean | "percent"; endAxis?: ChartYAxis; xAxis?: ChartXAxis; yAxis?: ChartYAxis; grid?: "x" | "y" | "both" | "none"
BasicBarChart p: hasCursor?: boolean; references?: readonly ChartReferenceProps[]; gridModifier?: ChartPartModifier<ChartGridLine>; axisModifier?: ModifierChain; axisTitleModifier?: ModifierChain; axisLineModifier?: ModifierChain; tickSize?: number; cursorModifier?: ModifierChain
BasicBarChart p: referenceModifier?: ModifierChain; referenceLabelModifier?: ModifierChain; summary?: string; state?: ChartState; height?: Size; isInteractive?: boolean; legend?: "top" | "bottom" | "none"; legendItem?: (item: ChartLegendItem) => void
BasicBarChart p: tooltip?: ((tooltip: ChartTooltip<T>) => void) | null; tooltipFor?: "category" | "item"; highlight?: "category" | "item" | "series"; onItemClick?: (item: ChartItem<T>) => void; table?: "hidden" | "visible" | "none"; mostTableRows?: number; texts?: ChartTexts<T>; empty?: Content
BasicBarChart p: placeholder?: Content; header?: Content; patterns?: ChartPatternUse | ((series: ChartSeriesInfo) => ChartPatternUse); animationSpec?; seriesModifier?: ChartPartModifier<ChartSeriesInfo>; plotModifier?: ModifierChain; legendModifier?: ModifierChain
BasicBarChart p: legendItemModifier?: ChartPartModifier<ChartLegendItem>; tooltipModifier?: ModifierChain; tableModifier?: ModifierChain; cellModifier?: ModifierChain; modifier?; barModifier?: ChartPartModifier; barRadius?: number; maxBarSize?: number; barGap?: number; stackGap?: number
BasicBarChart p: barLabel?: boolean | ((item: ChartItem<T>) => string | null); barLabelModifier?: ChartPartModifier<ChartBarLabelState>
BasicChart(p, content?: Content)
BasicChart p: data: readonly T[]; x: (row: T) => ChartX; series: readonly ChartSeries<T>[]; contentDescription: string; orientation?: "vertical" | "horizontal"; stacked?: boolean | "percent"; endAxis?: ChartYAxis; xAxis?: ChartXAxis; yAxis?: ChartYAxis; grid?: "x" | "y" | "both" | "none"
BasicChart p: hasCursor?: boolean; references?: readonly ChartReferenceProps[]; gridModifier?: ChartPartModifier<ChartGridLine>; axisModifier?: ModifierChain; axisTitleModifier?: ModifierChain; axisLineModifier?: ModifierChain; tickSize?: number; cursorModifier?: ModifierChain
BasicChart p: referenceModifier?: ModifierChain; referenceLabelModifier?: ModifierChain; summary?: string; state?: ChartState; height?: Size; isInteractive?: boolean; legend?: "top" | "bottom" | "none"; legendItem?: (item: ChartLegendItem) => void
BasicChart p: tooltip?: ((tooltip: ChartTooltip<T>) => void) | null; tooltipFor?: "category" | "item"; highlight?: "category" | "item" | "series"; onItemClick?: (item: ChartItem<T>) => void; table?: "hidden" | "visible" | "none"; mostTableRows?: number; texts?: ChartTexts<T>; empty?: Content
BasicChart p: placeholder?: Content; header?: Content; patterns?: ChartPatternUse | ((series: ChartSeriesInfo) => ChartPatternUse); animationSpec?; seriesModifier?: ChartPartModifier<ChartSeriesInfo>; plotModifier?: ModifierChain; legendModifier?: ModifierChain
BasicChart p: legendItemModifier?: ChartPartModifier<ChartLegendItem>; tooltipModifier?: ModifierChain; tableModifier?: ModifierChain; cellModifier?: ModifierChain; modifier?; barModifier?: ChartPartModifier; barRadius?: number; maxBarSize?: number; barGap?: number; stackGap?: number
BasicChart p: barLabel?: boolean | ((item: ChartItem<T>) => string | null); barLabelModifier?: ChartPartModifier<ChartBarLabelState>; areaModifier?: ChartPartModifier; curve?: "linear" | "monotone" | "step" | "step-after" | "step-before"; points?: "active" | "all" | "none"; pointRadius?: number
BasicChart p: symbols?: readonly ChartSymbol[]; lineModifier?: ChartPartModifier; pointModifier?: ChartPartModifier
BasicGauge(p)
BasicGauge p: value: number; contentDescription: string; min?: number; max?: number; valueText?: string; format?: ChartNumberFormat; startAngle?: number; endAngle?: number; thickness?: number; cornerRadius?: number; height?: Size; header?: Content; center?: (valueText: string) => void
BasicGauge p: animationSpec?; trackModifier?: ModifierChain; valueModifier?: ModifierChain; centerModifier?: ModifierChain; modifier?
BasicLineChart(p)
BasicLineChart p: data: readonly T[]; x: (row: T) => ChartX; series: readonly ChartSeries<T>[]; contentDescription: string; stacked?: boolean | "percent"; endAxis?: ChartYAxis; xAxis?: ChartXAxis; yAxis?: ChartYAxis; grid?: "x" | "y" | "both" | "none"; hasCursor?: boolean
BasicLineChart p: references?: readonly ChartReferenceProps[]; gridModifier?: ChartPartModifier<ChartGridLine>; axisModifier?: ModifierChain; axisTitleModifier?: ModifierChain; axisLineModifier?: ModifierChain; tickSize?: number; cursorModifier?: ModifierChain; referenceModifier?: ModifierChain
BasicLineChart p: referenceLabelModifier?: ModifierChain; summary?: string; state?: ChartState; height?: Size; isInteractive?: boolean; legend?: "top" | "bottom" | "none"; legendItem?: (item: ChartLegendItem) => void; tooltip?: ((tooltip: ChartTooltip<T>) => void) | null
BasicLineChart p: tooltipFor?: "category" | "item"; highlight?: "category" | "item" | "series"; onItemClick?: (item: ChartItem<T>) => void; table?: "hidden" | "visible" | "none"; mostTableRows?: number; texts?: ChartTexts<T>; empty?: Content; placeholder?: Content; header?: Content
BasicLineChart p: patterns?: ChartPatternUse | ((series: ChartSeriesInfo) => ChartPatternUse); animationSpec?; seriesModifier?: ChartPartModifier<ChartSeriesInfo>; plotModifier?: ModifierChain; legendModifier?: ModifierChain; legendItemModifier?: ChartPartModifier<ChartLegendItem>
BasicLineChart p: tooltipModifier?: ModifierChain; tableModifier?: ModifierChain; cellModifier?: ModifierChain; modifier?; curve?: "linear" | "monotone" | "step" | "step-after" | "step-before"; points?: "active" | "all" | "none"; pointRadius?: number; symbols?: readonly ChartSymbol[]
BasicLineChart p: lineModifier?: ChartPartModifier; pointModifier?: ChartPartModifier
BasicPieChart(p)
BasicPieChart p: data: readonly T[]; label: (row: T) => string; value: (row: T) => number; contentDescription: string; id?: (row: T) => string; format?: ChartNumberFormat; innerRadius?: number; startAngle?: number; endAngle?: number; padAngle?: number; cornerRadius?: number
BasicPieChart p: sliceLabel?: (item: ChartItem<T>) => string | null; center?: Content; sliceModifier?: ChartPartModifier; sliceLabelModifier?: ChartPartModifier; centerModifier?: ModifierChain; summary?: string; state?: ChartState; height?: Size; isInteractive?: boolean
BasicPieChart p: legend?: "top" | "bottom" | "none"; legendItem?: (item: ChartLegendItem) => void; tooltip?: ((tooltip: ChartTooltip<T>) => void) | null; tooltipFor?: "category" | "item"; highlight?: "category" | "item" | "series"; onItemClick?: (item: ChartItem<T>) => void
BasicPieChart p: table?: "hidden" | "visible" | "none"; mostTableRows?: number; texts?: ChartTexts<T>; empty?: Content; placeholder?: Content; header?: Content; patterns?: ChartPatternUse | ((series: ChartSeriesInfo) => ChartPatternUse); animationSpec?
BasicPieChart p: seriesModifier?: ChartPartModifier<ChartSeriesInfo>; plotModifier?: ModifierChain; legendModifier?: ModifierChain; legendItemModifier?: ChartPartModifier<ChartLegendItem>; tooltipModifier?: ModifierChain; tableModifier?: ModifierChain; cellModifier?: ModifierChain; modifier?
BasicRadarChart(p)
BasicRadarChart p: data: readonly T[]; label: (row: T) => string; series: readonly RadarSeries<T>[]; contentDescription: string; min?: number; max?: number; rings?: number; ringShape?: "polygon" | "circle"; format?: ChartNumberFormat; points?: "active" | "all" | "none"; pointRadius?: number
BasicRadarChart p: gridModifier?: ModifierChain; labelModifier?: ModifierChain; ringLabelModifier?: ModifierChain; lineModifier?: ChartPartModifier; areaModifier?: ChartPartModifier; pointModifier?: ChartPartModifier; summary?: string; state?: ChartState; height?: Size; isInteractive?: boolean
BasicRadarChart p: legend?: "top" | "bottom" | "none"; legendItem?: (item: ChartLegendItem) => void; tooltip?: ((tooltip: ChartTooltip<T>) => void) | null; tooltipFor?: "category" | "item"; highlight?: "category" | "item" | "series"; onItemClick?: (item: ChartItem<T>) => void
BasicRadarChart p: table?: "hidden" | "visible" | "none"; mostTableRows?: number; texts?: ChartTexts<T>; empty?: Content; placeholder?: Content; header?: Content; patterns?: ChartPatternUse | ((series: ChartSeriesInfo) => ChartPatternUse); animationSpec?
BasicRadarChart p: seriesModifier?: ChartPartModifier<ChartSeriesInfo>; plotModifier?: ModifierChain; legendModifier?: ModifierChain; legendItemModifier?: ChartPartModifier<ChartLegendItem>; tooltipModifier?: ModifierChain; tableModifier?: ModifierChain; cellModifier?: ModifierChain; modifier?
BasicScatterChart(p)
BasicScatterChart p: series: readonly ScatterSeries<T>[]; x: (row: T) => ChartX; y: (row: T) => number | null; contentDescription: string; size?: (row: T) => number | null; label?: (row: T) => string; pointRadius?: number; maxPointRadius?: number; pointModifier?: ChartPartModifier
BasicScatterChart p: xAxis?: ChartXAxis; yAxis?: ChartYAxis; grid?: "x" | "y" | "both" | "none"; hasCursor?: boolean; references?: readonly ChartReferenceProps[]; gridModifier?: ChartPartModifier<ChartGridLine>; axisModifier?: ModifierChain; axisTitleModifier?: ModifierChain
BasicScatterChart p: axisLineModifier?: ModifierChain; tickSize?: number; cursorModifier?: ModifierChain; referenceModifier?: ModifierChain; referenceLabelModifier?: ModifierChain; summary?: string; state?: ChartState; height?: Size; isInteractive?: boolean; legend?: "top" | "bottom" | "none"
BasicScatterChart p: legendItem?: (item: ChartLegendItem) => void; tooltip?: ((tooltip: ChartTooltip<T>) => void) | null; tooltipFor?: "category" | "item"; highlight?: "category" | "item" | "series"; onItemClick?: (item: ChartItem<T>) => void; table?: "hidden" | "visible" | "none"
BasicScatterChart p: mostTableRows?: number; texts?: ChartTexts<T>; empty?: Content; placeholder?: Content; header?: Content; patterns?: ChartPatternUse | ((series: ChartSeriesInfo) => ChartPatternUse); animationSpec?; seriesModifier?: ChartPartModifier<ChartSeriesInfo>; plotModifier?: ModifierChain
BasicScatterChart p: legendModifier?: ModifierChain; legendItemModifier?: ChartPartModifier<ChartLegendItem>; tooltipModifier?: ModifierChain; tableModifier?: ModifierChain; cellModifier?: ModifierChain; modifier?
BasicSparkline(p)
BasicSparkline p: data: readonly (number | null)[]; contentDescription: string; kind?: "line" | "area" | "bar"; curve?: "linear" | "monotone" | "step" | "step-after" | "step-before"; min?: number; max?: number; height?: Size; lastPointRadius?: number; barRadius?: number; animationSpec?
BasicSparkline p: lineModifier?: ModifierChain; areaModifier?: ModifierChain; barModifier?: ModifierChain; pointModifier?: ModifierChain; modifier?
ChartAreas(p)
ChartAreas p: series?: readonly string[]; curve?: "linear" | "monotone" | "step" | "step-after" | "step-before"; modifier?
ChartAxis(options: { side: "bottom" | "end" | "start"; titleModifier?: ModifierChain; modifier? })
ChartAxisLine(options: { side: "bottom" | "end" | "start"; tickSize?: number; modifier? })
ChartBarLabels(p)
ChartBarLabels p: series?: readonly string[]; text?: (item: ChartItem<any>) => string | null; modifier?; maxSize?: number
ChartBars(p)
ChartBars p: series?: readonly string[]; modifier?; radius?: number; maxSize?: number; gap?: number; stackGap?: number
ChartCursor(options: { modifier? })
ChartGrid(options: { lines?: "x" | "y" | "both"; modifier? })
ChartLayer(options: { viewBox?: { width: number; height: number }; isClipped?: boolean; modifier? }, content: Content)
ChartLines(p)
ChartLines p: series?: readonly string[]; curve?: "linear" | "monotone" | "step" | "step-after" | "step-before"; modifier?
ChartPlaceholder(options: { kind?: "bar" | "line" | "point" | "ring"; modifier? })
ChartPoints(p)
ChartPoints p: series?: readonly string[]; show?: "active" | "all"; radius?: number; symbols?: readonly ChartSymbol[]; modifier?
ChartReference(options)
ChartReference options: y?: number | Between<number>; x?: ChartX | Between<ChartX>; axis?: "start" | "end"; label?: string; labelModifier?: ModifierChain; modifier?
ChartSwatch(options)
ChartSwatch options: symbol?: "circle" | "cross" | "diamond" | "square" | "star" | "triangle" | "triangle-down" | "x"; kind?: ChartSeriesInfo["kind"]; modifier?
```

## Composables that return a value

```text
rememberChartPlaces(): ChartPlaces
rememberChartState(options?: { initiallyHidden?: readonly string[] }): ChartState
```

## Functions, classes, and constants

```text
ChartState = class (hidden?: readonly string[])
ChartState: active, hidden
ChartState.highlight(target: { series: string | null; index: number | null })
ChartState.clear()
ChartState.isHidden(id: string): boolean
ChartState.hide(ids: string[])
ChartState.show(ids: string[])
ChartState.toggle(id: string)
arcPath(options): string
arcPath options: startAngle: number; endAngle: number; innerRadius: number; outerRadius: number; cornerRadius?: number; padAngle?: number
areaPath(points: readonly (ChartAreaPoint | null)[], curve?: "linear" | "monotone" | "step" | "step-after" | "step-before"): string
bandScale(options: { domain: readonly V[]; paddingInner?: number; paddingOuter?: number }): CategoryScale<V>
chartName(options): string
chartName options: title?: string; titleAs?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6"; description?: string; contentDescription?: string
linePath(points: readonly (ChartPoint | null)[], curve?: "linear" | "monotone" | "step" | "step-after" | "step-before"): string
linearScale(options: { domain: readonly [min: number, max: number] }): ChartScale<number>
logScale(options: { domain: readonly [min: number, max: number] }): ChartScale<number>
pointOnCircle(angle: number, radius: number): ChartPoint
pointScale(options: { domain: readonly V[]; padding?: number }): CategoryScale<V>
reducePoints(x: readonly number[], y: readonly (number | null | undefined)[], slices: number): number[]
stackValues(values: readonly (readonly (number | null | undefined)[])[], options?: { asPercent?: boolean; splitSigns?: boolean }): StackedValue[][]
symbolPath(symbol: "circle" | "cross" | "diamond" | "square" | "star" | "triangle" | "triangle-down" | "x", radius: number): string
timeScale(options: { domain: readonly [from: ChartTime, to: ChartTime] }): ChartScale<ChartTime>
```

## Types

```text
type AreaLook: areaModifier?: ChartPartModifier; curve?: "linear" | "monotone" | "step" | "step-after" | "step-before"; points?: "active" | "all" | "none"; pointRadius?: number; symbols?: readonly ChartSymbol[]; lineModifier?: ChartPartModifier; pointModifier?: ChartPartModifier
type AxesProps: contentDescription: string; xAxis?: ChartXAxis; yAxis?: ChartYAxis; grid?: "x" | "y" | "both" | "none"; hasCursor?: boolean; references?: readonly ChartReferenceProps[]; gridModifier?: ChartPartModifier<ChartGridLine>; axisModifier?: ModifierChain; axisTitleModifier?: ModifierChain
type AxesProps: axisLineModifier?: ModifierChain; tickSize?: number; cursorModifier?: ModifierChain; referenceModifier?: ModifierChain; referenceLabelModifier?: ModifierChain; summary?: string; state?: ChartState; height?: Size; isInteractive?: boolean; legend?: "top" | "bottom" | "none"
type AxesProps: legendItem?: (item: ChartLegendItem) => void; tooltip?: ((tooltip: ChartTooltip<T>) => void) | null; tooltipFor?: "category" | "item"; highlight?: "category" | "item" | "series"; onItemClick?: (item: ChartItem<T>) => void; table?: "hidden" | "visible" | "none"; mostTableRows?: number
type AxesProps: texts?: ChartTexts<T>; empty?: Content; placeholder?: Content; header?: Content; patterns?: ChartPatternUse | ((series: ChartSeriesInfo) => ChartPatternUse); animationSpec?; seriesModifier?: ChartPartModifier<ChartSeriesInfo>; plotModifier?: ModifierChain
type AxesProps: legendModifier?: ModifierChain; legendItemModifier?: ChartPartModifier<ChartLegendItem>; tooltipModifier?: ModifierChain; tableModifier?: ModifierChain; cellModifier?: ModifierChain; modifier?
type BandScaleOptions: domain: readonly V[]; paddingInner?: number; paddingOuter?: number
type BarLook: barModifier?: ChartPartModifier; barRadius?: number; maxBarSize?: number; barGap?: number; stackGap?: number; barLabel?: boolean | ((item: ChartItem<T>) => string | null); barLabelModifier?: ChartPartModifier<ChartBarLabelState>
type CategoryScale: positionAt(index: number): number; indexAt(position: number): number
type ChartAreaPoint: y0: number; x: number; y: number
type ChartAxisLineProps: side: "bottom" | "end" | "start"; tickSize?: number; modifier?
type ChartAxisProps: side: "bottom" | "end" | "start"; titleModifier?: ModifierChain; modifier?
type ChartBarLabelState: isInside: boolean; series: ChartSeriesInfo; index: number | null; isActive: boolean; isFaded: boolean
type ChartCursorProps: modifier?
type ChartCurve = "linear" | "monotone" | "step" | "step-before" | "step-after"
type ChartGridLine: axis: "x" | "y"; value: unknown; isZero: boolean
type ChartGridProps: lines?: "x" | "y" | "both"; modifier?
type ChartHighlight = "series" | "category" | "item"
type ChartItem: series: ChartSeriesInfo; index: number; row: T; label: string; value: number | null; valueText: string; share?: number
type ChartItemState: series: ChartSeriesInfo; index: number | null; isActive: boolean; isFaded: boolean
type ChartLayerProps: viewBox?: { width: number; height: number }; isClipped?: boolean; modifier?
type ChartLegendItem: isHidden: boolean; isFaded: boolean; modifier: ModifierChain; id: string; name: string; index: number; count: number; kind?: "bar" | "line" | "area" | "point" | "slice"; symbol?: "circle" | "cross" | "diamond" | "square" | "star" | "triangle" | "triangle-down" | "x"
type ChartNumberFormat = Intl.NumberFormatOptions | ((value: number, place: "axis" | "value") => string)
type ChartPartModifier = ModifierChain | ((state: S) => ModifierChain | undefined)
type ChartPatternUse = "contrast" | "always" | "none"
type ChartPlaceholderProps: kind?: "bar" | "line" | "point" | "ring"; modifier?
type ChartPlaces: state: ChartState; series: readonly ChartSeriesInfo[]; isHorizontal: boolean; positionOfX: (value: ChartX) => number; bandwidth: number; positionOfY: (value: number, axis?: "start" | "end") => number; stateOf: (series: ChartSeriesInfo, index: number | null) => ChartItemState
type ChartPoint: x: number; y: number
type ChartProps: contentDescription: string; summary?: string; state?: ChartState; height?: Size; isInteractive?: boolean; legend?: "top" | "bottom" | "none"; legendItem?: (item: ChartLegendItem) => void; tooltip?: ((tooltip: ChartTooltip<T>) => void) | null; tooltipFor?: "category" | "item"
type ChartProps: highlight?: "category" | "item" | "series"; onItemClick?: (item: ChartItem<T>) => void; table?: "hidden" | "visible" | "none"; mostTableRows?: number; texts?: ChartTexts<T>; empty?: Content; placeholder?: Content; header?: Content
type ChartProps: patterns?: ChartPatternUse | ((series: ChartSeriesInfo) => ChartPatternUse); animationSpec?; seriesModifier?: ChartPartModifier<ChartSeriesInfo>; plotModifier?: ModifierChain; legendModifier?: ModifierChain; legendItemModifier?: ChartPartModifier<ChartLegendItem>
type ChartProps: tooltipModifier?: ModifierChain; tableModifier?: ModifierChain; cellModifier?: ModifierChain; modifier?
type ChartScale: readonly kind: "linear" | "log" | "time" | "band" | "point"; positionOf(value: V): number; valueAt(position: number): V; readonly bandwidth: number; ticks(count?: number): ChartTick<V>[]
type ChartSeries: name: string; value: (row: T) => number | null | undefined; id?: string; kind?: "bar" | "line" | "area"; stack?: string; axis?: "start" | "end"; curve?: "linear" | "monotone" | "step" | "step-after" | "step-before"; modifier?
type ChartSeriesInfo: id: string; name: string; index: number; count: number; kind?: "bar" | "line" | "area" | "point" | "slice"; symbol?: "circle" | "cross" | "diamond" | "square" | "star" | "triangle" | "triangle-down" | "x"
type ChartSide = "bottom" | "start" | "end"
type ChartStateOptions: initiallyHidden?: readonly string[]
type ChartSymbol = "circle" | "square" | "diamond" | "triangle" | "cross" | "triangle-down" | "x" | "star"
type ChartTarget: series: string | null; index: number | null
type ChartTexts: item?: (item: ChartItem<T>) => string; noValue?: string; roleDescription?: string; category?: string; shortened?: (shown: number, all: number) => string
type ChartTick: value: V; position: number; level: number
type ChartTime = LocalDate | LocalDateTime
type ChartTooltip: label: string; items: readonly ChartItem<T>[]; active: ChartItem<T> | null; modifierOf: (series: ChartSeriesInfo) => ModifierChain
type ChartWithoutLook = Omit<P, Exclude<LookOption, SingleOption> | DrawnByLook>
type ChartX = string | number
type ChartXAxis: scale?: "band" | "point" | "linear" | "log" | "time"; min?: ChartX; max?: ChartX; format?: DateFormat | ChartNumberFormat | ((value: never, place: "axis" | "value") => string); whenNarrow?: "auto" | "fewer" | "turned" | "shortened"; bandPadding?: number; title?: string
type ChartXAxis: tickCount?: number; isVisible?: boolean
type ChartYAxis: scale?: "linear" | "log"; min?: number; max?: number; includeZero?: boolean; format?: ChartNumberFormat; title?: string; tickCount?: number; isVisible?: boolean
type DressedDataChartProps: loading?: boolean; empty?: string | Content; seriesColor?: (series: ChartSeriesInfo) => string | undefined; title?: string; titleAs?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6"; description?: string; contentDescription?: string
type LineLook: curve?: "linear" | "monotone" | "step" | "step-after" | "step-before"; points?: "active" | "all" | "none"; pointRadius?: number; symbols?: readonly ChartSymbol[]; lineModifier?: ChartPartModifier; pointModifier?: ChartPartModifier
type LinearScaleOptions: domain: readonly [min: number, max: number]
type LogScaleOptions: domain: readonly [min: number, max: number]
type PointScaleOptions: domain: readonly V[]; padding?: number
type RadarSeries: name: string; value: (row: T) => number | null | undefined; id?: string; modifier?
type ScatterSeries: name: string; data: readonly T[]; id?: string; symbol?: "circle" | "cross" | "diamond" | "square" | "star" | "triangle" | "triangle-down" | "x"; modifier?
type SeriesChartProps: data: readonly T[]; x: (row: T) => ChartX; series: readonly ChartSeries<T>[]; contentDescription: string; stacked?: boolean | "percent"; endAxis?: ChartYAxis; xAxis?: ChartXAxis; yAxis?: ChartYAxis; grid?: "x" | "y" | "both" | "none"; hasCursor?: boolean
type SeriesChartProps: references?: readonly ChartReferenceProps[]; gridModifier?: ChartPartModifier<ChartGridLine>; axisModifier?: ModifierChain; axisTitleModifier?: ModifierChain; axisLineModifier?: ModifierChain; tickSize?: number; cursorModifier?: ModifierChain; referenceModifier?: ModifierChain
type SeriesChartProps: referenceLabelModifier?: ModifierChain; summary?: string; state?: ChartState; height?: Size; isInteractive?: boolean; legend?: "top" | "bottom" | "none"; legendItem?: (item: ChartLegendItem) => void; tooltip?: ((tooltip: ChartTooltip<T>) => void) | null
type SeriesChartProps: tooltipFor?: "category" | "item"; highlight?: "category" | "item" | "series"; onItemClick?: (item: ChartItem<T>) => void; table?: "hidden" | "visible" | "none"; mostTableRows?: number; texts?: ChartTexts<T>; empty?: Content; placeholder?: Content; header?: Content
type SeriesChartProps: patterns?: ChartPatternUse | ((series: ChartSeriesInfo) => ChartPatternUse); animationSpec?; seriesModifier?: ChartPartModifier<ChartSeriesInfo>; plotModifier?: ModifierChain; legendModifier?: ModifierChain; legendItemModifier?: ChartPartModifier<ChartLegendItem>
type SeriesChartProps: tooltipModifier?: ModifierChain; tableModifier?: ModifierChain; cellModifier?: ModifierChain; modifier?
type StackOptions: asPercent?: boolean; splitSigns?: boolean
type StackedValue = readonly [from: number, to: number] | null
type TimeScaleOptions: domain: readonly [from: ChartTime, to: ChartTime]
```

Types of options that are written out above: ArcShape, BasicAreaChartProps, BasicBarChartProps, BasicChartProps, BasicGaugeProps, BasicLineChartProps, BasicPieChartProps, BasicRadarChartProps, BasicScatterChartProps, BasicSparklineProps, ChartAreasProps, ChartAxisLook, ChartBarLabelsProps, ChartBarsProps, ChartLinesProps, ChartPointsProps, ChartReferenceProps, ChartSwatchProps, DressedChartProps
