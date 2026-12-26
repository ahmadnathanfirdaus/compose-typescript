import { key } from "../../runtime/composer.ts";
import { Element } from "../../foundation/element.ts";
import { rememberLocale } from "../../i18n/locale.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { modifierFor, type ChartPartModifier } from "../data/chart-model.ts";
import { RadarModel, type RadarSeries, type RadarShape } from "../data/radar-model.ts";
import { RADIUS } from "../data/slices-model.ts";
import { LocalChart, seriesModifier, stateOf, type ChartProps } from "../frame/chart-context.ts";
import { ChartFrame, rememberStateOf } from "../frame/chart-frame.ts";
import { moves, percent } from "../frame/chart-motion.ts";
import { PointMark } from "../parts/chart-points.ts";
import { RoundBox } from "../parts/round-box.ts";
import { pointOnCircle } from "../shape/arc-path.ts";
import { linePath } from "../shape/curve-paths.ts";
import type { ChartNumberFormat } from "../text/number-text.ts";
import { textWidth } from "../text/text-width.ts";

export interface BasicRadarChartProps<T> extends ChartProps<T> {
  /** One axis per row, like a clock from the top. Three at least. */
  data: readonly T[];
  /** Name of an axis. */
  label: (row: T) => string;
  /** The things that are compared: a name, and the value of each on every axis. */
  series: readonly RadarSeries<T>[];
  /** What the middle stands for. The default is 0. */
  min?: number;
  /** What the outer ring stands for. The default is a round number above the highest value. */
  max?: number;
  /** About how many rings. */
  rings?: number;
  /** The default is "polygon". */
  ringShape?: "polygon" | "circle";
  /** How the values are written. The default is the way of the language of the page. */
  format?: ChartNumberFormat;
  /** Which values get a point: those under the pointer, all of them, or none. */
  points?: "active" | "all" | "none";
  /** In px. The default is 4. */
  pointRadius?: number;
  gridModifier?: ModifierChain;
  /** For the names around it. */
  labelModifier?: ModifierChain;
  /** For the numbers of the rings. Without it there are none. */
  ringLabelModifier?: ModifierChain;
  lineModifier?: ChartPartModifier;
  areaModifier?: ChartPartModifier;
  /** For single points, by what they show and whether they are highlighted. */
  pointModifier?: ChartPartModifier;
}
const BOUNDS = { left: -RADIUS, top: -RADIUS, width: 2 * RADIUS, height: 2 * RADIUS };
/** Of a label at the side, in em. Longer ones end with an ellipsis. */
const LONGEST = 9;

/** Names of several words go on two lines: as wide as half of it, or as its longest word. */
const widthInLines = (label: string): number => Math.max(textWidth(label) * 0.6, ...label.split(" ").map(textWidth));

