import { Element, Modifier, key, rememberLocale, type Content, type ModifierChain } from "../../framework.ts";
import { pressReset } from "../../building-blocks/index.ts";
import {
  chartName, ChartPlaceholder, ChartSwatch, type AxesProps, type ChartItem, type ChartLegendItem, type ChartPatternUse, type ChartPlaceholderProps, type ChartProps, type ChartSeriesInfo, type ChartSymbol,
  type ChartTooltip, type DressedChartProps, type DressedDataChartProps,
} from "../../charts/index.ts";
import { Text } from "../text/text.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { floating, heldDown, raised } from "../look/relief.ts";
import { motionOf } from "../overlay/theme-speed.ts";
import { readableOn } from "../theme/color-from-accent.ts";
import { Colors, Motion, Shapes, Sizes, Spacing, Typography } from "../theme/theme.ts";
import { chartColors, useChartColors } from "./palette.ts";

/**
 * `container` is what lies behind the whole chart. By default nothing does, and the chart is made for a card. `label` is for axes and all quieter text, `axis` for
 * the zero line, and `cursor` for the mark at the pointer.
 */
export type ChartColors = "container" | "content" | "label" | "grid" | "axis" | "cursor" | "tooltip" | "tooltipContent" | "legend" | "legendContent" | "reference" | "placeholder";
export type ChartParts = "title" | "description" | "plot" | "legend" | "legendItem" | "tooltip" | "table" | "cell";
/** What charts with axes have besides. */
export type AxesParts = ChartParts | "axis" | "axisTitle" | "grid" | "cursor" | "reference" | "referenceLabel";

interface SeriesLook {
  /** Colors of the series, in their order. By default eight that go with the accent of the theme and can be told apart. After the last one they begin again, with a pattern. */
  palette?: readonly string[];
  /** Patterns on bars and slices, and dashes for lines. Default: "contrast", for people who asked for more contrast, contrast themes, and print */
  patterns?: ChartPatternUse;
}
/** For all kinds of charts at once, in a theme: `components: { chart: { palette: [...] } }`. */
export interface ChartLook extends Look<ChartColors, ChartParts>, SeriesLook {}
export interface AxesChartLook extends Look<ChartColors, AxesParts>, SeriesLook {}
declare module "../look/customize.ts" {
  interface ComponentLooks { chart: ChartLook }
}
/** What is said about all charts, below what is said about one kind. */
export const withChartLook = <P extends object>(p: P): P => ({ ...p, ...lookFor("chart", p as ChartLook) });

/** One shape for each series, so nobody has to tell colors apart. */
export const SYMBOLS: readonly ChartSymbol[] = ["circle", "square", "triangle", "diamond", "cross", "triangle-down", "star", "x"];

const SMALL = Modifier.css({ "font-size": Typography.labelSmall.fontSize as string, "line-height": "1.35", "font-variant-numeric": "tabular-nums" });
const FADES = Modifier.transition(`opacity ${Motion.fast} ease-out`);
/** For shapes: the others step back a little. */
export const fades = (isFaded: boolean): ModifierChain => (isFaded ? FADES.css({ opacity: "0.45" }) : FADES);
/** What lies right behind the shapes, for the ring around points. */
export const surfaceOf = ({ colors }: { colors?: ChartLook["colors"] }): string => colors?.container ?? Colors.surface;
/** Numbers on a shape. Before this, the text has the color of the shape. */
export const onSeries = (): ModifierChain => Modifier.attr("data-ui-on-series", "").color(readableOn("currentColor")).css({ "font-weight": "600" });

export const colorOfSeries = (p: SeriesLook & Pick<DressedDataChartProps, "seriesColor">, series: ChartSeriesInfo): ModifierChain => {
  const palette = p.palette?.length ? p.palette : chartColors;
  return Modifier.attr("data-ui-series", series.index % palette.length).color(p.seriesColor?.(series) ?? palette[series.index % palette.length]);
};

