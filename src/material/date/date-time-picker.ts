import { Element, Modifier, mutableStateOf, remember, rememberLocale, Row } from "../../framework.ts";
import {
  BasicDateTimeField, BasicTimePicker, formatDate, rememberDateSelection, rememberDateTimeHalves, type CalendarOptions, type DateTimeFieldBehavior, type DateTimeFieldScope, type LocalDateTime, type TimePickerScope,
} from "../../date/index.ts";
import { Divider } from "../divider/index.ts";
import { isEnabledHere } from "../form/enabled.ts";
import { SvgIcon } from "../icon/svg-icon.ts";
import { lookFor } from "../look/customize.ts";
import { Tab, Tabs } from "../tabs/index.ts";
import { Colors } from "../theme/theme.ts";
import { Typography } from "../typography/typography.ts";
import { Calendar } from "./calendar.ts";
import { calendarOptionsOf, type WithCalendarLook } from "./date-picker.ts";
import { dateWords } from "./date-words.ts";
import { DigitalView } from "./digital-clock.ts";
import { ActionBar, enterAccepts, pickerBox, PickerOverlay } from "./picker-overlay.ts";
import { CALENDAR, CLOCK, PickerTextField, type PickerFieldDefaults, type PickerFieldOptions } from "./picker-text-field.ts";
import { PickersToolbar, ToolbarTime } from "./pickers-toolbar.ts";
import { clockBox, ClockView } from "./time-clock.ts";
import type { WithClockLook } from "./time-picker.ts";

declare module "../look/customize.ts" {
  interface MaterialComponents { dateTimePicker: PickerFieldDefaults }
}
export interface DateTimePickerProps extends PickerFieldOptions, Omit<CalendarOptions, "min" | "max">, Omit<DateTimeFieldBehavior, keyof PickerFieldOptions | keyof CalendarOptions>, WithCalendarLook, WithClockLook {
  /** The first moment that can be chosen, such as "2026-12-26T09:00". */
  min?: LocalDateTime;
  /** The last one. */
  max?: LocalDateTime;
}

/**
 * A date with a time in one field, "12/26/2026, 7:30 PM", to type or to choose. A calendar with lists for the time opens next to the field,
 * and on phones a dialog that asks for the date first:
 *
 *   DateTimePicker({ label: "Meeting", value: start.value, onValueChange: (next) => { start.value = next; } });
 *
 * The value is what the clock on the wall shows, "2026-12-26T19:30". With a `timeZone`, toInstant() of compose-typescript/date makes a
 * moment of it.
 */
export const DateTimePicker = (props: DateTimePickerProps): void => {
  const p: DateTimePickerProps = { ...props, ...lookFor("dateTimePicker", props) };
  BasicDateTimeField({
    ...p, placeholder: p.placeholder || " ", enabled: isEnabledHere(p.enabled), labels: dateWords(p.labels), invalid: p.invalid || Boolean(p.error),
    picker: (field) => PickerOverlay(field, p.label, { popup: () => DateTimePopup(p, field), dialog: () => DateTimeDialog(p, field) }),
  }, (field) => PickerTextField(p, field, CALENDAR));
};

/** The calendar and the clock work on the same value. */
const rememberParts = (p: DateTimePickerProps, field: DateTimeFieldScope, value: LocalDateTime | null, onValueChange: (value: LocalDateTime | null) => void, onDate?: () => void) => {
  const { min, max, hour12, locale, timeZone, minuteStep } = p;
  const { date, time, problem } = rememberDateTimeHalves({ value, onValueChange, min, max, hour12, locale, timeZone, labels: field.labels, today: field.today ?? undefined });
  const selection = rememberDateSelection({ value: date.value, onValueChange: (day) => { date.onValueChange(day); onDate?.(); } });
  return {
    date: date.value, problem, calendar: { ...calendarOptionsOf({ ...p, min: date.min, max: date.max }), today: field.today, selection },
    clock: { label: p.label, labels: field.labels, min: time.min, max: time.max, minuteStep, hour12, locale, value: time.value, onValueChange: time.onValueChange },
  };
};

