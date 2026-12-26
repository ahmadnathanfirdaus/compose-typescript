import { key, type Content } from "../../runtime/composer.ts";
import { widgetCss } from "../../style/css-registry.ts";
import { FOCUS_COLOR } from "../../style/focus-color.ts";
import { pointerInput } from "../../style/modifier/pointer-input.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Element } from "../../foundation/element.ts";
import { fractionOf, type Range, type Scale } from "./slider-math.ts";
import type { SliderDrag } from "./slider-drag.ts";

export type SliderOrientation = "horizontal" | "vertical";
/** A place on the scale. */
export interface SliderPoint {
  value: number;
  /** 0 at the start of the track, 1 at its end. */
  fraction: number;
}
export interface SliderMark extends SliderPoint {
  /** Whether it lies on the filled part. */
  isInside: boolean;
}
export interface SliderThumb extends SliderPoint {
  isDragging: boolean;
  isEnabled: boolean;
}

/** What people can draw. Every part is put in its place, in the middle of the slider, so nothing has to be measured. */
export interface SliderSlots<Thumb extends SliderThumb = SliderThumb> {
  /** Gets the whole length. */
  track?: Content;
  /** Gets the length of the chosen part. */
  fill?: Content;
  thumb?: (state: Thumb) => void;
  mark?: (mark: SliderMark) => void;
  /** Where the marks are. The default is one for every step, as long as there are no more than 50. */
  marks?: readonly number[];
  /** Length of the thumb along the track, in px, so it stays inside. The default is 20, or 0 without a thumb. */
  thumbSize?: number;
}
export const isDrawn = (p: SliderSlots): boolean => Boolean(p.track || p.fill || p.thumb || p.mark);
export const thumbSizeOf = (p: SliderSlots<never>): number => p.thumbSize ?? (p.thumb ? 20 : 0);

const THUMB = "var(--k-slider-thumb)";
const along = (fraction: string) => `calc(${THUMB}/2 + (100% - ${THUMB})*${fraction})`;
const bare = `appearance:none;-webkit-appearance:none;width:${THUMB};height:${THUMB};border:0;background:none;box-shadow:none`;
const part = (name: string, vertical = false) => `[data-k-slider=${vertical ? "vertical" : "horizontal"}]>[data-k-part=${name}]`;

const useSliderCss = widgetCss("slider", [
  "[data-k-slider]{position:relative}",
  `[data-k-slider=horizontal]{min-height:${THUMB};touch-action:pan-y pinch-zoom}`,
  `[data-k-slider=vertical]{display:inline-block;min-width:${THUMB};height:10rem;touch-action:pan-x pinch-zoom}`,
  // The inputs are only there for the keyboard, forms, and screen readers.
  "[data-k-slider]>input{appearance:none;-webkit-appearance:none;position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;border:0;" +
    "border-radius:inherit;background:none;pointer-events:none}",
  `[data-k-slider]>input::-webkit-slider-thumb{${bare}}`,
  `[data-k-slider]>input::-moz-range-thumb{${bare}}`,
  "[data-k-slider]>input::-moz-range-track{background:none}",
  // The ring of the focus goes to what people drew, so it follows its corners. Every other element has the same one.
  "[data-k-slider]>[data-k-ringless]:focus-visible{outline:none}",
  `[data-k-ringless]:focus-visible+[data-k-part=thumb]>*{outline:2px solid ${FOCUS_COLOR};outline-offset:2px}`,
  // With forced colors, as in the contrast themes of Windows, browsers take away backgrounds, and nothing would be left.
  "[data-k-part]{position:absolute;inset:0;display:grid;pointer-events:none;forced-color-adjust:none}",
  "[data-k-slider=horizontal]>[data-k-part]{align-items:center}[data-k-slider=vertical]>[data-k-part]{justify-items:center}",
  `${part("fill")}{inset-inline-end:${along("(1 - var(--k-slider-end))")}}`,
  `${part("fill", true)}{top:${along("(1 - var(--k-slider-end))")}}`,
  `${part("fill")}[data-k-between]{inset-inline-start:${along("var(--k-slider-start)")}}`,
  `${part("fill", true)}[data-k-between]{bottom:${along("var(--k-slider-start)")}}`,
  `:is(${part("thumb")},${part("mark")}){justify-items:center;inset-inline:${along("var(--k-slider-at)")} auto;width:${THUMB};margin-inline-start:calc(${THUMB}/-2)}`,
  `:is(${part("thumb", true)},${part("mark", true)}){align-items:center;top:auto;bottom:${along("var(--k-slider-at)")};height:${THUMB};margin-bottom:calc(${THUMB}/-2)}`,
]);