/** A title and what is below it. */
export const heading = (p: DressedChartProps & ChartLook): Content | undefined => {
  const { title, description, colors = {}, parts = {} } = p;
  if (!title && !description) return undefined;
  return () => Element("figcaption", { modifier: Modifier.css({ display: "grid", gap: "2px", "margin-bottom": Spacing.medium }) }, () => {
    if (title) Text(title, { as: p.titleAs ?? "p", style: Typography.titleSmall, modifier: Modifier.color(colors.content ?? "inherit").overrideWith(parts.title) });
    if (description) Text(description, { as: "p", style: Typography.bodySmall, modifier: Modifier.color(colors.label ?? Colors.muted).overrideWith(parts.description) });
  });
};
/** The outermost element. */
export const chartBox = (p: ChartLook & { modifier?: ModifierChain }): ModifierChain => {
  useChartColors();
  const { container, content } = p.colors ?? {};
  let own = SMALL;
  if (container) own = own.background(container).color(content ?? readableOn(container));
  else if (content) own = own.color(content);
  return own.overrideWith(lookModifier(p)).overrideWith(p.modifier);
};

const LEGEND_KEY = Modifier.css({ gap: "6px", "min-height": "30px", "white-space": "nowrap" }).padding({ horizontal: 10, vertical: 2 });
/** A key that is up shows its series. Pressed down, the series is hidden. */
const legendKey = (p: ChartLook & { isInteractive?: boolean }) => ({ isHidden }: ChartLegendItem): ModifierChain => {
  const { colors = {}, parts = {} } = p;
  const text = Modifier.css({ "font-size": "inherit", "font-weight": "500", "line-height": "1.35", "font-family": "inherit" });
  if (p.isInteractive === false) return text.color(colors.legendContent ?? "inherit").css({ display: "inline-flex", "align-items": "center", gap: "6px" }).overrideWith(parts.legendItem);
  const face = raised({ color: colors.legend, contentColor: colors.legendContent, height: Sizes.edgeSmall, shape: Shapes.extraSmall });
  return pressReset().then(LEGEND_KEY).then(text).then(face).overrideWith(isHidden ? heldDown(Colors.tray, Colors.muted) : undefined).overrideWith(parts.legendItem);
};
const legendContent = ({ name, kind, symbol, isHidden, modifier }: ChartLegendItem): void => {
  ChartSwatch({ kind, symbol, modifier: Modifier.css({ "border-radius": "2px", overflow: "hidden" }).then(modifier).css({ opacity: isHidden ? "0.35" : "1" }) });
  Element(isHidden ? "s" : "span", { text: name });
};

const tooltipBox = ({ colors = {}, parts = {} }: ChartLook): ModifierChain => {
  const look = floating(colors.tooltip, Shapes.small).padding({ horizontal: 12, vertical: 8 }).css({ display: "grid", "grid-template-columns": "auto minmax(0,1fr) auto", gap: "4px 8px", "align-items": "center", "z-index": "2" });
  const text = colors.tooltipContent ?? (colors.tooltip ? readableOn(colors.tooltip) : Colors.onSurface);
  return look.color(text).overrideWith(parts.tooltip);
};
const wide = Modifier.css({ "grid-column": "1 / -1", "font-weight": "650" });
const TooltipContent = ({ label, items, active, modifierOf }: ChartTooltip<any>): void => {
  const locale = rememberLocale();
  // A slice has the same name as its category.
  if (items.some(({ series }) => series.name !== label)) Element("div", { modifier: wide, text: label });
  for (const item of items) key(item.series.id, () => TooltipRow(item, items.length > 1 && item.series.id === active?.series.id, modifierOf(item.series), locale));
};
const TooltipRow = ({ series, valueText, share }: ChartItem<any>, isActive: boolean, look: ModifierChain, locale: string): void => {
  const part = share === undefined ? "" : ` (${new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 }).format(share).replace(/\s/g, "\u00a0")})`;
  ChartSwatch({ kind: series.kind, symbol: series.symbol, modifier: look });
  Element("span", { modifier: Modifier.css({ opacity: isActive ? "1" : "0.8", "font-weight": isActive ? "600" : "400" }), text: series.name });
  Element("span", { modifier: Modifier.css({ "font-weight": "650", "text-align": "end" }), text: valueText + part });
};

