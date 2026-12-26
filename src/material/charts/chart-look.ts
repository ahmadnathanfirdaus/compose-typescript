import { Element, Modifier, key, rememberLocale, type Content, type ModifierChain } from "../../framework.ts";
import { pressReset } from "../../building-blocks/index.ts";
import {
  chartName, ChartPlaceholder, ChartSwatch, type AxesProps, type ChartItem, type ChartLegendItem, type ChartPatternUse, type ChartPlaceholderProps, type ChartProps, type ChartSeriesInfo, type ChartSymbol,
  type ChartTooltip, type DressedChartProps, type DressedDataChartProps,
} from "../../charts/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { paperModifier } from "../paper/paper.ts";
import { ripple } from "../press/ripple.ts";
import { Colors, createTransition, Shape, spacing, TextStyles } from "../theme/theme.ts";
import { contrastTextOn } from "../theme/tones.ts";
import { themeMotion } from "../transitions/theme-motion.ts";
import { Typography } from "../typography/typography.ts";
import { chartColors, useChartColors } from "./palette.ts";

/**
 * `container` is what lies behind the whole chart. By default nothing does, and the chart is made for paper. `label` is for axes and all quieter text, `axis` for
 * their lines, and `cursor` for the mark at the pointer.
 */
export type ChartColors = "container" | "content" | "label" | "grid" | "axis" | "cursor" | "tooltip" | "tooltipContent" | "legend" | "legendContent" | "reference" | "placeholder";
export type ChartParts = "title" | "description" | "plot" | "legend" | "legendItem" | "tooltip" | "table" | "cell";
/** What charts with axes have besides. */
export type AxesParts = ChartParts | "axis" | "axisTitle" | "grid" | "cursor" | "reference" | "referenceLabel";

interface SeriesLook {
  /** Colors of the series, in their order. By default eight that go with `primary` of the theme and can be told apart. After the last one they begin again, with a pattern. */
  palette?: readonly string[];
  /** Patterns on bars and slices, and dashes for lines. Default: "contrast", for people who asked for more contrast, contrast themes, and print */
  patterns?: ChartPatternUse;
}
/** For all kinds of charts at once, in a theme: `components: { chart: { palette: [...] } }`. */
export interface ChartLook extends Look<ChartColors, ChartParts>, SeriesLook {}
export interface AxesChartLook extends Look<ChartColors, AxesParts>, SeriesLook {}
declare module "../look/customize.ts" {
  interface MaterialComponents { chart: ChartLook }
}
/** What is said about all charts, below what is said about one kind. */
export const withChartLook = <P extends object>(p: P): P => ({ ...p, ...lookFor("chart", p as ChartLook) });

/** One shape for each series, so nobody has to tell colors apart. */
export const SYMBOLS: readonly ChartSymbol[] = ["circle", "square", "triangle", "diamond", "cross", "triangle-down", "star", "x"];

const SMALL = Modifier.css({ "font-size": TextStyles.caption.fontSize as string, "line-height": "1.4", "font-variant-numeric": "tabular-nums" });
const FADES = Modifier.transition(createTransition("opacity", { duration: "short" }));
/** For shapes: the others step back a little. */
export const fades = (isFaded: boolean): ModifierChain => (isFaded ? FADES.css({ opacity: "0.3" }) : FADES);
/** How shapes go to a new place. null for no movement. */
export const chartMotion = ({ animationSpec }: Pick<ChartProps<unknown>, "animationSpec">) => (animationSpec === undefined ? themeMotion("standard") : animationSpec);
/** What lies right behind the shapes, for the ring around points. */
export const surfaceOf = ({ colors }: { colors?: ChartLook["colors"] }): string => colors?.container ?? Colors.backgroundPaper;
/** Numbers on a shape. Before this, the text has the color of the shape. */
export const onSeries = (): ModifierChain => Modifier.attr("data-m-on-series", "").color(contrastTextOn("currentColor"));

