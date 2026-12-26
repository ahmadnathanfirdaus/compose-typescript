import { rememberLocale } from "../../i18n/locale.ts";
import { remember } from "../../runtime/remember.ts";
import type { ModifierChain } from "../../style/modifier.ts";
import { onKeyEvent } from "../../style/modifier/focus.ts";
import { rememberDateLabels } from "../date-labels.ts";
import { timeProblem } from "../date-limits.ts";
import { formatTime } from "../format-date.ts";
import type { LocalTime } from "../local-time.ts";
import { readTypedTime } from "../parse-time.ts";
import { TimePickerState } from "../picker-state.ts";
import type { TimeOptions } from "../time/basic-time-picker.ts";
import { PickerField, type PickerFieldBehavior, type PickerFieldScope } from "./picker-field.ts";

/** What a field for a time does, whatever it looks like. */
export interface TimeFieldBehavior extends PickerFieldBehavior, TimeOptions {
  /** From rememberTimePickerState(). Or keep the time yourself, with `value` and `onValueChange`. */
  state?: TimePickerState;
  /** The time in the field, such as "19:30", or null for an empty one. */
  value?: LocalTime | null;
  /** null for an empty field, and for text that is not a time that can be chosen. See onProblemChange. */
  onValueChange?: (time: LocalTime | null) => void;
}
export interface TimeFieldScope extends PickerFieldScope<LocalTime> {
  /** Belongs around the picker: Enter in the hours or minutes closes it, instead of sending the form around the field. */
  enterCloses: ModifierChain;
}
export interface BasicTimeFieldProps extends TimeFieldBehavior {
  /** Draws what opens, such as a BasicPopup with a BasicTimePicker. It is called all the time, so what opens can also close smoothly. */
  picker?: (field: TimeFieldScope) => void;
}

export const enterCloses = (field: PickerFieldScope): ModifierChain => onKeyEvent((e) => {
  if (e.type !== "keydown" || e.key !== "Enter" || !(e.target as HTMLElement).matches("input,[role=slider]")) return false;
  field.close();
  return true;
});

/**
 * A time that can be typed the way people write it, "19:30", "19.30", or "7:30 pm", or chosen in a picker, without a look. It is used
 * like BasicDateField, and what the picker chooses goes to `field.choose`.
 */
export const BasicTimeField = (p: BasicTimeFieldProps, content: (field: TimeFieldScope) => void): void => {
  const own = remember(() => new TimePickerState());
  const state = p.state ?? own;
  const locale = p.locale ?? rememberLocale();
  const labels = rememberDateLabels("BasicTimeField", p.labels, ["openClock", "problem"]);
  const value = p.value === undefined ? state.selectedTime : p.value;
  const { min, max, minuteStep, hour12 } = p;
  const write = (time: LocalTime) => formatTime(time, locale, { hour12 });

  PickerField<LocalTime, TimeFieldScope>({
    name: p.name, placeholder: p.placeholder, autocomplete: p.autocomplete, inputMode: p.inputMode, autofocus: p.autofocus, required: p.required, enabled: p.enabled, invalid: p.invalid,
    onProblemChange: p.onProblemChange, value, labels, picker: p.picker,
    scopeOf: (field) => ({ ...field, enterCloses: enterCloses(field) }),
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
    openLabel: value ? `${labels.openClock}, ${write(value)}` : labels.openClock,
  }, content);
};
