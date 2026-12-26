import type { ElementAnimationSpec } from "../../animation/element-spec.ts";
import { compositionLocalOf } from "../../runtime/composition-local.ts";
import type { Content } from "../../runtime/composer.ts";
import { Modifier, type ModifierChain, type Size } from "../../style/modifier.ts";
import type { WithModifier } from "../../foundation/element.ts";
import {
  itemState, modifierFor, type ChartHighlight, type ChartItem, type ChartItemState, type ChartModel, type ChartPartModifier, type ChartSeriesInfo,
} from "../data/chart-model.ts";
import type { ChartState } from "../data/chart-state.ts";
import type { ChartMotion } from "./chart-motion.ts";
import { patternModifier, type ChartPatternUse } from "./pattern-look.ts";

/** What is read aloud. The default is made of the names and numbers of the chart alone, so it needs no language. */
export interface ChartTexts<T = unknown> {
  /** One value, when the arrow keys come to it. By default "March, Income: 1,200". */
  item?: (item: ChartItem<T>) => string;
  /** Stands for a value that is missing, also in the table. The default is "–". */
  noValue?: string;
  /** What kind of thing it is, instead of the word that screen readers use, e.g. "chart". */
  roleDescription?: string;
  /** Header of the first column of the table. The title of the axis by default. */
  category?: string;
  /** Added to the name of the table when it has only some of the rows, e.g. "200 of 10,000 rows". */
  shortened?: (shown: number, all: number) => string;
}

export interface ChartTooltip<T = unknown> {
  /** The category, or where the point is. */
  label: string;
  /** Every series that has something here. Several, unless `tooltipFor` is "item". */
  items: readonly ChartItem<T>[];
  /** The one that is nearest. */
  active: ChartItem<T> | null;
  /** The look of a series, for a sample of its color. */
  modifierOf: (series: ChartSeriesInfo) => ModifierChain;
}
export interface ChartLegendItem extends ChartSeriesInfo {
  isHidden: boolean;
  isFaded: boolean;
  /** The look of the series, for a sample of its color. */
  modifier: ModifierChain;
}

/** What every kind of chart takes. `T` is a row of the data. */
export interface ChartProps<T> extends WithModifier {
  /** Name of the chart, for screen readers and the table. */
  contentDescription: string;
  /** What it shows, in a sentence or two, such as "Income doubled between March and June". By default the names of the series and both ends of the axis. */
  summary?: string;
  /** What is highlighted and hidden, from rememberChartState(). Without it the chart keeps that itself. */
  state?: ChartState;
  /** Height of the part with the shapes. A number is in px. The chart grows with a larger height in `modifier`. */
  height?: Size;
  /** false for a chart that is only looked at: no pointer, no keyboard, no tooltip. It is a picture for screen readers then, and the table stays. */
  isInteractive?: boolean;
  /** By default there is one above the chart when there is more than one series. */
  legend?: "top" | "bottom" | "none";
  /** What is in one button of the legend. The default is a sample of the color and the name. */
  legendItem?: (item: ChartLegendItem) => void;
  /** What is in the box next to the pointer, or null for no box. The default is plain text. */
  tooltip?: ((tooltip: ChartTooltip<T>) => void) | null;
  /** Whether the tooltip is about one value or about all series of a category. */
  tooltipFor?: "category" | "item";
  /** What stays as it is while the rest is `isFaded`. */
  highlight?: ChartHighlight;
  /** A click on a value, or Enter. */
  onItemClick?: (item: ChartItem<T>) => void;
  /** The values as a table: only for screen readers, below the chart for everybody, or not at all. */
  table?: "hidden" | "visible" | "none";
  /** A table with more rows than this gets a choice of them, with the highest and lowest values. The default is 100. */
  mostTableRows?: number;
  /** Words for screen readers and for the table that you write yourself, in place of those that the chart makes. */
  texts?: ChartTexts<T>;
  /** Shown in the place of the shapes when there is no data. */
  empty?: Content;
  /** Shown instead of `empty` while the data is on its way. The chart has the size that it will have, as far as it is known. See ChartPlaceholder. */
  placeholder?: Content;
  /** Above the legend, such as a title. */
  header?: Content;
  /** Patterns on bars and slices, and dashes for lines, so that nobody has to tell colors apart. By default there are none. */
  patterns?: ChartPatternUse | ((series: ChartSeriesInfo) => ChartPatternUse);
  /** How shapes go to their new place when the data changes. null for no movement. Nothing moves on the first page view. */
  animationSpec?: ElementAnimationSpec | null;

  /** The look of a series, or of a slice, everywhere: Modifier.color() is what its shapes are drawn with. */
  seriesModifier?: ChartPartModifier<ChartSeriesInfo>;
  plotModifier?: ModifierChain;
  legendModifier?: ModifierChain;
  legendItemModifier?: ChartPartModifier<ChartLegendItem>;
  tooltipModifier?: ModifierChain;
  /** For the table. `cellModifier` is for its headers and cells. */
  tableModifier?: ModifierChain;
  cellModifier?: ModifierChain;
}

/** Internal: what the parts of a chart share. */
export interface ChartScope<T = any> {
  props: ChartProps<T>;
  model: ChartModel<T>;
  state: ChartState;
  motion: ChartMotion;
  /** Of this chart on the page, for the ids of patterns. */
  id: string;
  /** The look that the data itself gives a series. It wins. */
  ownModifier: (series: ChartSeriesInfo) => ModifierChain | undefined;
}
export const LocalChart = compositionLocalOf<ChartScope>(() => {
  throw new Error("Parts of a chart have to be inside a BasicChart.");
});

export const seriesModifier = (scope: ChartScope, series: ChartSeriesInfo): ModifierChain =>
  Modifier.attr("data-k-series", "").then(patternModifier(scope, series)).then(modifierFor(scope.props.seriesModifier, series)).then(scope.ownModifier(series));
/** Reads the state, so whoever asks runs again when something else is highlighted. */
export const stateOf = ({ state, props }: ChartScope, series: ChartSeriesInfo, index: number | null): ChartItemState => itemState(state, props.highlight ?? "series", series, index);
