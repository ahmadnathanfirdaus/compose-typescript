import { Element, type WithModifier } from "../../foundation/element.ts";
import { key } from "../../runtime/composer.ts";
import { rememberElementRef } from "../../runtime/remember.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { formatTime } from "../format-date.ts";
import { localTime } from "../local-time.ts";
import { plainNumber, twoDigits } from "../native-digits.ts";
import { LocalTimePicker } from "./basic-time-picker.ts";
import { dialAngle, dialPlace, dialRadius, dialValueAt, toHour12 } from "./time-math.ts";

/** One number on the dial. */
export interface DialNumber {
  value: number;
  /** The end of the hand lies below it. */
  isSelected: boolean;
  /** On the ring inside, which has the hours after noon of a dial with 24 hours. */
  isInner: boolean;
}
/** Where the hand is. */
export interface DialHand {
  value: number;
  /** From the top, in degrees, clockwise. */
  angle: number;
  /** How long it is, as a part of the width of the dial. */
  length: number;
  /** Where the middle of its end is, in percent of the dial. */
  left: string;
  top: string;
  /** It points at a minute that has no number. */
  isBetween: boolean;
}

export interface BasicTimeDialProps extends WithModifier {
  /** For every number. Its place comes with it. */
  numberModifier?: (number: DialNumber) => ModifierChain | undefined;
  /** Draws the hand, below the numbers. A thin line by default. */
  hand?: (hand: DialHand) => void;
}

const face = Modifier.size("min(256px, 100%)").css({ "aspect-ratio": "1", height: "auto", "flex-shrink": "0", direction: "ltr" })
  .position("relative").css({ "touch-action": "none", "user-select": "none", "-webkit-user-select": "none", cursor: "pointer" });
const centered = Modifier.position("absolute").css({ translate: "-50% -50%", "pointer-events": "none" });

/** The clock of a BasicTimePicker. Drag the hand, or use the arrow keys; Enter goes from the hours to the minutes. */
export const BasicTimeDial = (p: BasicTimeDialProps = {}): void => {
  const { entry, scope: { labels, part, isHour12, isPm, enabled }, minuteStep, locale } = LocalTimePicker.current;
  const dial = rememberElementRef();
  const { hour, minute } = entry.parts;
  const value = part === "hour" ? hour : minute;
  const options = { part, isHour12, isPm, minuteStep };

  const follow = (e: PointerEvent) => {
    const box = dial.current!.getBoundingClientRect();
    entry.set(part, dialValueAt((e.clientX - box.left) / box.width - 0.5, (e.clientY - box.top) / box.height - 0.5, options));
  };
  const next = () => { if (part === "hour") entry.part.value = "minute"; };

  const last = part === "hour" ? 23 : 59;
  Element("div", {
    ref: dial, modifier: face.overrideWith(p.modifier),
    attrs: {
      role: "slider", tabindex: enabled ? 0 : -1, "aria-label": part === "hour" ? labels.hours : labels.minutes, "aria-disabled": enabled ? null : "true",
      "aria-valuemin": 0, "aria-valuemax": last, "aria-valuenow": value ?? 0,
      "aria-valuetext": value === null ? "–" : part === "hour" ? formatTime(localTime(value, minute ?? 0), locale, { hour12: isHour12 }) : plainNumber(value, locale),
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
    if (value !== null) {
      const [angle, length] = [dialAngle(value, part), dialRadius(value, options)];
      (p.hand ?? PlainHand)({ value, angle, length, ...dialPlace(angle, length), isBetween: part === "minute" && value % 5 !== 0 });
    }
    const marks = part === "minute" ? Array.from({ length: 12 }, (_, i) => i * 5)
      : isHour12 ? Array.from({ length: 12 }, (_, i) => i + (isPm ? 12 : 0)) : Array.from({ length: 24 }, (_, i) => i);
    for (const mark of marks) {
      key(mark, () => {
        const text = part === "minute" ? twoDigits(mark, locale) : isHour12 ? plainNumber(toHour12(mark), locale) : mark === 0 ? twoDigits(0, locale) : plainNumber(mark, locale);
        const radius = dialRadius(mark, options);
        Element("span", {
          modifier: centered.style({ ...dialPlace(dialAngle(mark, part), radius) }).overrideWith(p.numberModifier?.({ value: mark, isSelected: mark === value, isInner: radius < 0.3 })),
          attrs: { "aria-hidden": "true", "data-k-on-hand": mark === value ? "" : null }, text,
        });
      });
    }
  });
};

/** From the middle of the dial to where the hand points. For a hand of your own, start with this. */
export const dialHandLine = ({ angle, length }: Pick<DialHand, "angle" | "length">, width: number): ModifierChain =>
  Modifier.position("absolute").width(width).css({ left: `calc(50% - ${width / 2}px)`, bottom: "50%", "transform-origin": "50% 100%", "pointer-events": "none" })
    .style({ height: `${length * 100}%`, rotate: `${angle}deg` });

const PlainHand = (hand: DialHand): void => Element("span", { modifier: dialHandLine(hand, 2).background("currentColor") });
