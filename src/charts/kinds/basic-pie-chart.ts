import { key, type Content } from "../../runtime/composer.ts";
import { Element } from "../../foundation/element.ts";
import { rememberLocale } from "../../i18n/locale.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { modifierFor, type ChartItem, type ChartItemState, type ChartPartModifier } from "../data/chart-model.ts";
import { RADIUS, SlicesModel, type Slice } from "../data/slices-model.ts";
import { LocalChart, seriesModifier, stateOf, type ChartProps } from "../frame/chart-context.ts";
import { ChartFrame, rememberStateOf } from "../frame/chart-frame.ts";
import { moves, percent } from "../frame/chart-motion.ts";
import { RoundBox } from "../parts/round-box.ts";
import { arcBounds, arcPath } from "../shape/arc-path.ts";
import type { ChartNumberFormat } from "../text/number-text.ts";

export interface BasicPieChartProps<T> extends ChartProps<T> {
  /** One slice per row, in this order from the top. */
  data: readonly T[];
  /** Name of a slice, for the legend, the tooltip, and screen readers. */
  label: (row: T) => string;
  /** Slices show parts of a whole, so what is not above 0 has none. */
  value: (row: T) => number;
  /** For state and keys. The label by default. */
  id?: (row: T) => string;
  /** How the values are written. The default is the way of the language of the page. */
  format?: ChartNumberFormat;
  /** Makes a ring of it: the hole as a part of the radius, e.g. 0.6. */
  innerRadius?: number;
  /** In degrees from the top, like a clock. -90 and 90 make half a circle. */
  startAngle?: number;
  /** Where the last slice ends. The default is 360. */
  endAngle?: number;
  /** Room between two slices, in degrees. */
  padAngle?: number;
  /** Rounds the corners, as a part of the radius, e.g. 0.05. */
  cornerRadius?: number;
  /** Text on a slice, or null where it would not fit. By default there is none. */
  sliceLabel?: (item: ChartItem<T>) => string | null;
  /** What is in the middle of a ring, such as the sum. */
  center?: Content;
  sliceModifier?: ChartPartModifier;
  /** The text has the color of its slice to begin with, so `currentColor` in Modifier.color() is that color. */
  sliceLabelModifier?: ChartPartModifier;
  centerModifier?: ModifierChain;
}

/** Shows the parts of a whole. People compare lengths better than angles, so for more than about five parts bars say it better. */
export const BasicPieChart = <T>(p: BasicPieChartProps<T>): void => {
  const locale = rememberLocale();
  const state = rememberStateOf(p.state);
  const { startAngle = 0, endAngle = 360, innerRadius = 0 } = p;
  const bounds = arcBounds(startAngle, endAngle, RADIUS);
  const model = new SlicesModel<T>({ data: p.data, id: p.id ?? p.label, name: p.label, value: p.value, hidden: state.hidden, format: p.format, locale, startAngle, endAngle, innerRadius, bounds });
  ChartFrame({ ...p, highlight: p.highlight ?? "item" }, {
    model, state, height: 240, isRound: true,
    plot: () => RoundBox({ bounds }, () => {
      Element("svg", { attrs: { "data-k-layer": "", "aria-hidden": "true", viewBox: `${bounds.left} ${bounds.top} ${bounds.width} ${bounds.height}` } }, () => {
        for (const slice of model.slices) key(slice.info.id, () => SliceShape(slice, p.sliceModifier, { innerRadius, padAngle: p.padAngle ?? 0, cornerRadius: p.cornerRadius ?? 0 }));
      });
      const { sliceLabel, center } = p;
      if (sliceLabel) {
        for (const slice of model.slices) key(slice.info.id, () => {
          const text = sliceLabel(model.itemOf({ series: slice.info.id, index: slice.info.index })!);
          if (text === null) return;
          const place = Modifier.style({ left: percent(slice.center.x), top: percent(slice.center.y), transform: "translate(-50%,-50%)", "pointer-events": "none" });
          Element("span", { modifier: seriesModifier(LocalChart.current, slice.info).then(place), attrs: { "data-k-round-label": "", "data-k-plate": "", "aria-hidden": "true" } }, () => {
            Element("span", { modifier: modifierFor(p.sliceLabelModifier, stateForLabel(slice)), text });
          });
        });
      }
      if (center) {
        const size = percent((innerRadius || 0.5) * Math.SQRT1_2 * 2 * RADIUS / bounds.width);
        const place = Modifier.style({ left: percent(-bounds.left / bounds.width), top: percent(-bounds.top / bounds.height), width: size, transform: "translate(-50%,-50%)" });
        Element("div", { modifier: place.then(p.centerModifier), attrs: { "data-k-center": "" } }, center);
      }
    }),
  });
};
const stateForLabel = ({ info }: Slice): ChartItemState => stateOf(LocalChart.current, info, info.index);

const SliceShape = ({ info, shape }: Slice, modifier: ChartPartModifier | undefined, look: { innerRadius: number; padAngle: number; cornerRadius: number }): void => {
  const scope = LocalChart.current;
  // A single slice has no neighbor to keep away from.
  const padAngle = shape.endAngle - shape.startAngle > 359.9 ? 0 : look.padAngle;
  const draw = ([startAngle, endAngle, innerRadius]: readonly number[]) =>
    arcPath({ startAngle, endAngle, innerRadius: innerRadius * RADIUS, outerRadius: RADIUS, padAngle, cornerRadius: look.cornerRadius * RADIUS });
  const to = [shape.startAngle, shape.endAngle, look.innerRadius];
  const d = draw(to);
  Element("path", {
    modifier: Modifier.attr("data-k-slice", "").then(seriesModifier(scope, info)).then(modifierFor(modifier, stateOf(scope, info, info.index)))
      .then(moves(d, { motion: scope.motion, to, start: [shape.startAngle, shape.startAngle, look.innerRadius], write: (element, now) => element.setAttribute("d", draw(now)) })),
    attrs: { d, "vector-effect": "non-scaling-stroke" },
  });
};
