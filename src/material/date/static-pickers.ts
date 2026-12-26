import { Element, remember, rememberLocale, type ModifierChain } from "../../framework.ts";
import { BasicTimePicker, DatePickerState, formatDate, type LocalDate } from "../../date/index.ts";
import { isEnabledHere } from "../form/enabled.ts";
import { lookFor } from "../look/customize.ts";
import { Colors } from "../theme/theme.ts";
import { DateCalendar, type DateCalendarProps } from "./calendar.ts";
import { dateWords } from "./date-words.ts";
import { pickerBox } from "./picker-overlay.ts";
import { PickersToolbar, ToolbarDate, ToolbarTime, type PickersToolbarDefaults } from "./pickers-toolbar.ts";
import { ClockView, clockBox, type TimeClockProps } from "./time-clock.ts";

interface WithToolbar {
  /** What it is for, e.g. "Birthday". It stands above, and names it for screen readers. */
  label: string;
  /** What the part above looks like. */
  toolbar?: PickersToolbarDefaults;
}
export interface StaticDatePickerProps extends Omit<DateCalendarProps, "contentDescription" | "selection">, WithToolbar {}
export interface StaticTimePickerProps extends Omit<TimeClockProps, "contentDescription">, WithToolbar {}

const sheet = (own: ModifierChain | undefined): ModifierChain => pickerBox().css({ width: "fit-content", "min-width": "min(320px,100%)", "max-width": "100%", "background-color": Colors.backgroundPaper }).overrideWith(own);
/** Internal: a date as it stands in a toolbar, "Sat, Dec 26". */
export const shortDate = (date: LocalDate | null, locale: string): string => (date ? formatDate(date, locale, { weekday: "short", day: "numeric", month: "short" }) : "\u2013");

/** What a DatePicker opens on a phone, as a part of the page: a calendar with the chosen date above it in large letters. */
export const StaticDatePicker = (p: StaticDatePickerProps): void => {
  const { label, toolbar, modifier, state: given, value, onValueChange, ...rest } = p;
  const locale = p.locale ?? rememberLocale();
  const own = remember(() => new DatePickerState());
  const state = given ?? own;
  Element("div", { modifier: sheet(modifier) }, () => {
    PickersToolbar(label, toolbar, () => ToolbarDate(shortDate(value === undefined ? state.selectedDate : value, locale)));
    DateCalendar({ ...rest, contentDescription: label, state, value, onValueChange });
  });
};

/** What a TimePicker opens on a phone, as a part of the page: a clock with the time above it, which can be typed too. */
export const StaticTimePicker = (props: StaticTimePickerProps): void => {
  const p = { ...props, ...lookFor("timeClock", props) };
  const { label, toolbar, modifier, shape: _, textStyle: __, contentPadding: ___, colors, parts, hideViewSwitcher, labels, ...behavior } = p;
  BasicTimePicker({ ...behavior, dial: true, enabled: isEnabledHere(p.enabled), label, labels: dateWords(labels), modifier: sheet(modifier) }, (time) => {
    PickersToolbar(label, toolbar, (look) => ToolbarTime(time, look));
    Element("div", { modifier: clockBox }, () => ClockView(time, { colors, parts, hideViewSwitcher, hidesPeriod: true }));
  });
};
