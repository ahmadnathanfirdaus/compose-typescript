import type { ModifierChain } from "../../style/modifier.ts";
import type { ChartPoint } from "../shape/curve-paths.ts";
import type { ChartSymbol } from "../shape/symbol-path.ts";
import type { ChartState, ChartTarget } from "./chart-state.ts";

/** One series, or one slice of a pie: what gets a color of its own. */
export interface ChartSeriesInfo {
  id: string;
  name: string;
  /** Its number, for the color. Stays the same when others are hidden. */
  index: number;
  /** How many there are. */
  count: number;
  /** What it is drawn with, for the sample in a legend. */
  kind?: "bar" | "line" | "area" | "point" | "slice";
  /** The shape of its points, when the data says one. */
  symbol?: ChartSymbol;
}

/** One value of the data, in words and numbers. */
export interface ChartItem<T = unknown> {
  series: ChartSeriesInfo;
  /** The number of the category, or of the point in its series. */
  index: number;
  row: T;
  /** The category, or where the point is, e.g. "March". */
  label: string;
  /** null where there is a gap. */
  value: number | null;
  /** In the language of the page. "" for a gap. */
  valueText: string;
  /** Its part of the whole, from 0 to 1. Only where things add up to 100 %. */
  share?: number;
}

export interface ChartTableContent {
  /** The first cell of a row names it. */
  header: string[];
  rows: string[][];
  /** How many there would be. More than `rows` for a lot of data. */
  total: number;
}

export type ChartStep = "next" | "previous" | "nextSeries" | "previousSeries" | "first" | "last" | "nextPage" | "previousPage";

/** What the pointer, the keyboard, the tooltip, and the table need to know about any kind of chart. */
export interface ChartModel<T = unknown> {
  series: ChartSeriesInfo[];
  /** Nothing to show, and nothing to go to. */
  isEmpty: boolean;
  itemOf(target: ChartTarget): ChartItem<T> | null;
  /** Everything a tooltip can say about a place: the same category of every series, or one point. */
  itemsNear(target: ChartTarget): ChartItem<T>[];
  /** From the top left corner of the plot, as a part of its size. Before it is mirrored for right-to-left pages. */
  placeOf(target: ChartTarget): ChartPoint | null;
  /** What is under a place, or near it. `size` is the plot in px, because far is not the same in both directions. */
  nearest(place: ChartPoint, size: { width: number; height: number }): ChartTarget | null;
  step(from: ChartTarget | null, step: ChartStep): ChartTarget | null;
  table(mostRows: number): ChartTableContent;
  /** The first and the last label, for the summary. */
  ends: [first: string, last: string] | null;
}

export type ChartHighlight = "series" | "category" | "item";
/** How something looks different while the pointer is on a chart. */
export interface ChartItemState {
  series: ChartSeriesInfo;
  /** null for what belongs to a whole series, such as its line. */
  index: number | null;
  /** The pointer, or the keyboard, is here. */
  isActive: boolean;
  /** Something else is highlighted. */
  isFaded: boolean;
}

export const itemState = (state: ChartState, highlight: ChartHighlight, series: ChartSeriesInfo, index: number | null): ChartItemState => {
  const { active } = state;
  const isSeries = active?.series === series.id;
  const isIndex = active != null && active.index === index;
  const isActive = active !== null && (active.series === null || isSeries) && (active.index === null || index === null ? isSeries : isIndex);
  const byCategory = highlight === "category" && active != null && active.index !== null;
  const isFaded = active !== null && (byCategory ? index !== null && !isIndex : highlight === "item" ? !isActive : active.series !== null && !isSeries);
  return { series, index, isActive, isFaded };
};

/** A look for every part, or one that depends on what it shows and whether it is highlighted. */
export type ChartPartModifier<S = ChartItemState> = ModifierChain | ((state: S) => ModifierChain | undefined);
export const modifierFor = <S>(modifier: ChartPartModifier<S> | undefined, state: S): ModifierChain | undefined => (typeof modifier === "function" ? modifier(state) : modifier);

/** A name that is there twice would mix up what is hidden and highlighted. */
export const seriesInfo = (series: readonly { id?: string; name: string; kind?: ChartSeriesInfo["kind"]; symbol?: ChartSymbol }[], usual: ChartSeriesInfo["kind"]): ChartSeriesInfo[] => {
  const infos = series.map(({ id, name, kind = usual, symbol }, index) => ({ id: id ?? name, name, index, count: series.length, kind, ...(symbol && { symbol }) }));
  const twice = infos.find(({ id }, i) => infos.findIndex((other) => other.id === id) !== i);
  if (twice) throw new Error(`Two series of a chart are called "${twice.id}". Give one of them an id: { id: "...", name: "${twice.name}", ... }.`);
  return infos;
};
