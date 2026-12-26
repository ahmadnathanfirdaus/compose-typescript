import { key, rememberElementRef, Modifier, Element } from "../../../framework.ts";
import { forcedShape, textCss } from "../../../building-blocks/index.ts";
import { formatTime, localTime, plainNumber, twoDigits } from "../../../date/index.ts";
import { edgeOf, readableOn } from "../../theme/color-from-accent.ts";
import { sunken } from "../../look/relief.ts";
import { Colors, Sizes, Typography } from "../../theme/theme.ts";
import type { TimeEntry } from "./time-entry.ts";
import type { TimePickerLook } from "./time-picker.ts";
import { dialAngle, dialPlace, dialRadius, dialValueAt, toHour12, type TimePart } from "./time-math.ts";

export interface TimeDialProps {
  entry: TimeEntry;
  part: TimePart;
  hour: number | null;
  minute: number | null;
  isPm: boolean;
  isHour12: boolean;
  minuteStep: number;
  locale: string;
  label: string;
  enabled: boolean;
  look: TimePickerLook;
}

const HAND = 44;
const face = Modifier.size("min(256px, 100%)").css({ "aspect-ratio": "1", height: "auto", "flex-shrink": "0", direction: "ltr" })
  .position("relative").css({ "touch-action": "none", "user-select": "none", "-webkit-user-select": "none", cursor: "pointer" });
const centeredOn = Modifier.position("absolute").css({ translate: "-50% -50%", "pointer-events": "none" });
const number = centeredOn.css({ "font-variant-numeric": "tabular-nums" });

/** The clock of Compose. Drag the hand, or use the arrow keys; Enter goes from the hours to the minutes. */
export const TimeDial = (p: TimeDialProps): void => {
  const { entry, part, isHour12, isPm, minuteStep, locale, enabled, look: { colors = {}, parts = {} } } = p;
  const onHandle = colors.handle ? readableOn(colors.handle) : Colors.onPrimary;
  const dial = rememberElementRef();
  const value = part === "hour" ? p.hour : p.minute;
  const options = { part, isHour12, isPm, minuteStep };

  const follow = (e: PointerEvent) => {
    const box = dial.current!.getBoundingClientRect();
    entry.set(part, dialValueAt((e.clientX - box.left) / box.width - 0.5, (e.clientY - box.top) / box.height - 0.5, options));
  };
  const next = () => { if (part === "hour") entry.part.value = "minute"; };

  const last = part === "hour" ? 23 : 59;
  Element("div", {
    ref: dial,
    modifier: face.then(sunken(colors.track, "50%")).border(1, colors.border ?? Colors.controlOutline).overrideWith(parts.dial),
    attrs: {
      role: "slider", tabindex: enabled ? 0 : -1, "aria-label": p.label, "aria-disabled": enabled ? null : "true",
      "aria-valuemin": 0, "aria-valuemax": last, "aria-valuenow": value ?? 0,
      "aria-valuetext": value === null ? "–" : part === "hour" ? formatTime(localTime(value, p.minute ?? 0), locale, { hour12: isHour12 }) : plainNumber(value, locale),
    },
    on: enabled ? {
      pointerdown: (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        dial.current!.focus({ preventScroll: true });
        dial.current!.setPointerCapture?.(e.pointerId);
        dial.current!.dataset.dragging = "";
        follow(e);
      },
      pointermove: (e) => { if ("dragging" in dial.current!.dataset) follow(e); },
      pointerup: () => {
        if (!("dragging" in dial.current!.dataset)) return;
        delete dial.current!.dataset.dragging;
        next();
      },
      pointercancel: () => { delete dial.current!.dataset.dragging; },
      keydown: (e) => {
        if (e.ctrlKey || e.altKey || e.metaKey) return;
        const far = part === "hour" ? 3 : Math.max(1, Math.round(10 / minuteStep));
        const steps: Record<string, number> = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: far, PageDown: -far };
        if (Object.hasOwn(steps, e.key)) entry.step(part, steps[e.key]);
        else if (e.key === "Home") entry.set(part, 0);
        else if (e.key === "End") entry.set(part, last);
        else if (e.key === "Enter" && part === "hour") next();
        else return;
        e.preventDefault();
      },
    } : undefined,
  }, () => {
    if (value !== null) Hand(value, options, p.look);
    const marks = part === "minute" ? Array.from({ length: 12 }, (_, i) => i * 5)
      : isHour12 ? Array.from({ length: 12 }, (_, i) => i + (isPm ? 12 : 0)) : Array.from({ length: 24 }, (_, i) => i);
    for (const mark of marks) {
      key(mark, () => {
        const text = part === "minute" ? twoDigits(mark, locale) : isHour12 ? plainNumber(toHour12(mark), locale) : mark === 0 ? twoDigits(0, locale) : plainNumber(mark, locale);
        const isInner = dialRadius(mark, options) < 0.3;
        Element("span", {
          modifier: number.style({ ...dialPlace(dialAngle(mark, part), dialRadius(mark, options)) })
            .css(textCss({ style: isInner ? Typography.bodySmall : Typography.body })).css({ "font-weight": mark === value ? "600" : "400" })
            .color(mark === value ? onHandle : isInner ? Colors.muted : colors.content ?? Colors.onSurface).overrideWith(parts.number),
          attrs: { "aria-hidden": "true", "data-k-on-hand": mark === value ? "" : null }, text,
        });
      });
    }
  });
};

/** The end of the hand is a key without the way down, because it is dragged and not pressed. */
const Hand = (value: number, options: { part: TimePart; isHour12: boolean }, { colors = {}, parts = {} }: TimePickerLook): void => {
  const color = colors.handle ?? Colors.primary;
  const [angle, radius] = [dialAngle(value, options.part), dialRadius(value, options)];
  Element("span", {
    modifier: Modifier.position("absolute").width(2).background(color).then(forcedShape("fill"))
      .css({ left: "calc(50% - 1px)", bottom: "50%", "transform-origin": "50% 100%", "pointer-events": "none" })
      .style({ height: `${radius * 100}%`, rotate: `${angle}deg` }),
  });
  Element("span", { modifier: centeredOn.size(8).borderRadius("50%").background(color).then(forcedShape("fill")).css({ left: "50%", top: "50%" }) });
  Element("span", {
    modifier: centeredOn.size(HAND).borderRadius("50%").background(color).shadow(`0 ${Sizes.edge} 0 ${colors.handle ? edgeOf(color) : Colors.primaryEdge}`).then(forcedShape("fill"))
      .css({ display: "grid", "place-items": "center" }).style({ ...dialPlace(angle, radius) }).overrideWith(parts.handle),
  }, () => {
    // Between two numbers there is nothing to read, so a dot shows the exact place.
    if (options.part === "minute" && value % 5) Element("span", { modifier: Modifier.size(4).borderRadius("50%").background(colors.handle ? readableOn(color) : Colors.onPrimary) });
  });
};