const DateTimePopup = (p: DateTimePickerProps, field: DateTimeFieldScope): void => {
  // What is chosen counts at once, and can still be taken back.
  const before = remember(() => ({ value: field.value }));
  const { calendar, clock, problem } = rememberParts(p, field, field.value, (value) => field.choose(value));
  const look = lookFor("multiSectionDigitalClock", p.digitalClock ?? {});
  Element("div", {}, () => {
    Row(() => {
      Calendar(calendar);
      Divider({ orientation: "vertical", flexItem: true });
      BasicTimePicker(clock, (time) => DigitalView(time, 336, look));
    });
    if (problem) Problem(problem);
    Divider();
    ActionBar({ labels: field.labels, onCancel: () => field.choose(before.value, true), onConfirm: field.close });
  });
};
/** Each half can be fine while both together are too early, or do not exist because the clock is changed. */
const Problem = (text: string): void => Typography(text, { variant: "caption", as: "p", color: "error", modifier: Modifier.padding({ horizontal: 24, vertical: 8 }).attr("role", "alert") });

const DateTimeDialog = (p: DateTimePickerProps, field: DateTimeFieldScope): void => {
  const draft = remember(() => mutableStateOf(field.value));
  const view = remember(() => mutableStateOf<"date" | "time">("date"));
  const locale = p.locale ?? rememberLocale();
  const { calendar, clock, date, problem } = rememberParts(p, field, draft.value, (value) => { draft.value = value; }, () => { view.value = "time"; });
  const accept = draft.value && (() => field.choose(draft.value, true));
  const isDate = view.value === "date";
  const { labels } = field;
  BasicTimePicker({ ...clock, dial: true, modifier: pickerBox().then(enterAccepts(accept)) }, (time) => {
    PickersToolbar(p.label, p.toolbar, (look) => {
      const text = (words: string, variant: "subtitle1" | "h4", color: string) => Typography(words, { variant, as: "span", color, modifier: Modifier.css({ "white-space": "nowrap" }) });
      const [loud, quiet] = [look.colors?.content ?? Colors.textPrimary, look.colors?.quiet ?? Colors.textSecondary];
      Element("div", { modifier: Modifier.css({ display: "flex", "flex-direction": "column" }).attr("aria-live", "polite") }, () => {
        text(date ? formatDate(date, locale, { year: "numeric" }) : "\u200b", "subtitle1", quiet);
        text(date ? formatDate(date, locale, { month: "short", day: "numeric" }) : "\u2013", "h4", isDate ? loud : quiet);
      });
      Element("div", { modifier: Modifier.on("focusin", () => { view.value = "time"; }) }, () => ToolbarTime(time, look, !isDate));
    }, 16);
    Element("div", { modifier: Modifier.css({ width: "320px", "max-width": "100%" }) }, () => {
      Tabs({ contentDescription: p.label, variant: "fullWidth", value: view.value, onValueChange: (next) => { view.value = next as "date" | "time"; }, modifier: Modifier.css({ "border-bottom": `1px solid ${Colors.divider}` }) }, () => {
        Tab({ value: "date", contentDescription: labels.date, icon: () => SvgIcon(CALENDAR) });
        Tab({ value: "time", contentDescription: labels.time, icon: () => SvgIcon(CLOCK) });
      });
      if (isDate) Calendar(calendar);
      else ClockBox(time, p);
    });
    if (problem) Problem(problem);
    ActionBar({ labels, onCancel: field.close, onConfirm: accept });
  });
};
/** As high as the calendar, so that nothing moves. */
const ClockBox = (time: TimePickerScope, p: DateTimePickerProps): void => Element("div", { modifier: clockBox.css({ height: "336px", "justify-content": "center" }) }, () => ClockView(time, { ...lookFor("timeClock", p.clock ?? {}), hidesPeriod: true }));
