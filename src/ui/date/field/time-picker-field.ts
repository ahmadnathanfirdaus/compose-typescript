import { rememberLocale, remember, Arrangement, Modifier, onKeyEvent, Column } from "../../../framework.ts";
import { timeProblem, formatTime, readTypedTime, TimePickerState, type LocalTime } from "../../../date/index.ts";
import { Button } from "../../button/button.ts";
import { Text } from "../../text/text.ts";
import { rememberDateLabels } from "../labels.ts";
import type { FieldLook } from "../../form/field-look.ts";
import { lookFor } from "../../look/customize.ts";
import { CLOCK_ICON, TimePicker, type TimeOptions, type TimePickerLook } from "../time/time-picker.ts";
import { PickerField, type PickerFieldOptions } from "./picker-field.ts";

declare module "../../look/customize.ts" {
  interface ComponentLooks { timePickerField: FieldLook }
}

export interface TimePickerFieldProps extends PickerFieldOptions, TimeOptions {
  /** From rememberTimePickerState(). Or keep the time yourself, with `value` and `onValueChange`. */
  state?: TimePickerState;
  value?: LocalTime | null;
  /** null for an empty field, and for text that is not a time that can be chosen. See onProblemChange. */
  onValueChange?: (time: LocalTime | null) => void;
  /** Whether the picker has a dial. By default only when it opens from the bottom of a phone. */
  dial?: boolean;
  /** The look of the picker that opens. `shape`, `colors`, and so on are those of the field. */
  picker?: TimePickerLook;
}

// A popup is as wide as its content, and the dial has no width of its own.
const content = Modifier.fillMaxWidth().widthIn({ min: "min(280px, calc(100vw - 42px))" }).padding({ vertical: 4 });

/** A time that can be typed the way people write it, "19:30", "19.30", or "7:30 pm", or chosen with a picker. */
export const TimePickerField = (props: TimePickerFieldProps): void => {
  const p: TimePickerFieldProps = { ...props, ...lookFor("timePickerField", props) };
  const own = remember(() => new TimePickerState());
  const state = p.state ?? own;
  const locale = p.locale ?? rememberLocale();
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
        ...p.picker, label: p.label, value, min, max, minuteStep, hour12, locale, labels: p.labels, dial: p.dial ?? overlay.kind.value === "sheet",
        modifier: Modifier.fillMaxWidth(), onValueChange: (time) => choose(time, false),
      });
      Button({ onClick: overlay.close, modifier: Modifier.fillMaxWidth() }, () => Text(labels.confirm));
    });
  });
};