/** Written from top to bottom and from right to left, the start of a native slider is at the bottom. */
export const upright = Modifier.css({ "writing-mode": "vertical-lr", direction: "rtl" });

const onArrow = (e: KeyboardEvent) => {
  const input = e.currentTarget as HTMLInputElement;
  const isForward = e.key === "ArrowLeft";
  if ((!isForward && e.key !== "ArrowRight") || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return;
  if (input.getAttribute("aria-orientation") === "vertical" || getComputedStyle(input).direction !== "rtl") return;
  e.preventDefault();
  const before = input.value;
  if (isForward) input.stepUp();
  else input.stepDown();
  if (input.value !== before) for (const type of ["input", "change"]) input.dispatchEvent(new Event(type, { bubbles: true }));
};
/** Internal: in languages written from right to left, the left arrow means more. Safari does not know. */
export const turnedArrows = Modifier.attach({
  name: "turnedArrows", value: null,
  setup: (el) => {
    el.addEventListener("keydown", onArrow);
    return () => el.removeEventListener("keydown", onArrow);
  },
});

const at = (fraction: number) => String(Number(fraction.toFixed(4)));

export interface SliderInput {
  value: number;
  attrs: Record<string, string | number | boolean | undefined>;
  onInput: (value: number) => void;
  onChange?: (value: number) => void;
  modifier?: ModifierChain;
}
/** Internal: the native slider. */
export const RangeInput = (p: SliderInput, scale: Scale, enabled: boolean): void => {
  Element("input", {
    modifier: turnedArrows.then(p.modifier), value: String(p.value),
    attrs: { type: "range", ...scale, disabled: !enabled, ...p.attrs },
    on: {
      input: (e) => p.onInput(Number(e.currentTarget.value)),
      ...(p.onChange && { change: (e: { currentTarget: unknown }) => p.onChange!(Number((e.currentTarget as HTMLInputElement).value)) }),
    },
  });
};

interface SliderLayoutProps extends SliderSlots<SliderThumb & { handle: number }> {
  orientation: SliderOrientation;
  scale: Scale;
  range: Range;
  /** Whether the filled part starts at the first handle, instead of at the start of the track. */
  isRange: boolean;
  enabled: boolean;
  drag: SliderDrag;
  inputs: SliderInput[];
  modifier: ModifierChain;
}
const MOST_STEPS = 50;
const everyStep = ({ min, max, step }: Scale): number[] => {
  const count = Math.round((max - min) / step);
  return count > MOST_STEPS ? [] : Array.from({ length: count + 1 }, (_, i) => Math.min(max, Number((min + i * step).toFixed(10))));
};

/** Internal: puts the parts of a drawn slider in place, with one native input per handle. */
export const SliderLayout = (p: SliderLayoutProps): void => {
  useSliderCss();
  const { scale, range, drag, enabled, thumb, mark, isRange } = p;
  const [start, end] = [fractionOf(range.start, scale), fractionOf(range.end, scale)];
  Element("div", {
    modifier: Modifier.attr("data-k-slider", p.orientation)
      .style({ "--k-slider-thumb": `${thumbSizeOf(p)}px`, "--k-slider-start": at(start), "--k-slider-end": at(end) })
      .then(pointerInput(drag, drag.listen)).then(p.modifier),
  }, () => {
    if (p.track) Element("div", { attrs: { "data-k-part": "track", "aria-hidden": "true" } }, p.track);
    if (p.fill) Element("div", { attrs: { "data-k-part": "fill", "data-k-between": isRange, "aria-hidden": "true" } }, p.fill);
    if (mark) {
      for (const value of p.marks ?? everyStep(scale)) {
        const fraction = fractionOf(value, scale);
        key(value, () => Element("div", {
          modifier: Modifier.style({ "--k-slider-at": at(fraction) }), attrs: { "data-k-part": "mark", "aria-hidden": "true" },
        }, () => mark({ value, fraction, isInside: value >= range.start && value <= range.end })));
      }
    }
    p.inputs.forEach((input, handle) => key(`handle-${handle}`, () => {
      RangeInput({
        ...input, modifier: (p.orientation === "vertical" ? upright : Modifier).then(input.modifier),
        attrs: { ...input.attrs, "data-k-ringless": Boolean(thumb) },
      }, scale, enabled);
      if (!thumb) return;
      const fraction = fractionOf(input.value, scale);
      Element("div", {
        modifier: Modifier.style({ "--k-slider-at": at(fraction) }), attrs: { "data-k-part": "thumb", "aria-hidden": "true" },
      }, () => thumb({ handle, value: input.value, fraction, isDragging: drag.active.value === handle, isEnabled: enabled }));
    }));
  });
};
