import type { WithModifier } from "../../../framework.ts";
import {
  rememberDateSelection, rememberMultipleDateSelection, type CalendarOptions, type DatePickerState, type LocalDate,
} from "../../../date/index.ts";
import { Calendar, type CalendarLook } from "./calendar.ts";

export interface PickerBasics extends CalendarOptions, WithModifier, CalendarLook {
  /** What the date is for, e.g. "Birthday". Names the calendar for screen readers. */
  label: string;
  enabled?: boolean;
  /** The day that is marked as today, for apps with a clock of their own. */
  today?: LocalDate;
  /** Takes the focus when the dialog around it opens. */
  autofocus?: boolean;
}

export interface DatePickerProps extends PickerBasics {
  /** From rememberDatePickerState(). Or keep the date yourself, with `value` and `onValueChange`. */
  state?: DatePickerState;
  value?: LocalDate | null;
  onValueChange?: (date: LocalDate) => void;
  /** Sends the date with a form, as "2026-12-26". */
  name?: string;
}

/** A calendar on the page to choose one date from. */
export const DatePicker = (p: DatePickerProps): void => {
  const { state, value, onValueChange, ...rest } = p;
  Calendar({ ...rest, component: "DatePicker", selection: rememberDateSelection({ state, value, onValueChange }) });
};

export interface MultipleDatePickerProps extends PickerBasics {
  /** In any order. onValuesChange gives them back with the earliest first. */
  values: readonly LocalDate[];
  onValuesChange: (dates: LocalDate[]) => void;
  /** More than this cannot be chosen. */
  maxCount?: number;
  /** Sends every date under this name. */
  name?: string;
}

/** A calendar where every click adds a date or takes it away. */
export const MultipleDatePicker = (p: MultipleDatePickerProps): void => {
  const { values, onValuesChange, maxCount, ...rest } = p;
  Calendar({ ...rest, component: "MultipleDatePicker", selection: rememberMultipleDateSelection({ values, onValuesChange, maxCount }) });
};
