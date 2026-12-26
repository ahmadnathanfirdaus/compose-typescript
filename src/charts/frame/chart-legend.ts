import { key } from "../../runtime/composer.ts";
import { Element } from "../../foundation/element.ts";
import { pressReset } from "../../basic/choice/press-reset.ts";
import { modifierFor, type ChartSeriesInfo } from "../data/chart-model.ts";
import { LocalChart, seriesModifier, stateOf, type ChartLegendItem } from "./chart-context.ts";
import { ChartSwatch } from "./chart-swatch.ts";

/** Internal: a switch per series, which hides it and shows it again. */
export const LegendList = (): void => {
  const { props, model } = LocalChart.current;
  Element("ul", { modifier: props.legendModifier, attrs: { "data-k-legend": "", role: "list", "aria-label": props.contentDescription } }, () => {
    for (const series of model.series) key(series.id, () => Element("li", {}, () => LegendButton(series)));
  });
};

const LegendButton = (series: ChartSeriesInfo): void => {
  const scope = LocalChart.current;
  const { props, state } = scope;
  const item: ChartLegendItem = { ...series, isHidden: state.isHidden(series.id), isFaded: stateOf(scope, series, null).isFaded, modifier: seriesModifier(scope, series) };
  const point = () => { if (!state.isHidden(series.id)) state.highlight({ series: series.id, index: null }); };
  if (props.isInteractive === false) return void Element("span", { modifier: modifierFor(props.legendItemModifier, item) }, () => (props.legendItem ?? PlainItem)(item));
  Element("button", {
    modifier: pressReset().then(modifierFor(props.legendItemModifier, item)), attrs: { type: "button", role: "switch", "aria-checked": item.isHidden ? "false" : "true" },
    on: {
      click: () => { state.toggle(series.id); point(); },
      pointerenter: (e) => { if (e.pointerType === "mouse") point(); }, pointerleave: () => state.clear(), focus: (e) => { if (e.currentTarget.matches(":focus-visible")) point(); }, blur: () => state.clear(),
    },
  }, () => (props.legendItem ?? PlainItem)(item));
};

const PlainItem = ({ name, kind, symbol, isHidden, modifier }: ChartLegendItem): void => {
  ChartSwatch({ kind, symbol, modifier });
  Element(isHidden ? "s" : "span", { text: name });
};
