import { Modifier } from "../../framework.ts";
import {
  BasicChart, type BasicChartProps, type ChartBarLabelState, type ChartItem, type ChartItemState, type ChartPartModifier, type ChartPlaceholderProps, type ChartWithoutLook, type DressedDataChartProps,
} from "../../charts/index.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { Colors } from "../theme/theme.ts";
import { dress, dressAxes, fades, onSeries, surfaceOf, SYMBOLS, withChartLook, type AxesChartLook, type AxesParts, type ChartColors } from "./chart-look.ts";

export type ComboChartParts = AxesParts | "bar" | "valueLabel" | "line" | "area" | "point";
export interface ComboChartLook extends Look<ChartColors, ComboChartParts>, Pick<AxesChartLook, "palette" | "patterns"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { comboChart: ComboChartLook }
}

/** For charts with bars. */
export interface ValueLabels<T> {
  /** Numbers on the bars or slices: true for the values, or a text of your own, or null for none. One that has no room is left out. */
  valueLabels?: boolean | ((item: ChartItem<T>) => string | null);
}
export interface ComboChartProps<T> extends ChartWithoutLook<BasicChartProps<T>>, DressedDataChartProps, ValueLabels<T>, ComboChartLook {}

const stateModifier = <S>(modifier: ChartPartModifier<S> | undefined, state: S) => (typeof modifier === "function" ? modifier(state) : modifier);

/** Internal: bars, lines, and areas with the look. The other three charts are this one with a look of their own name. */
export const drawChart = <T>(p: ComboChartProps<T>, kind: ChartPlaceholderProps["kind"]): void => {
  const { parts = {}, colors = {} } = p;
  const ring = Modifier.css({ stroke: surfaceOf(p), "stroke-width": "2", "paint-order": "stroke" });
  BasicChart<T>({
    barRadius: 4, maxBarSize: 32, barGap: 2, stackGap: 2, pointRadius: 5, symbols: SYMBOLS, ...p, ...dress<T>(p, kind, p.data.length > 0), ...dressAxes(p),
    barLabel: p.valueLabels,
    barModifier: (state) => fades(state.isFaded).overrideWith(parts.bar).overrideWith(stateModifier(p.barModifier, state)),
    barLabelModifier: ({ isInside, isFaded }: ChartBarLabelState) => fades(isFaded).then(isInside ? onSeries() : Modifier.color(colors.content ?? Colors.onSurface).css({ "font-weight": "600" })).overrideWith(parts.valueLabel),
    lineModifier: ({ isFaded }: ChartItemState) => fades(isFaded).css({ "stroke-width": "2.5" }).overrideWith(parts.line),
    areaModifier: ({ isFaded }: ChartItemState) => fades(isFaded).css({ "fill-opacity": p.stacked ? "0.4" : "0.16" }).overrideWith(parts.area),
    pointModifier: (state) => ring.then(fades(state.isFaded)).overrideWith(parts.point).overrideWith(stateModifier(p.pointModifier, state)),
  });
};

/**
 * Bars, lines, and areas in one chart, each as the `kind` of its series says.
 *
 *   ComboChart({
 *     title: "Sales", data: months, x: (row) => row.month,
 *     series: [{ name: "Sold", value: (row) => row.sold, kind: "bar" }, { name: "Goal", value: (row) => row.goal, kind: "line" }],
 *   });
 */
export const ComboChart = <T>(props: ComboChartProps<T>): void => drawChart(withChartLook({ ...props, ...(lookFor("comboChart", props) as ComboChartProps<T>) }), "bar");