const useCells = ({ colors = {}, parts = {} }: ChartLook) => ({
  tableModifier: Modifier.css({ "border-collapse": "collapse", width: "100%", "margin-top": Spacing.medium }).overrideWith(parts.table),
  cellModifier: Modifier.padding({ horizontal: 8, vertical: 6 }).css({ "text-align": "start", "font-weight": "400", "border-bottom": `1px solid ${colors.grid ?? Colors.outline}` }).overrideWith(parts.cell),
});

/** Everything that all charts with data have in common, as options of their Basic chart. */
export const dress = <T>(p: ChartLook & DressedDataChartProps & Pick<ChartProps<T>, "modifier" | "isInteractive" | "legendItem" | "tooltip" | "animationSpec">, kind: ChartPlaceholderProps["kind"], hasData: boolean) => {
  const { colors = {}, parts = {}, empty, loading } = p;
  const isWaiting = loading && !hasData;
  const colorCount = p.palette?.length || chartColors.length;
  return {
    contentDescription: chartName(p),
    modifier: loading ? chartBox(p).attr("aria-busy", "true") : chartBox(p),
    header: heading(p),
    seriesModifier: (series: ChartSeriesInfo) => colorOfSeries(p, series),
    // After the last color they begin again, and then a pattern is all that tells two series apart.
    patterns: ({ index }: ChartSeriesInfo): ChartPatternUse => (index < colorCount ? p.patterns ?? "contrast" : "always"),
    legendModifier: Modifier.css({ gap: `max(8px, calc(${Sizes.touch} - 32px)) 8px`, "margin-bottom": Spacing.medium }).overrideWith(parts.legend),
    legendItemModifier: legendKey(p), legendItem: p.legendItem ?? legendContent,
    tooltip: p.tooltip === undefined ? TooltipContent : p.tooltip, tooltipModifier: tooltipBox(p),
    ...useCells(p),
    plotModifier: FADES.css({ "outline-offset": "4px", "border-radius": Shapes.extraSmall, ...(loading && hasData && { opacity: "0.5" }) }).overrideWith(parts.plot),
    placeholder: isWaiting ? () => ChartPlaceholder({ kind, modifier: Modifier.color(colors.placeholder ?? Colors.surfaceVariant) }) : undefined,
    empty: typeof empty === "string" ? () => Text(empty, { as: "p", modifier: Modifier.color(colors.label ?? Colors.muted).css({ "text-align": "center" }) }) : empty,
    animationSpec: motionOf(p, "slow"),
  };
};

/** What charts with axes have in common besides. */
export const dressAxes = (p: AxesChartLook) => {
  const { colors = {}, parts = {} } = p;
  const label = colors.label ?? Colors.muted;
  const reference = colors.reference ?? Colors.onSurface;
  return {
    gridModifier: ({ isZero }: { isZero: boolean }) => Modifier.color(isZero ? colors.axis ?? Colors.controlOutline : colors.grid ?? Colors.outline).css({ "stroke-opacity": "1" }).overrideWith(parts.grid),
    axisModifier: Modifier.color(label).overrideWith(parts.axis),
    axisTitleModifier: Modifier.color(label).padding(4).overrideWith(parts.axisTitle),
    cursorModifier: Modifier.color(colors.cursor ?? Colors.onSurface).css({ "stroke-opacity": "0.55" }).overrideWith(parts.cursor),
    referenceModifier: Modifier.color(reference).css({ "stroke-dasharray": "6 4", "stroke-width": "1.5" }).overrideWith(parts.reference),
    // On a plate of its own, so it can be read over bars.
    referenceLabelModifier: Modifier.background(surfaceOf(p)).color(reference).borderRadius(Shapes.extraSmall).padding({ horizontal: 6, vertical: 1 }).margin(3).css({ "font-weight": "600" }).overrideWith(parts.referenceLabel),
  } satisfies Partial<AxesProps<unknown>>;
};