export const colorOfSeries = (p: SeriesLook & Pick<DressedDataChartProps, "seriesColor">, series: ChartSeriesInfo): ModifierChain => {
  const palette = p.palette?.length ? p.palette : chartColors;
  return Modifier.attr("data-m-series", series.index % palette.length).color(p.seriesColor?.(series) ?? palette[series.index % palette.length]);
};

/** A title and what is below it. */
export const heading = (p: DressedChartProps & ChartLook): Content | undefined => {
  const { title, description, colors = {}, parts = {} } = p;
  if (!title && !description) return undefined;
  return () => Element("figcaption", { modifier: Modifier.css({ "margin-bottom": spacing(1) }) }, () => {
    if (title) Typography(title, { variant: "h6", as: p.titleAs ?? "p", modifier: Modifier.color(colors.content ?? "inherit").overrideWith(parts.title) });
    if (description) Typography(description, { variant: "body2", as: "p", modifier: Modifier.color(colors.label ?? Colors.textSecondary).overrideWith(parts.description) });
  });
};
/** The outermost element. */
export const chartBox = (p: ChartLook & { modifier?: ModifierChain }): ModifierChain => {
  useChartColors();
  const { container, content } = p.colors ?? {};
  let own = SMALL;
  if (container) own = own.background(container).color(content ?? contrastTextOn(container));
  else if (content) own = own.color(content);
  return own.overrideWith(lookModifier(p)).overrideWith(p.modifier);
};

const LEGEND_BUTTON = Modifier.css({ display: "inline-flex", "align-items": "center", gap: "8px", "white-space": "nowrap", font: "inherit", "letter-spacing": "inherit" });
const legendButton = (p: ChartLook & { isInteractive?: boolean }) => ({ isHidden }: ChartLegendItem): ModifierChain => {
  const { colors = {}, parts = {} } = p;
  const text = LEGEND_BUTTON.color(colors.legendContent ?? Colors.textPrimary);
  if (p.isInteractive === false) return text.overrideWith(parts.legendItem);
  const button = text.css({ cursor: "pointer", opacity: isHidden ? "0.5" : "1" }).background(colors.legend ?? "transparent").padding({ horizontal: 8, vertical: 4 }).borderRadius(Shape.borderRadius)
    .transition(createTransition(["background-color", "opacity"], { duration: "short" })).hover((m) => m.css({ "background-color": Colors.actionHover }));
  return pressReset().then(ripple()).then(button).overrideWith(parts.legendItem);
};
const legendContent = ({ name, kind, symbol, isHidden, modifier }: ChartLegendItem): void => {
  ChartSwatch({ kind, symbol, modifier: Modifier.css({ "font-size": "16px" }).then(modifier) });
  Element(isHidden ? "s" : "span", { text: name });
};

const tooltipBox = ({ colors = {}, parts = {} }: ChartLook): ModifierChain => {
  const paper = paperModifier({ elevation: 3, colors: { container: colors.tooltip, content: colors.tooltipContent, border: Colors.divider } });
  const text = Modifier.css({ "font-size": TextStyles.body2.fontSize as string, "line-height": "1.43" });
  return paper.then(text).css({ display: "grid", "grid-template-columns": "auto minmax(0,1fr) auto", "column-gap": "12px", "row-gap": "6px", "align-items": "center", "padding-block": "8px", "z-index": "2" }).overrideWith(parts.tooltip);
};
/** Its line goes from one side to the other. */
const wide = Modifier.css({ "grid-column": "1 / -1", padding: "0 12px 6px", "border-bottom": `1px solid ${Colors.divider}` });
const TooltipContent = ({ label, items, active, modifierOf }: ChartTooltip<any>): void => {
  const locale = rememberLocale();
  // A slice has the same name as its category.
  if (items.some(({ series }) => series.name !== label)) Element("div", { modifier: wide, text: label });
  for (const item of items) key(item.series.id, () => TooltipRow(item, items.length > 1 && item.series.id === active?.series.id, modifierOf(item.series), locale));
};
const TooltipRow = ({ series, valueText, share }: ChartItem<any>, isActive: boolean, look: ModifierChain, locale: string): void => {
  const part = share === undefined ? "" : ` (${new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 }).format(share).replace(/\s/g, "\u00a0")})`;
  ChartSwatch({ kind: series.kind, symbol: series.symbol, modifier: Modifier.css({ "margin-inline-start": "12px" }).then(look) });
  Element("span", { modifier: Modifier.color(isActive ? "inherit" : Colors.textSecondary), text: series.name });
  Element("span", { modifier: Modifier.css({ "font-weight": "500", "text-align": "end", "margin-inline-end": "12px" }), text: valueText + part });
};

