import type { ElementAnimationSpec } from "../../animation/element-spec.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember } from "../../runtime/remember.ts";
import type { Content } from "../../runtime/composer.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import { rememberLocale } from "../../i18n/locale.ts";
import { Modifier, px, type ModifierChain, type Size } from "../../style/modifier.ts";
import { RADIUS } from "../data/slices-model.ts";
import { useChartCss } from "../frame/chart-css.ts";
import { moves, percent, type ChartMotion } from "../frame/chart-motion.ts";
import { RoundBox } from "../parts/round-box.ts";
import { clamp } from "../scale/chart-scale.ts";
import { arcBounds, arcPath } from "../shape/arc-path.ts";
import { valueText, type ChartNumberFormat } from "../text/number-text.ts";

export interface BasicGaugeProps extends WithModifier {
  /** What is measured now. */
  value: number;
  /** Where the scale begins. The default is 0. */
  min?: number;
  /** Where it ends. The default is 100. */
  max?: number;
  /** Name of what is measured, for screen readers. */
  contentDescription: string;
  /** The value in words, read aloud. By default the number in the language of the page. */
  valueText?: string;
  /** How the number is written, without a `valueText`. */
  format?: ChartNumberFormat;
  /** In degrees from the top, like a clock. The default is -120 to 120. 0 and 360 make a whole ring. */
  startAngle?: number;
  /** Where the scale ends, in the same way. */
  endAngle?: number;
  /** How thick the ring is, as a part of the radius. The default is 0.2. */
  thickness?: number;
  /** Rounds the ends, as a part of the radius. */
  cornerRadius?: number;
  /** Of the ring. A number is in px. */
  height?: Size;
  /** Above the ring, such as a title. */
  header?: Content;
  /** What is in the middle. It is given the value in words, such as "72". */
  center?: (valueText: string) => void;
  /** How the ring goes to a new value. null for no movement. */
  animationSpec?: ElementAnimationSpec | null;
  /** The ring behind the value. */
  trackModifier?: ModifierChain;
  valueModifier?: ModifierChain;
  centerModifier?: ModifierChain;
}

/** One value on a scale, such as how full a disk is. Screen readers get it as a meter. */
export const BasicGauge = (p: BasicGaugeProps): void => {
  useChartCss();
  const locale = rememberLocale();
  const { value, min = 0, max = 100, startAngle = -120, endAngle = 120, thickness = 0.2, cornerRadius = 0 } = p;
  const motion = remember((): ChartMotion => ({ isReady: false }));
  motion.spec = p.animationSpec;
  const bounds = arcBounds(startAngle, endAngle, RADIUS);
  const inner = (1 - thickness) * RADIUS;
  const part = max > min ? clamp((value - min) / (max - min), 0, 1) : 0;
  const draw = (to: number) => arcPath({ startAngle, endAngle: startAngle + (endAngle - startAngle) * to, innerRadius: inner, outerRadius: RADIUS, cornerRadius: cornerRadius * RADIUS });
  const d = draw(part);
  const inWords = p.valueText ?? valueText(value, locale, p.format);
  Element("div", {
    modifier: Modifier.attr("data-k-chart", "").style({ "--k-plot": px(p.height ?? 160) }).then(p.modifier),
    attrs: { role: "meter", "aria-label": p.contentDescription, "aria-valuemin": min, "aria-valuemax": max, "aria-valuenow": clamp(value, min, max), "aria-valuetext": inWords },
  }, () => {
    p.header?.();
    Element("div", { attrs: { "data-k-frame": "" } }, () => Element("div", { attrs: { "data-k-plot": "", "data-k-round-plot": "" } }, () => RoundBox({ bounds }, () => {
      Element("svg", { attrs: { "data-k-layer": "", "aria-hidden": "true", viewBox: `${bounds.left} ${bounds.top} ${bounds.width} ${bounds.height}` } }, () => {
        Element("path", { modifier: p.trackModifier, attrs: { "data-k-band": "", d: draw(1) } });
        Element("path", {
          modifier: Modifier.attr("data-k-series", "").then(p.valueModifier).then(moves(d, { motion, to: [part], write: (element, [now]) => element.setAttribute("d", draw(now)) })),
          attrs: { "data-k-slice": "", d },
        });
      });
      const { center } = p;
      if (!center) return;
      const place = Modifier.style({ left: percent(-bounds.left / bounds.width), top: percent(-bounds.top / bounds.height), width: percent(((1 - thickness) * Math.SQRT2 * RADIUS) / bounds.width), transform: "translate(-50%,-50%)" });
      Element("div", { modifier: place.then(p.centerModifier), attrs: { "data-k-center": "" } }, () => center(inWords));
    })));
  });
  DisposableEffect(motion, () => { motion.isReady = true; });
};
