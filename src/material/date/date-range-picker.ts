import { Element, Modifier, mutableStateOf, remember, rememberLocale } from "../../framework.ts";
import {
  BasicDateField, DateRangePickerState, EMPTY_RANGE, formatDate, rememberDateRangeSelection, type CalendarOptions, type DateFieldBehavior, type DateFieldScope, type DateRange, type DateRangeSelection, type LocalDate,
} from "../../date/index.ts";
import { isEnabledHere } from "../form/enabled.ts";
import { FormHelperText } from "../form/form-helper-text.ts";
import { lookFor } from "../look/customize.ts";
import { Typography } from "../typography/typography.ts";
import { calendarOptionsOf, type WithCalendarLook } from "./date-picker.ts";
import { RangeView, type DateRangeOptions } from "./date-range-calendar.ts";
import { dateWords } from "./date-words.ts";
import { ActionBar, pickerBox, PickerOverlay } from "./picker-overlay.ts";
import { CALENDAR, PickerTextField, type PickerFieldDefaults, type PickerFieldOptions } from "./picker-text-field.ts";
import { PickersToolbar, ToolbarDate } from "./pickers-toolbar.ts";

declare module "../look/customize.ts" {
  interface MaterialComponents { dateRangePicker: PickerFieldDefaults }
}
export interface DateRangePickerProps extends Omit<PickerFieldOptions, "name" | "onProblemChange" | "startAdornment" | "endAdornment">, CalendarOptions, Pick<DateFieldBehavior, "format" | "initialMonth" | "today">, DateRangeOptions, WithCalendarLook {
  /** Without it, the fields keep the range themselves. */
  value?: DateRange;
  /** After one of the two dates the other one can still be null. */
  onValueChange?: (range: DateRange) => void;
  /** The labels of the two fields. `label` is the name of both together, for screen readers and above the calendar. Default: "Start" */
  startLabel?: string;
  /** Default: "End" */
  endLabel?: string;
  /** Names for the two dates in a form. */
  startName?: string;
  /** The same for the last day. */
  endName?: string;
}

/**
 * A first and a last day, in two fields next to each other. Both can be typed, and both open one calendar with two months:
 *
 *   DateRangePicker({ label: "Stay", value: stay.value, onValueChange: (range) => { stay.value = range; }, min: today });
 *
 * It closes after the last day was chosen. On phones it is a dialog with one month. `presets` are buttons for ranges that people choose often.
 */
export const DateRangePicker = (props: DateRangePickerProps): void => {
  const p: DateRangePickerProps = { ...props, ...lookFor("dateRangePicker", props) };
  const { startLabel = "Start", endLabel = "End", startName, endName, error, helperText, animationSpec, modifier, value: given, onValueChange, ...shared } = p;
  const own = remember(() => mutableStateOf<DateRange>(EMPTY_RANGE));
  const range = given ?? own.value;
  const change = (next: DateRange) => {
    own.value = next;
    onValueChange?.(next);
  };
  const labels = dateWords(p.labels);
  const enabled = isEnabledHere(p.enabled);
  const half = (side: keyof DateRange): void => {
    const label = side === "start" ? startLabel : endLabel;
    const field = { ...shared, label, enabled, error: error === undefined ? undefined : null, modifier: Modifier.css({ "min-width": "0" }).sm((at) => at.css({ flex: p.fullWidth ? "1 1 0" : "0 1 246px" })) };
    BasicDateField({
      ...shared, placeholder: p.placeholder || " ", enabled, labels, invalid: p.invalid || Boolean(error), name: side === "start" ? startName : endName, autofocus: side === "start" && p.autofocus,
      value: range[side], min: side === "end" && range.start && !(p.min && p.min > range.start) ? range.start : p.min,
      // A first day after the last one begins a new range.
      onValueChange: (date) => change(side === "end" ? { ...range, end: date } : { start: date, end: date && range.end && date > range.end ? null : range.end }),
      picker: (scope) => PickerOverlay(scope, p.label, { popup: () => RangePopup(p, scope, range, change), dialog: () => RangeDialog(p, scope, range, change) }),
    }, (scope) => PickerTextField(field, scope, CALENDAR));
  };
  Element("div", { modifier: Modifier.css({ display: "inline-flex", "flex-direction": "column", "max-width": "100%", ...(p.fullWidth && { width: "100%" }) }).attrs({ role: "group", "aria-label": p.label }).overrideWith(modifier) }, () => {
    // Next to each other the dates would be cut off on a phone.
    Element("div", { modifier: Modifier.css({ display: "flex", "flex-direction": "column", gap: "16px" }).sm((at) => at.css({ "flex-direction": "row" })) }, () => {
      half("start");
      Typography("\u2013", { as: "span", modifier: Modifier.css({ display: "none", "margin-top": p.size === "small" ? "8px" : "16px" }).sm((at) => at.css({ display: "inline" })).attr("aria-hidden", "true") });
      half("end");
    });
    FormHelperText(error || helperText || null, { invalid: Boolean(error), enabled, contained: true, animationSpec });
  });
};

const selectionFor = (p: DateRangePickerProps, field: DateFieldScope, state: DateRangePickerState, value: DateRange, onValueChange: (range: DateRange) => void): DateRangeSelection => {
  const { presets, allowGaps, min, max, isSelectable, timeZone } = p;
  return rememberDateRangeSelection({ state, value, onValueChange, presets, allowGaps, min, max, isSelectable, timeZone, today: field.today ?? undefined });
};
const rememberMonth = (p: DateRangePickerProps, range: DateRange): DateRangePickerState => remember(() => new DateRangePickerState({ initialMonth: range.start ?? range.end ?? p.initialMonth }));

const RangePopup = (p: DateRangePickerProps, field: DateFieldScope, range: DateRange, change: (range: DateRange) => void): void => {
  const selection = selectionFor(p, field, rememberMonth(p, range), range, (next) => {
    change(next);
    if (next.end) field.close();
  });
  RangeView({ ...calendarOptionsOf(p), calendars: p.calendars }, selection);
};

const RangeDialog = (p: DateRangePickerProps, field: DateFieldScope, range: DateRange, change: (range: DateRange) => void): void => {
  const draft = remember(() => mutableStateOf(range));
  const { start, end } = draft.value;
  const locale = p.locale ?? rememberLocale();
  const selection = selectionFor(p, field, rememberMonth(p, range), draft.value, (next) => { draft.value = next; });
  const short = (date: LocalDate | null) => (date ? formatDate(date, locale, { month: "short", day: "numeric" }) : "\u2026");
  Element("div", { modifier: pickerBox() }, () => {
    PickersToolbar(p.label, p.toolbar, () => ToolbarDate(start ? `${short(start)} \u2013 ${short(end)}` : "\u2013"));
    RangeView({ ...calendarOptionsOf(p), calendars: 1 }, selection);
    ActionBar({ labels: field.labels, onCancel: field.close, onConfirm: start && end ? () => { change(draft.value); field.close(); } : null });
  });
};
