import type { Content } from "../../runtime/composer.ts";
import type { ChartSeriesInfo } from "../data/chart-model.ts";
import type { ChartProps } from "../frame/chart-context.ts";
import type { AreaLook, BarLook } from "./basic-chart.ts";
import type { AxesProps } from "./axes-look.ts";

type LookOption = Extract<keyof ChartProps<unknown> | keyof AxesProps<unknown> | keyof BarLook | keyof AreaLook, `${string}Modifier`>;
/** Those that ask about a single bar, point, or slice stay, because `parts` of a design system cannot. */
type SingleOption = "barModifier" | "pointModifier";
type DrawnByLook = "tickSize" | "header" | "placeholder" | "patterns" | "empty" | "contentDescription" | "barLabel" | "sliceLabel" | "ringLabelModifier" | "trackModifier" | "valueModifier" | "centerModifier" | "sliceLabelModifier" | "labelModifier" | "symbols";

/**
 * The options of a Basic chart, without those that its look consists of. For the charts of a design system, so that they all take the same data and options and
 * changing the import changes the look:
 *
 *   export interface BarChartProps<T> extends ChartWithoutLook<BasicBarChartProps<T>>, DressedChartProps { colors?: ... }
 */
export type ChartWithoutLook<P> = Omit<P, Exclude<LookOption, SingleOption> | DrawnByLook>;

/** What a chart with a look has besides the options of its Basic chart, in every design system. */
export interface DressedChartProps {
  /** Above the chart. It is its name for screen readers too, unless there is a `contentDescription`. */
  title?: string;
  /** Makes the title a heading, such as "h3". Without it, it is a paragraph. */
  titleAs?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
  /** Below the title, in quieter text: what is shown, in which unit, or what to see in it. */
  description?: string;
  /** Name of the chart, for screen readers and the table. Needed when there is no `title`. */
  contentDescription?: string;
}
export interface DressedDataChartProps extends DressedChartProps {
  /** Quiet shapes in the place of the chart while its data is on the way, in the same size. Data that is there already stays, a little paler. */
  loading?: boolean;
  /** Instead of the shapes when there is no data: a text, or a composable. */
  empty?: string | Content;
  /** A color for one series or slice, where it means something, or undefined for the next one of the palette. */
  seriesColor?: (series: ChartSeriesInfo) => string | undefined;
}

/** The name of a chart with a look. */
export const chartName = ({ title, contentDescription }: DressedChartProps): string => {
  const name = contentDescription ?? title;
  if (!name) throw new Error('A chart needs a name for people who cannot see it: title: "Sales", or contentDescription: "Sales" when there is no title.');
  return name;
};
