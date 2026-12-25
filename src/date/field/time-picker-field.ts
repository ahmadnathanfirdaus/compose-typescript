import { remember } from "../../runtime/remember.ts";
import { LocalLocale } from "../../i18n/locale.ts";
import { Arrangement } from "../../style/arrangement.ts";
import { Modifier } from "../../style/modifier.ts";
import { onKeyEvent } from "../../style/modifier/focus.ts";
import { Button } from "../../ui/button/button.ts";
import { Column } from "../../ui/layout/flex.ts";
import { Text } from "../../ui/text/text.ts";
import { timeProblem } from "../date-limits.ts";
import { formatTime } from "../format-date.ts";
import { rememberDateLabels } from "../labels.ts";
import type { LocalTime } from "../local-time.ts";
import { readTypedTime } from "../parse-time.ts";
import { TimePickerState } from "../picker-state.ts";
import { CLOCK_ICON, TimePicker, type TimeOptions } from "../time/time-picker.ts";
import { PickerField, type PickerFieldOptions } from "./picker-field.ts";

export interface TimePickerFieldProps extends PickerFieldOptions, TimeOptions {
  /** From rememberTimePickerState(). Or keep the time yourself, with `value` and `onValueChange`. */
  state?: TimePickerState;
  value?: LocalTime | null;
  /** null for an empty field, and for text that is not a time that can be chosen. See onProblemChange. */
  onValueChange?: (time: LocalTime | null) => void;
  /** Whether the picker has a dial. By default only when it opens from the bottom of a phone. */
  dial?: boolean;
}

// A popup is as wide as its content, and the dial has no width of its own.
const content = Modifier.fillMaxWidth().widthIn({ min: "min(280px, calc(100vw - 42px))" }).padding({ vertical: 4 });

/** A time that can be typed the way people write it, "19:30", "19.30", or "7:30 pm", or chosen with a picker. */
export const TimePickerField = (p: TimePickerFieldProps): void => {
  const own = remember(() => new TimePickerState());
  const state = p.state ?? own;
  const locale = p.locale ?? LocalLocale.current;
  const labels = rememberDateLabels("TimePickerField", p.labels, ["openClock", "confirm", "problem"]);
  const value = p.value === undefined ? state.selectedTime : p.value;
  const { min, max, minuteStep, hour12 } = p;
  const write = (time: LocalTime) => formatTime(time, locale, { hour12 });

  PickerField<LocalTime>({
    ...p, value,
    onValueChange: (time) => {
      if (p.value === undefined) state.selectedTime = time;
      p.onValueChange?.(time);
    },
    shown: value ? write(value) : "",
    read: (text) => {
      const typed = readTypedTime(text, locale);
      return typed && { value: typed.time, isComplete: typed.isComplete };
    },
    problemOf: (time) => timeProblem(time, { min, max, minuteStep }),
    problemText: (problem) => {
      const limit = problem === "too-early" ? min : problem === "too-late" ? max : undefined;
      return labels.problem(problem, limit ? write(limit) : null);
    },
    native: { type: "time", min, max, step: minuteStep && minuteStep * 60 },
    icon: CLOCK_ICON,
    openLabel: value ? `${labels.openClock}, ${write(value)}` : labels.openClock,
  }, (choose, overlay) => {
    // Enter in the hours or minutes would send the form around the field.
    const confirmWithEnter = onKeyEvent((e) => {
      if (e.type !== "keydown" || e.key !== "Enter" || !(e.target as HTMLElement).matches("input,[role=slider]")) return false;
      overlay.close();
      return true;
    });
    Column({ modifier: content.then(confirmWithEnter), verticalArrangement: Arrangement.spacedBy(16) }, () => {
      TimePicker({
        label: p.label, value, min, max, minuteStep, hour12, locale, labels: p.labels, dial: p.dial ?? overlay.kind.value === "sheet",
        modifier: Modifier.fillMaxWidth(), onValueChange: (time) => choose(time, false),
      });
      Button({ onClick: overlay.close, modifier: Modifier.fillMaxWidth() }, () => Text(labels.confirm));
    });
  });
};
