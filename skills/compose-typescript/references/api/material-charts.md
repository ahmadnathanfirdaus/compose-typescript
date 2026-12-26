# compose-typescript/material/charts

## Composables

```text
AreaChart(props)
AreaChart props: data: readonly T[]; x: (row: T) => ChartX; series: readonly ChartSeries<T>[]; modifier?; summary?: string; state?: ChartState; height?: Size; isInteractive?: boolean; legend?: "top" | "bottom" | "none"; legendItem?: (item: ChartLegendItem) => void
AreaChart props: tooltip?: ((tooltip: ChartTooltip<T>) => void) | null; tooltipFor?: "category" | "item"; highlight?: "category" | "item" | "series"; onItemClick?: (item: ChartItem<T>) => void; table?: "hidden" | "visible" | "none"; mostTableRows?: number; texts?: ChartTexts<T>; animationSpec?
AreaChart props: xAxis?: ChartXAxis; yAxis?: ChartYAxis; grid?: "x" | "y" | "both" | "none"; hasCursor?: boolean; references?: readonly ChartReferenceProps[]; curve?: "linear" | "monotone" | "step" | "step-after" | "step-before"; points?: "active" | "all" | "none"; pointRadius?: number
AreaChart props: pointModifier?: ChartPartModifier; stacked?: boolean | "percent"; endAxis?: ChartYAxis; loading?: boolean; empty?: string | Content; seriesColor?: (series: ChartSeriesInfo) => string | undefined; title?: string; titleAs?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6"; description?: string
AreaChart props: contentDescription?: string; shape?; textStyle?; contentPadding?; colors?: { axis?, container?, content?, cursor?, grid?, label?, legend?, legendContent?, placeholder?, reference?, tooltip?, tooltipContent? }
AreaChart props: parts?: { area?, axis?, axisTitle?, cell?, cursor?, description?, grid?, legend?, legendItem?, line?, plot?, point?, reference?, referenceLabel?, table?, title?, tooltip? }; palette?: readonly string[]; patterns?: "always" | "contrast" | "none"
BarChart(props)
BarChart props: data: readonly T[]; x: (row: T) => ChartX; series: readonly ChartSeries<T>[]; modifier?; summary?: string; state?: ChartState; height?: Size; isInteractive?: boolean; legend?: "top" | "bottom" | "none"; legendItem?: (item: ChartLegendItem) => void
BarChart props: tooltip?: ((tooltip: ChartTooltip<T>) => void) | null; tooltipFor?: "category" | "item"; highlight?: "category" | "item" | "series"; onItemClick?: (item: ChartItem<T>) => void; table?: "hidden" | "visible" | "none"; mostTableRows?: number; texts?: ChartTexts<T>; animationSpec?
BarChart props: xAxis?: ChartXAxis; yAxis?: ChartYAxis; grid?: "x" | "y" | "both" | "none"; hasCursor?: boolean; references?: readonly ChartReferenceProps[]; barModifier?: ChartPartModifier; barRadius?: number; maxBarSize?: number; barGap?: number; stackGap?: number; stacked?: boolean | "percent"
BarChart props: endAxis?: ChartYAxis; orientation?: "vertical" | "horizontal"; loading?: boolean; empty?: string | Content; seriesColor?: (series: ChartSeriesInfo) => string | undefined; title?: string; titleAs?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6"; description?: string
BarChart props: contentDescription?: string; valueLabels?: boolean | ((item: ChartItem<T>) => string | null); shape?; textStyle?; contentPadding?; colors?: { axis?, container?, content?, cursor?, grid?, label?, legend?, legendContent?, placeholder?, reference?, tooltip?, tooltipContent? }
BarChart props: parts?: { axis?, axisTitle?, bar?, cell?, cursor?, description?, grid?, legend?, legendItem?, plot?, reference?, referenceLabel?, table?, title?, tooltip?, valueLabel? }; palette?: readonly string[]; patterns?: "always" | "contrast" | "none"
ComboChart(props)
ComboChart props: data: readonly T[]; x: (row: T) => ChartX; series: readonly ChartSeries<T>[]; modifier?; summary?: string; state?: ChartState; height?: Size; isInteractive?: boolean; legend?: "top" | "bottom" | "none"; legendItem?: (item: ChartLegendItem) => void
ComboChart props: tooltip?: ((tooltip: ChartTooltip<T>) => void) | null; tooltipFor?: "category" | "item"; highlight?: "category" | "item" | "series"; onItemClick?: (item: ChartItem<T>) => void; table?: "hidden" | "visible" | "none"; mostTableRows?: number; texts?: ChartTexts<T>; animationSpec?
ComboChart props: xAxis?: ChartXAxis; yAxis?: ChartYAxis; grid?: "x" | "y" | "both" | "none"; hasCursor?: boolean; references?: readonly ChartReferenceProps[]; barModifier?: ChartPartModifier; barRadius?: number; maxBarSize?: number; barGap?: number; stackGap?: number
ComboChart props: curve?: "linear" | "monotone" | "step" | "step-after" | "step-before"; points?: "active" | "all" | "none"; pointRadius?: number; pointModifier?: ChartPartModifier; stacked?: boolean | "percent"; endAxis?: ChartYAxis; orientation?: "vertical" | "horizontal"; loading?: boolean
ComboChart props: empty?: string | Content; seriesColor?: (series: ChartSeriesInfo) => string | undefined; title?: string; titleAs?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6"; description?: string; contentDescription?: string; valueLabels?: boolean | ((item: ChartItem<T>) => string | null); shape?
ComboChart props: textStyle?; contentPadding?; colors?: { axis?, container?, content?, cursor?, grid?, label?, legend?, legendContent?, placeholder?, reference?, tooltip?, tooltipContent? }
ComboChart props: parts?: { area?, axis?, axisTitle?, bar?, cell?, cursor?, description?, grid?, legend?, legendItem?, line?, plot?, point?, reference?, referenceLabel?, table?, title?, tooltip?, valueLabel? }; palette?: readonly string[]; patterns?: "always" | "contrast" | "none"
Gauge(props)
Gauge props: value: number; modifier?; min?: number; max?: number; valueText?: string; format?: ChartNumberFormat; startAngle?: number; endAngle?: number; thickness?: number; cornerRadius?: number; height?: Size; center?: (valueText: string) => void; animationSpec?; title?: string
Gauge props: titleAs?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6"; description?: string; contentDescription?: string; shape?; textStyle?; contentPadding?; colors?: { container?, content?, indicator?, label?, track? }; parts?: { center?, description?, indicator?, title?, track? }
LineChart(props)
LineChart props: data: readonly T[]; x: (row: T) => ChartX; series: readonly ChartSeries<T>[]; modifier?; summary?: string; state?: ChartState; height?: Size; isInteractive?: boolean; legend?: "top" | "bottom" | "none"; legendItem?: (item: ChartLegendItem) => void
LineChart props: tooltip?: ((tooltip: ChartTooltip<T>) => void) | null; tooltipFor?: "category" | "item"; highlight?: "category" | "item" | "series"; onItemClick?: (item: ChartItem<T>) => void; table?: "hidden" | "visible" | "none"; mostTableRows?: number; texts?: ChartTexts<T>; animationSpec?
LineChart props: xAxis?: ChartXAxis; yAxis?: ChartYAxis; grid?: "x" | "y" | "both" | "none"; hasCursor?: boolean; references?: readonly ChartReferenceProps[]; curve?: "linear" | "monotone" | "step" | "step-after" | "step-before"; points?: "active" | "all" | "none"; pointRadius?: number
LineChart props: pointModifier?: ChartPartModifier; stacked?: boolean | "percent"; endAxis?: ChartYAxis; loading?: boolean; empty?: string | Content; seriesColor?: (series: ChartSeriesInfo) => string | undefined; title?: string; titleAs?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6"; description?: string
LineChart props: contentDescription?: string; shape?; textStyle?; contentPadding?; colors?: { axis?, container?, content?, cursor?, grid?, label?, legend?, legendContent?, placeholder?, reference?, tooltip?, tooltipContent? }
LineChart props: parts?: { axis?, axisTitle?, cell?, cursor?, description?, grid?, legend?, legendItem?, line?, plot?, point?, reference?, referenceLabel?, table?, title?, tooltip? }; palette?: readonly string[]; patterns?: "always" | "contrast" | "none"
PieChart(props)
PieChart props: data: readonly T[]; label: (row: T) => string; value: (row: T) => number; sliceModifier?: ChartPartModifier; modifier?; summary?: string; state?: ChartState; height?: Size; isInteractive?: boolean; legend?: "top" | "bottom" | "none"; legendItem?: (item: ChartLegendItem) => void
PieChart props: tooltip?: ((tooltip: ChartTooltip<T>) => void) | null; tooltipFor?: "category" | "item"; highlight?: "category" | "item" | "series"; onItemClick?: (item: ChartItem<T>) => void; table?: "hidden" | "visible" | "none"; mostTableRows?: number; texts?: ChartTexts<T>; animationSpec?
PieChart props: id?: (row: T) => string; format?: ChartNumberFormat; innerRadius?: number; startAngle?: number; endAngle?: number; padAngle?: number; cornerRadius?: number; center?: Content; loading?: boolean; empty?: string | Content; seriesColor?: (series: ChartSeriesInfo) => string | undefined
PieChart props: title?: string; titleAs?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6"; description?: string; contentDescription?: string; valueLabels?: boolean | ((item: ChartItem<T>) => string | null); shape?; textStyle?; contentPadding?
PieChart props: colors?: { axis?, container?, content?, cursor?, grid?, label?, legend?, legendContent?, placeholder?, reference?, tooltip?, tooltipContent? }; parts?: { cell?, center?, description?, legend?, legendItem?, plot?, slice?, table?, title?, tooltip?, valueLabel? }
PieChart props: palette?: readonly string[]; patterns?: "always" | "contrast" | "none"
RadarChart(props)
RadarChart props: data: readonly T[]; label: (row: T) => string; series: readonly RadarSeries<T>[]; modifier?; summary?: string; state?: ChartState; height?: Size; isInteractive?: boolean; legend?: "top" | "bottom" | "none"; legendItem?: (item: ChartLegendItem) => void
RadarChart props: tooltip?: ((tooltip: ChartTooltip<T>) => void) | null; tooltipFor?: "category" | "item"; highlight?: "category" | "item" | "series"; onItemClick?: (item: ChartItem<T>) => void; table?: "hidden" | "visible" | "none"; mostTableRows?: number; texts?: ChartTexts<T>; animationSpec?
RadarChart props: min?: number; max?: number; rings?: number; ringShape?: "polygon" | "circle"; format?: ChartNumberFormat; points?: "active" | "all" | "none"; pointRadius?: number; pointModifier?: ChartPartModifier; loading?: boolean; empty?: string | Content
RadarChart props: seriesColor?: (series: ChartSeriesInfo) => string | undefined; title?: string; titleAs?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6"; description?: string; contentDescription?: string; shape?; textStyle?; contentPadding?
RadarChart props: colors?: { axis?, container?, content?, cursor?, grid?, label?, legend?, legendContent?, placeholder?, reference?, tooltip?, tooltipContent? }; parts?: { area?, axis?, cell?, description?, grid?, legend?, legendItem?, line?, plot?, point?, table?, title?, tooltip? }
RadarChart props: palette?: readonly string[]; patterns?: "always" | "contrast" | "none"
ScatterChart(props)
ScatterChart props: series: readonly ScatterSeries<T>[]; x: (row: T) => ChartX; y: (row: T) => number | null; modifier?; summary?: string; state?: ChartState; height?: Size; isInteractive?: boolean; legend?: "top" | "bottom" | "none"; legendItem?: (item: ChartLegendItem) => void
ScatterChart props: tooltip?: ((tooltip: ChartTooltip<T>) => void) | null; tooltipFor?: "category" | "item"; highlight?: "category" | "item" | "series"; onItemClick?: (item: ChartItem<T>) => void; table?: "hidden" | "visible" | "none"; mostTableRows?: number; texts?: ChartTexts<T>; animationSpec?
ScatterChart props: xAxis?: ChartXAxis; yAxis?: ChartYAxis; grid?: "x" | "y" | "both" | "none"; hasCursor?: boolean; references?: readonly ChartReferenceProps[]; size?: (row: T) => number | null; label?: (row: T) => string; pointRadius?: number; maxPointRadius?: number
ScatterChart props: pointModifier?: ChartPartModifier; loading?: boolean; empty?: string | Content; seriesColor?: (series: ChartSeriesInfo) => string | undefined; title?: string; titleAs?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6"; description?: string; contentDescription?: string; shape?; textStyle?
ScatterChart props: contentPadding?; colors?: { axis?, container?, content?, cursor?, grid?, label?, legend?, legendContent?, placeholder?, reference?, tooltip?, tooltipContent? }
ScatterChart props: parts?: { axis?, axisTitle?, cell?, cursor?, description?, grid?, legend?, legendItem?, plot?, point?, reference?, referenceLabel?, table?, title?, tooltip? }; palette?: readonly string[]; patterns?: "always" | "contrast" | "none"
Sparkline(props)
Sparkline props: contentDescription: string; data: readonly (number | null)[]; loading?: boolean; modifier?; kind?: "line" | "area" | "bar"; curve?: "linear" | "monotone" | "step" | "step-after" | "step-before"; min?: number; max?: number; height?: Size; lastPointRadius?: number; barRadius?: number
Sparkline props: animationSpec?; barModifier?: ModifierChain; pointModifier?: ModifierChain; shape?; textStyle?; contentPadding?; colors?: { container?, indicator?, placeholder? }; parts?: { area?, bar?, line?, point? }
```

