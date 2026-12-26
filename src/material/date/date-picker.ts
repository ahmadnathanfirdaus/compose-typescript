import { Element, remember, rememberLocale } from "../../framework.ts";
import { BasicDateField, DatePickerState, rememberDateFieldSelection, type CalendarOptions, type CalendarSelection, type DateFieldBehavior, type DateFieldScope } from "../../date/index.ts";
import { isEnabledHere } from "../form/enabled.ts";
import { lookFor } from "../look/customize.ts";
import { Calendar, type DateCalendarDefaults } from "./calendar.ts";
import { dateWords } from "./date-words.ts";
import { ActionBar, pickerBox, PickerOverlay } from "./picker-overlay.ts";
import { CALENDAR, PickerTextField, type PickerFieldDefaults, type PickerFieldOptions } from "./picker-text-field.ts";
import { PickersToolbar, ToolbarDate, type PickersToolbarDefaults } from "./pickers-toolbar.ts";
import { shortDate } from "./static-pickers.ts";

/** What the calendar in a picker looks like. The other options are those of the field. */
export interface WithCalendarLook {
  /** What the calendar looks like, with the options of a DateCalendar. */
  calendar?: DateCalendarDefaults;
  /** What is above the calendar on a phone. */
  toolbar?: PickersToolbarDefaults;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { datePicker: PickerFieldDefaults }
}
export interface DatePickerProps extends PickerFieldOptions, CalendarOptions, Omit<DateFieldBehavior, keyof PickerFieldOptions | keyof CalendarOptions>, WithCalendarLook {}

/** Internal: the options of a calendar among those of a picker. */
export const calendarOptionsOf = (p: CalendarOptions & WithCalendarLook & { label: string }) => {
  const { min, max, isSelectable, locale, firstDay, showWeekNumbers, showOutsideDates, timeZone, dayContent, dayDescription, dayModifier, dayHeight, initialView, labels, label, calendar } = p;
  return { min, max, isSelectable, locale, firstDay, showWeekNumbers, showOutsideDates, timeZone, dayContent, dayDescription, dayModifier, dayHeight, initialView, labels, contentDescription: label, autofocus: true, ...calendar };
};

/**
 * A date that people type the way they write it, "12/26/2026" or "26 Dec 2026", or choose from a calendar. That opens next to the field, and
 * on phones as a dialog:
 *
 *   DatePicker({ label: "Birthday", value: day.value, onValueChange: (date) => { day.value = date; }, max: today });
 *
 * A year of two digits is never later than `max`, so "95" is a birth year when `max` is today. What is wrong with a text is said below the
 * field once people leave it.
 */
export const DatePicker = (props: DatePickerProps): void => {
  const p: DatePickerProps = { ...props, ...lookFor("datePicker", props) };
  BasicDateField({
    ...p, placeholder: p.placeholder || " ", enabled: isEnabledHere(p.enabled), labels: dateWords(p.labels), invalid: p.invalid || Boolean(p.error),
    picker: (field) => PickerOverlay(field, p.label, {
      popup: () => Calendar({ ...calendarOptionsOf(p), today: field.today, selection: rememberDateFieldSelection(field) }), dialog: () => DateDialog(p, field),
    }),
  }, (field) => PickerTextField(p, field, CALENDAR));
};

/** Nothing changes until the button that confirms is pressed. */
const DateDialog = (p: DatePickerProps, field: DateFieldScope): void => {
  const state = remember(() => new DatePickerState({ initialDate: field.value, initialMonth: field.value ?? field.initialMonth }));
  const locale = p.locale ?? rememberLocale();
  const date = state.selectedDate;
  const selection: CalendarSelection = { display: state, marks: { selected: date ? [date] : [] }, isMultiple: false, onPick: (picked) => state.select(picked) };
  Element("div", { modifier: pickerBox() }, () => {
    PickersToolbar(p.label, p.toolbar, () => ToolbarDate(shortDate(date, locale)));
    Calendar({ ...calendarOptionsOf(p), today: field.today, selection });
    ActionBar({ labels: field.labels, onCancel: field.close, onConfirm: date && (() => field.choose(date, true)) });
  });
};
