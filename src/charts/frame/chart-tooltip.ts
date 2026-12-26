import { key } from "../../runtime/composer.ts";
import { Element } from "../../foundation/element.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import type { ChartItem } from "../data/chart-model.ts";
import type { ChartPoint } from "../shape/curve-paths.ts";
import { LocalChart, seriesModifier, type ChartTooltip } from "./chart-context.ts";
import { ChartSwatch } from "./chart-swatch.ts";
import { placeTooltip } from "./place-tooltip.ts";

/** Before the first paint, and again when its size changes. */
const placed = (at: ChartPoint): ModifierChain => Modifier.attach({
  name: "chart-tooltip", key: `${at.x} ${at.y}`, value: at,
  setup: (tooltip, read) => {
    const chart = tooltip.closest<HTMLElement>("[data-k-chart]")!;
    const plot = tooltip.parentElement!.querySelector<HTMLElement>("[data-k-round]") ?? tooltip.parentElement!;
    const place = () => {
      const [inner, outer, own] = [plot.getBoundingClientRect(), chart.getBoundingClientRect(), tooltip.parentElement!.getBoundingClientRect()];
      const isMirrored = getComputedStyle(chart).direction === "rtl";
      const x = isMirrored && plot === tooltip.parentElement ? 1 - read().x : read().x;
      const { x: left, y: top } = placeTooltip({
        anchor: { x: inner.left - outer.left + x * inner.width, y: inner.top - outer.top + read().y * inner.height },
        tooltip: { width: tooltip.offsetWidth, height: tooltip.offsetHeight }, chart: outer, isMirrored,
      });
      tooltip.style.transform = `translate(${left - (own.left - outer.left)}px,${top - (own.top - outer.top)}px)`;
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(tooltip);
    return () => observer.disconnect();
  },
});

/** Internal: the box next to what is highlighted. What it says is read aloud in another way. */
export const TooltipBox = (): void => {
  const scope = LocalChart.current;
  const { props, state, model } = scope;
  const { active } = state;
  if (props.tooltip === null || !active || active.index === null) return;
  const at = model.placeOf(active);
  const item = model.itemOf(active);
  const items = props.tooltipFor === "item" ? (item ? [item] : []) : model.itemsNear(active).filter(({ value }) => value !== null);
  if (!at || !items.length) return;
  const tooltip: ChartTooltip = { label: items[0].label, items, active: item, modifierOf: (series) => seriesModifier(scope, series) };
  Element("div", { modifier: placed(at).then(props.tooltipModifier), attrs: { "data-k-tooltip": "", "aria-hidden": "true" } }, () => (props.tooltip ?? PlainTooltip)(tooltip));
};

const PlainTooltip = ({ label, items, modifierOf }: ChartTooltip): void => {
  const isOnlyValue = (item: ChartItem) => item.series.name === label;
  if (!items.every(isOnlyValue)) Element("div", { text: label });
  for (const item of items) key(item.series.id, () => Element("div", { attrs: { "data-k-tooltip-row": "" } }, () => {
    ChartSwatch({ kind: item.series.kind, symbol: item.series.symbol, modifier: modifierOf(item.series) });
    Element("span", { text: `${item.series.name}: ${item.valueText}` });
  }));
};
