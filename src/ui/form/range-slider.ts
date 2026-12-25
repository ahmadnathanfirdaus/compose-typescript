import { forcedShape } from "../../style/forced-colors.ts";
import { flushSync, key } from "../../runtime/composer.ts";
import { remember, rememberElementRef, rememberUpdatedState } from "../../runtime/remember.ts";
import { mutableStateOf, type State } from "../../runtime/state.ts";
import { Alignment, Arrangement } from "../../style/arrangement.ts";
import { widgetCss } from "../../style/css-registry.ts";
import { pointerInput, type PointerInputScope } from "../../style/modifier/pointer-input.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors, Shapes, Typography } from "../../style/theme.ts";
import { Element, type WithModifier } from "../element.ts";
import { Column, Row } from "../layout/flex.ts";
import { Text } from "../text/text.ts";
import { fractionOf, moveEnd, nearestEnd, snapToStep, type Range, type Scale } from "./slider-parts.ts";

export interface RangeSliderProps extends WithModifier {
  label: string;
  value: Range;
  onValueChange: (value: Range) => void;
  /** Once, when the person lets go or uses a key. For work that is too heavy to do while dragging. */
  onValueChangeFinished?: (value: Range) => void;
  min?: number;
  max?: number;
  step?: number;
  /** The two ends never come closer than this. */
  minDistance?: number;
  /** Names of the two handles, e.g. "Lowest price" and "Highest price". */
  startLabel: string;
  endLabel: string;
  /** A value in words, shown and read aloud, e.g. "Rp 100.000". */
  valueText?: (value: number) => string;
  /** A mark for every step. */
  showSteps?: boolean;
  enabled?: boolean;
}

const THUMB = 20;
const transparentThumb = `appearance:none;-webkit-appearance:none;width:${THUMB}px;height:${THUMB}px;border:0;background:none`;
// The inputs are only there for the keyboard and for screen readers. What people see is drawn below them.
const useRangeCss = widgetCss("range", [
  "[data-k-range]{appearance:none;-webkit-appearance:none;background:none;pointer-events:none;outline:none}",
  `[data-k-range]::-webkit-slider-thumb{${transparentThumb}}`,
  `[data-k-range]::-moz-range-thumb{${transparentThumb}}`,
  "[data-k-range]:focus-visible+[data-k-thumb]{outline:2px solid var(--k-primary);outline-offset:3px}",
]);

type Latest = RangeSliderProps & { scale: Scale };

class RangeDrag {
  /** The end that is being dragged. */
  readonly active = mutableStateOf<"start" | "end" | null>(null);

  constructor(private readonly latest: State<Latest>) {}

  set(end: "start" | "end", value: number): void {
    const { value: range, scale, minDistance = 0, onValueChange } = this.latest.value;
    const next = moveEnd(range, end, value, scale, minDistance);
    if (next.start !== range.start || next.end !== range.end) onValueChange(next);
  }
  finish(): void {
    // The last movement may still be on its way to the app and back.
    flushSync();
    this.latest.value.onValueChangeFinished?.(this.latest.value.value);
  }

  readonly listen = (scope: PointerInputScope): void => {
    let pointer: number | null = null;
    let end: "start" | "end" | null = null;
    const valueAt = (e: PointerEvent) => {
      const { scale } = this.latest.value;
      const { width } = scope.size;
      const x = scope.positionOf(e).x - THUMB / 2;
      const fraction = Math.min(1, Math.max(0, x / Math.max(1, width - THUMB)));
      const rtl = getComputedStyle(scope.element).direction === "rtl";
      return scale.min + (rtl ? 1 - fraction : fraction) * (scale.max - scale.min);
    };
    const move = (e: PointerEvent) => {
      const { value: range, scale } = this.latest.value;
      const value = valueAt(e);
      if (!end) {
        // Both handles are here: the first real movement tells which one is meant.
        end = nearestEnd(range, snapToStep(value, scale));
        if (!end) return;
        this.start(scope.element, end);
      }
      this.set(end, value);
    };
    scope.on("pointerdown", (e) => {
      if (pointer !== null || !e.isPrimary || e.button !== 0 || this.latest.value.enabled === false) return;
      pointer = e.pointerId;
      scope.capture(e);
      end = nearestEnd(this.latest.value.value, valueAt(e));
      if (end) this.start(scope.element, end);
      move(e);
    });
    // The browser would take the focus away from the handle again, and start to select text.
    scope.on("mousedown", (e) => e.preventDefault());
    scope.on("pointermove", (e) => { if (e.pointerId === pointer) move(e); });
    const stop = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      [pointer, end] = [null, null];
      this.active.value = null;
      this.finish();
    };
    scope.on("pointerup", stop);
    scope.on("pointercancel", stop);
  };

  private start(track: HTMLElement, end: "start" | "end"): void {
    this.active.value = end;
    // Arrow keys then go on from where the finger left it.
    track.querySelector<HTMLElement>(`[data-k-range=${end}]`)?.focus({ preventScroll: true });
  }
}

