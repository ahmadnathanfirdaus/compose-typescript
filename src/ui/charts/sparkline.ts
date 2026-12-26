import { Element, Modifier, px } from "../../framework.ts";
import { BasicSparkline, ChartPlaceholder, type BasicSparklineProps, type ChartWithoutLook } from "../../charts/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { motionOf } from "../overlay/theme-speed.ts";
import { Colors } from "../theme/theme.ts";
import { withChartLook, type ChartLook } from "./chart-look.ts";
import { chartColors, useChartColors } from "./palette.ts";

/** `indicator` is the line, the area, or the bars. */
export type SparklineColors = "container" | "indicator" | "placeholder";
export type SparklineParts = "line" | "area" | "bar" | "point";
export interface SparklineLook extends Look<SparklineColors, SparklineParts> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { sparkline: SparklineLook }
}
export interface SparklineProps extends ChartWithoutLook<BasicSparklineProps>, SparklineLook {
  /** What it says, in words, because there are no axes: "Visitors of the last week, from 120 to 310". */
  contentDescription: string;
  /** A quiet shape in the same size while the data is on its way. */
  loading?: boolean;
}

/**
 * A small chart without axes, next to a number or in a table.
 *
 *   Sparkline({ data: week, contentDescription: "Visitors of the last week, from 120 to 310", modifier: Modifier.width(120) });
 */
export const Sparkline = (props: SparklineProps): void => {
  useChartColors();
  const own = { ...props, ...(lookFor("sparkline", props) as SparklineProps) };
  const p = withChartLook(own as SparklineProps & Pick<ChartLook, "palette">);
  const { parts = {}, colors = {} } = p;
  let look = Modifier.attr("data-ui-series", 0).color(colors.indicator ?? p.palette?.[0] ?? chartColors[0]);
  if (colors.container) look = look.background(colors.container);
  const modifier = look.overrideWith(lookModifier({ ...p, textStyle: undefined })).overrideWith(p.modifier);
  if (p.loading && !p.data.length) return Element("span", { modifier: Modifier.css({ display: "block" }).style({ height: px(p.height ?? 32) }).then(modifier), attrs: { role: "img", "aria-label": p.contentDescription, "aria-busy": "true" } }, () => {
    ChartPlaceholder({ kind: p.kind === "bar" ? "bar" : "line", modifier: Modifier.color(colors.placeholder ?? Colors.surfaceVariant) });
  });
  BasicSparkline({
    barRadius: 2, ...p, modifier, animationSpec: motionOf(p, "slow"),
    lineModifier: Modifier.css({ "stroke-width": "2" }).overrideWith(parts.line), areaModifier: Modifier.css({ "fill-opacity": "0.16" }).overrideWith(parts.area), barModifier: parts.bar, pointModifier: parts.point,
  });
};
