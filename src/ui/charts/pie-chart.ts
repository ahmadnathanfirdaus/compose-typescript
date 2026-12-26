import { Modifier } from "../../framework.ts";
import { BasicPieChart, type BasicPieChartProps, type ChartItem, type ChartPartModifier, type ChartWithoutLook, type DressedDataChartProps } from "../../charts/index.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { Colors } from "../theme/theme.ts";
import { dress, fades, onSeries, withChartLook, type ChartColors, type ChartLook, type ChartParts } from "./chart-look.ts";
import type { ValueLabels } from "./combo-chart.ts";

export type PieChartParts = ChartParts | "slice" | "valueLabel" | "center";
export interface PieChartLook extends Look<ChartColors, PieChartParts>, Pick<ChartLook, "palette" | "patterns"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { pieChart: PieChartLook }
}
export interface PieChartProps<T> extends Omit<ChartWithoutLook<BasicPieChartProps<T>>, "sliceModifier">, DressedDataChartProps, ValueLabels<T>, PieChartLook {
  /** For single slices, by what they show and whether they are highlighted. */
  sliceModifier?: ChartPartModifier;
}

/** Smaller ones have no room for a number. */
const LEAST_SHARE = 0.06;
const shareOf = ({ share = 0 }: ChartItem<any>): string | null => (share < LEAST_SHARE ? null : `${Math.round(share * 100)}%`);

/**
 * Shows the parts of a whole. With `innerRadius` it is a ring, and `center` is in the middle of it. People compare lengths better than angles, so for more than
 * about five parts a BarChart says it better.
 *
 *   PieChart({ title: "Members", data: towns, label: (town) => town.name, value: (town) => town.members, innerRadius: 0.6 });
 */
export const PieChart = <T>(props: PieChartProps<T>): void => {
  const p = withChartLook({ ...props, ...(lookFor("pieChart", props) as PieChartProps<T>) });
  const { parts = {}, colors = {}, valueLabels, sliceModifier } = p;
  BasicPieChart<T>({
    padAngle: 1.2, cornerRadius: p.innerRadius ? 0.03 : 0, ...p, ...dress<T>(p, "ring", p.data.length > 0),
    sliceLabel: valueLabels === true ? shareOf : valueLabels || undefined,
    sliceModifier: (state) => fades(state.isFaded).overrideWith(parts.slice).overrideWith(typeof sliceModifier === "function" ? sliceModifier(state) : sliceModifier),
    sliceLabelModifier: ({ isFaded }) => fades(isFaded).then(onSeries()).overrideWith(parts.valueLabel),
    centerModifier: Modifier.color(colors.content ?? Colors.onSurface).overrideWith(parts.center),
  });
};