const useCells = ({ colors = {}, parts = {} }: ChartLook) => ({
  tableModifier: Modifier.css({ "border-collapse": "collapse", width: "100%", "margin-top": spacing(2) }).overrideWith(parts.table),
  cellModifier: Modifier.padding({ horizontal: 8, vertical: 6 }).css({ "text-align": "start", "font-weight": "400", "border-bottom": `1px solid ${colors.grid ?? Colors.divider}` }).overrideWith(parts.cell),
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
    legendModifier: Modifier.css({ gap: "4px 8px", "justify-content": "center", "margin-bottom": spacing(1) }).overrideWith(parts.legend),
    legendItemModifier: legendButton(p), legendItem: p.legendItem ?? legendContent,
    tooltip: p.tooltip === undefined ? TooltipContent : p.tooltip, tooltipModifier: tooltipBox(p),
    ...useCells(p),
    plotModifier: FADES.css({ "outline-offset": "4px", "border-radius": Shape.borderRadius, ...(loading && hasData && { opacity: "0.5" }) }).overrideWith(parts.plot),
    placeholder: isWaiting ? () => ChartPlaceholder({ kind, modifier: Modifier.color(colors.placeholder ?? Colors.actionDisabledBackground) }) : undefined,
    empty: typeof empty === "string" ? () => Typography(empty, { variant: "body2", as: "p", modifier: Modifier.color(colors.label ?? Colors.textSecondary).css({ "text-align": "center" }) }) : empty,
    animationSpec: chartMotion(p),
  };
};

/** What charts with axes have in common besides. */
export const dressAxes = (p: AxesChartLook) => {
  const { colors = {}, parts = {} } = p;
  const label = colors.label ?? Colors.textPrimary;
  const reference = colors.reference ?? Colors.textPrimary;
  return {
    gridModifier: Modifier.color(colors.grid ?? Colors.divider).css({ "stroke-opacity": "1" }).overrideWith(parts.grid),
    tickSize: 6, axisLineModifier: Modifier.color(colors.axis ?? Colors.textPrimary),
    axisModifier: Modifier.color(label).overrideWith(parts.axis),
    axisTitleModifier: Modifier.color(label).padding(4).css({ "font-size": TextStyles.body2.fontSize as string }).overrideWith(parts.axisTitle),
    // A band behind bars, and a dashed line for everything else.
    cursorModifier: Modifier.color(colors.cursor ?? Colors.textPrimary).css({ "stroke-opacity": "1", "stroke-dasharray": "5 2" }).overrideWith(parts.cursor),
    referenceModifier: Modifier.color(reference).css({ "stroke-width": "1" }).overrideWith(parts.reference),
    // On a plate of its own, so it can be read over bars.
    referenceLabelModifier: Modifier.background(surfaceOf(p)).color(reference).borderRadius(Shape.borderRadius).padding({ horizontal: 6, vertical: 1 }).margin(3).overrideWith(parts.referenceLabel),
  } satisfies Partial<AxesProps<unknown>>;
};