const line = Modifier.position("absolute", { top: 20 }).height(4).borderRadius(2).css({ "pointer-events": "none" });
const thumbLook = Modifier.position("absolute", { top: 22 - THUMB / 2 }).size(THUMB).borderRadius(THUMB / 2).background(Colors.primary)
  .css({ "pointer-events": "none", "margin-inline-start": `${-THUMB / 2}px` });
const bubble = Modifier.position("absolute", { bottom: THUMB + 6 }).css({ left: "50%", translate: "-50% 0", "white-space": "nowrap", "pointer-events": "none" })
  .background(Colors.inverseSurface).color(Colors.onInverseSurface).borderRadius(Shapes.extraSmall).padding({ horizontal: 8, vertical: 3 });
/** Handles stay inside the track, like those of the browser. */
const along = (fraction: number) => `calc(${THUMB / 2}px + (100% - ${THUMB}px) * ${Number(fraction.toFixed(4))})`;

/** Chooses a part of a scale, e.g. a price from and to. Every handle works with the arrow keys, Page Up and Down, Home, and End. */
export const RangeSlider = (p: RangeSliderProps): void => {
  useRangeCss();
  const { min = 0, max = 100, step = 1, value, enabled = true, valueText = String } = p;
  const scale = { min, max, step };
  const latest = rememberUpdatedState<Latest>({ ...p, scale });
  const drag = remember(() => new RangeDrag(latest));
  const track = rememberElementRef();
  const [from, to] = [fractionOf(value.start, scale), fractionOf(value.end, scale)];

  Column({
    modifier: Modifier.fillMaxWidth().alpha(enabled ? 1 : 0.5).attrs({ role: "group", "aria-label": p.label }).then(p.modifier), verticalArrangement: Arrangement.spacedBy(2),
  }, () => {
    Row({ modifier: Modifier.fillMaxWidth().attr("aria-hidden", "true"), horizontalArrangement: Arrangement.SpaceBetween, verticalAlignment: Alignment.CenterVertically }, () => {
      Text(p.label, { style: Typography.label });
      Text(`${valueText(value.start)} – ${valueText(value.end)}`, { style: Typography.label, modifier: Modifier.css({ "font-variant-numeric": "tabular-nums" }) });
    });
    Element("div", {
      ref: track,
      modifier: Modifier.position("relative").fillMaxWidth().height(44).css({ "touch-action": "pan-y pinch-zoom", cursor: enabled ? "pointer" : "not-allowed" })
        .then(pointerInput(drag, drag.listen)),
    }, () => {
      Element("div", { modifier: line.background(Colors.outline).css({ "inset-inline": "0" }).then(forcedShape("rest")) });
      Element("div", { modifier: line.background(Colors.primary).then(forcedShape("fill")).style({ "inset-inline-start": along(from), "inset-inline-end": along(1 - to) }) });
      if (p.showSteps) Steps(scale, value);
      for (const end of ["start", "end"] as const) {
        key(end, () => {
          const now = value[end];
          Element("input", {
            value: String(now),
            modifier: Modifier.position("absolute", { top: 0, left: 0 }).size("100%").margin(0),
            attrs: {
              type: "range", min, max, step, disabled: !enabled, "data-k-range": end,
              "aria-label": end === "start" ? p.startLabel : p.endLabel, "aria-valuetext": valueText(now),
            },
            on: { input: (e) => drag.set(end, Number(e.currentTarget.value)), change: () => drag.finish() },
          });
          Element("div", { modifier: thumbLook.then(forcedShape("fill")).style({ "inset-inline-start": along(end === "start" ? from : to) }), attrs: { "data-k-thumb": "" } }, () => {
            if (drag.active.value === end) Text(valueText(now), { style: Typography.labelSmall, modifier: bubble });
          });
        });
      }
    });
  });
};

const MOST_STEPS = 50;
const Steps = (scale: Scale, value: Range): void => {
  const count = Math.round((scale.max - scale.min) / scale.step);
  if (count > MOST_STEPS) return;
  for (let i = 0; i <= count; i++) {
    const at = scale.min + i * scale.step;
    const inside = at >= value.start && at <= value.end;
    Element("div", {
      modifier: Modifier.position("absolute", { top: 21 }).size(2).borderRadius(1).background(inside ? Colors.onPrimary : Colors.muted)
        .css({ "pointer-events": "none", "margin-inline-start": "-1px" }).style({ "inset-inline-start": along(i / count) }),
    });
  }
};