/** Compares a few things by several qualities at once. All axes have the same scale, so give it values of the same kind, such as points out of ten. */
export const BasicRadarChart = <T>(p: BasicRadarChartProps<T>): void => {
  const locale = rememberLocale();
  const state = rememberStateOf(p.state);
  const model = new RadarModel<T>({ data: p.data, label: p.label, series: p.series, min: p.min ?? 0, max: p.max, rings: p.rings ?? 4, format: p.format, hidden: state.hidden, locale });
  const { labels } = model;
  const sideRoom = Math.max(0, ...labels.map((label, i) => Math.min(LONGEST, widthInLines(label) + 0.5) * Math.abs(pointOnCircle(model.angleOf(i), 1).x)));
  const room = { x: `min(${Math.ceil(sideRoom * 10) / 10}em,22cqw)`, y: "1.7em" };
  ChartFrame(p, {
    model, state, height: 280, isRound: true, ownModifier: ({ index }) => p.series[index].modifier,
    plot: () => RoundBox({ bounds: BOUNDS, room }, () => {
      Element("svg", { attrs: { "data-k-layer": "", "aria-hidden": "true", viewBox: `${-RADIUS} ${-RADIUS} ${2 * RADIUS} ${2 * RADIUS}` } }, () => {
        const grid = { "data-k-rule": "", "vector-effect": "non-scaling-stroke", fill: "none", "shape-rendering": "auto" };
        model.rings.forEach(({ reach }, i) => key(`ring ${i}`, () => {
          const d = `${linePath(labels.map((_, n) => model.pointAt(n, reach)))}Z`;
          if (p.ringShape === "circle") Element("circle", { modifier: p.gridModifier, attrs: { ...grid, r: reach * RADIUS } });
          else Element("path", { modifier: p.gridModifier, attrs: { ...grid, d } });
        }));
        labels.forEach((_, i) => key(`axis ${i}`, () => { const { x, y } = model.pointAt(i, 1); Element("line", { modifier: p.gridModifier, attrs: { ...grid, x1: 0, y1: 0, x2: x.toFixed(2), y2: y.toFixed(2) } }); }));
        for (const shape of model.shapes) key(shape.info.id, () => SeriesShape(p, model, shape));
      });
      if (p.points !== "none") Element("svg", { attrs: { "data-k-layer": "", "aria-hidden": "true" } }, () => {
        for (const shape of model.shapes) key(shape.info.id, () => SeriesPoints(p, model, shape));
      });
      labels.forEach((label, i) => key(`label ${i}`, () => {
        const { x, y } = pointOnCircle(model.angleOf(i), 1);
        const place = Modifier.style({ left: percent(0.5 + x * 0.52), top: percent(0.5 + y * 0.52), transform: `translate(${percent((x - 1) / 2)},${percent((y - 1) / 2)})`, "max-width": `min(${LONGEST}em,22cqw)` });
        Element("span", { modifier: place.then(p.labelModifier), attrs: { "data-k-round-label": "name", "aria-hidden": "true" }, text: label });
      }));
      if (p.ringLabelModifier) model.rings.forEach(({ reach, label }, i) => key(`number ${i}`, () => {
        Element("span", { modifier: Modifier.style({ left: "50%", top: percent(0.5 - reach / 2) }).then(p.ringLabelModifier), attrs: { "data-k-round-label": "", "aria-hidden": "true" }, text: label });
      }));
    }),
  });
};

const SeriesShape = <T>(p: BasicRadarChartProps<T>, model: RadarModel<T>, { info, reach }: RadarShape): void => {
  const scope = LocalChart.current;
  // A corner that is missing is left out: the line goes on to the next one.
  const draw = (now: readonly number[]) => { const points = now.flatMap((r, i) => (Number.isNaN(r) ? [] : [model.pointAt(i, r)])); return points.length ? `${linePath(points)}Z` : ""; };
  const d = draw(reach);
  const moved = (name: string) => moves(`${name} ${d}`, { motion: scope.motion, to: reach, write: (element, now) => element.setAttribute("d", draw(now)) });
  const state = stateOf(scope, info, null);
  Element("g", { modifier: seriesModifier(scope, info) }, () => {
    Element("path", { modifier: Modifier.attr("data-k-area", "").then(modifierFor(p.areaModifier, state)).then(moved("area")), attrs: { d } });
    Element("path", { modifier: Modifier.attr("data-k-line", "").then(modifierFor(p.lineModifier, state)).then(moved("line")), attrs: { d, "vector-effect": "non-scaling-stroke" } });
  });
};
const SeriesPoints = <T>(p: BasicRadarChartProps<T>, model: RadarModel<T>, { info, reach }: RadarShape): void => {
  const scope = LocalChart.current;
  Element("g", { modifier: seriesModifier(scope, info) }, () => {
    reach.forEach((r, i) => key(i, () => {
      if (Number.isNaN(r) || (p.points !== "all" && scope.state.active?.index !== i)) return;
      const { x, y } = pointOnCircle(model.angleOf(i), r / 2);
      PointMark({ x: 0.5 + x, y: 0.5 + y, radius: p.pointRadius ?? 4, modifier: modifierFor(p.pointModifier, stateOf(scope, info, i)) });
    }));
  });
};
