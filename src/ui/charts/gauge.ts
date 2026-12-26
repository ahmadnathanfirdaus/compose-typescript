import { Element, Modifier } from "../../framework.ts";
import { BasicGauge, chartName, type BasicGaugeProps, type ChartWithoutLook, type DressedChartProps } from "../../charts/index.ts";
import { textCss } from "../../building-blocks/index.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { motionOf } from "../overlay/theme-speed.ts";
import { Colors, Typography } from "../theme/theme.ts";
import { chartBox, heading, withChartLook, type ChartLook } from "./chart-look.ts";
import { chartColors } from "./palette.ts";

/** `indicator` is the part up to the value, and `track` the rest of the ring. */
export type GaugeColors = "container" | "content" | "label" | "indicator" | "track";
export type GaugeParts = "title" | "description" | "indicator" | "track" | "center";
export interface GaugeLook extends Look<GaugeColors, GaugeParts> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { gauge: GaugeLook }
}
export interface GaugeProps extends ChartWithoutLook<BasicGaugeProps>, DressedChartProps, GaugeLook {}

/**
 * One value on a scale, such as how full a disk is. Screen readers get it as a meter.
 *
 *   Gauge({ title: "Disk", value: 72, max: 128, valueText: "72 of 128 GB" });
 */
export const Gauge = (props: GaugeProps): void => {
  const own = { ...props, ...(lookFor("gauge", props) as GaugeProps) };
  const p = withChartLook(own as GaugeProps & Pick<ChartLook, "palette">);
  const { parts = {}, colors = {} } = p;
  BasicGauge({
    cornerRadius: 0.1, ...p, contentDescription: chartName(p), header: heading(p), modifier: chartBox(p), animationSpec: motionOf(p, "slow"),
    center: p.center ?? ((text) => Element("span", { modifier: Modifier.css(textCss({ style: Typography.headlineSmall })), text })),
    trackModifier: Modifier.color(colors.track ?? Colors.surfaceVariant).css({ "fill-opacity": "1" }).overrideWith(parts.track),
    valueModifier: Modifier.attr("data-ui-series", 0).color(colors.indicator ?? p.palette?.[0] ?? chartColors[0]).overrideWith(parts.indicator),
    centerModifier: Modifier.color(colors.content ?? "inherit").overrideWith(parts.center),
  });
};