## Functions, classes, and constants

```text
chartColors: readonly string[]
```

## Types

```text
type AreaChartParts = AxesParts | "line" | "area" | "point"
type AxesParts = ChartParts | "axis" | "axisTitle" | "grid" | "cursor" | "reference" | "referenceLabel"
type BarChartParts = AxesParts | "bar" | "valueLabel"
type ChartColors = "container" | "content" | "label" | "grid" | "axis" | "cursor" | "tooltip" | "tooltipContent" | "legend" | "legendContent" | "reference" | "placeholder"
type ChartLook: shape?; textStyle?; contentPadding?; colors?: { axis?, container?, content?, cursor?, grid?, label?, legend?, legendContent?, placeholder?, reference?, tooltip?, tooltipContent? }; parts?: { cell?, description?, legend?, legendItem?, plot?, table?, title?, tooltip? }
type ChartLook: palette?: readonly string[]; patterns?: "always" | "contrast" | "none"
type ChartParts = "title" | "description" | "plot" | "legend" | "legendItem" | "tooltip" | "table" | "cell"
type ComboChartParts = AxesParts | "bar" | "valueLabel" | "line" | "area" | "point"
type GaugeColors = "container" | "content" | "label" | "indicator" | "track"
type GaugeParts = "title" | "description" | "indicator" | "track" | "center"
type LineChartParts = AxesParts | "line" | "point"
type PieChartParts = ChartParts | "slice" | "valueLabel" | "center"
type RadarChartParts = ChartParts | "axis" | "grid" | "line" | "area" | "point"
type ScatterChartParts = AxesParts | "point"
type SparklineColors = "container" | "indicator" | "placeholder"
type SparklineParts = "line" | "area" | "bar" | "point"
type ValueLabels: valueLabels?: boolean | ((item: ChartItem<T>) => string | null)
```

Types of options that are written out above: AreaChartLook, AreaChartProps, BarChartLook, BarChartProps, ComboChartLook, ComboChartProps, GaugeLook, GaugeProps, LineChartLook, LineChartProps, PieChartLook, PieChartProps, RadarChartLook, RadarChartProps, ScatterChartLook, ScatterChartProps, SparklineLook, SparklineProps
