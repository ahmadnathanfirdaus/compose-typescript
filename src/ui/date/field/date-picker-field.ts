import { Box, Modifier } from "../../../framework.ts";
import {
  BasicDateField, rememberDateFieldSelection, rememberDateLabels, type CalendarOptions, type DateFieldBehavior, type DateFieldScope,
} from "../../../date/index.ts";
import type { FieldLook } from "../../form/field-look.ts";
import { lookFor } from "../../look/customize.ts";
import { Calendar, type CalendarLook } from "../calendar/calendar.ts";
import { PickerFieldFrame, type PickerFieldOptions } from "./picker-field.ts";
import { PickerOverlay } from "./picker-overlay.ts";

declare module "../../look/customize.ts" {
  interface ComponentLooks { datePickerField: FieldLook }
}

export interface DatePickerFieldProps extends PickerFieldOptions, CalendarOptions, Omit<DateFieldBehavior, keyof PickerFieldOptions | keyof CalendarOptions> {
  /** The look of the calendar that opens. `shape`, `colors`, and so on are those of the field. */
  picker?: CalendarLook;
}

const CALENDAR_ICON = ["M4 6h16v15H4z", "M4 11h16", "M8 3v5", "M16 3v5"];
/** The popup is as wide as its content, so the calendar needs a width of its own. */
const inPopup = Modifier.width("min(328px, calc(100vw - 42px))");

/**
 * A date that can be typed the way people write it, "26/12/2026" or "26 des 2026", or chosen in a calendar. That opens
 * next to the field, and on phones from the bottom. A year of two digits is never later than `max`, so "95" is a birth
 * year when `max` is today.
 */
export const DatePickerField = (props: DatePickerFieldProps): void => {
  const p: DatePickerFieldProps = { ...props, ...lookFor("datePickerField", props) };
  const labels = rememberDateLabels("DatePickerField", p.labels, ["openCalendar", "problem"]);
  const { picker: _, modifier, ...behavior } = p;
  Box({ modifier: Modifier.fillMaxWidth().overrideWith(modifier) }, () => {
    BasicDateField({ ...behavior, labels, picker: (field) => PickerOverlay(field, p.label, () => FieldCalendar(p, field)) }, (field) => PickerFieldFrame(p, field, CALENDAR_ICON));
  });
};

const FieldCalendar = (p: DatePickerFieldProps, field: DateFieldScope): void => {
  const { min, max, isSelectable, locale, firstDay, showWeekNumbers, showOutsideDates, timeZone, dayContent, dayDescription, dayModifier, dayHeight, initialView, labels, label, picker } = p;
  Calendar({
    min, max, isSelectable, locale, firstDay, showWeekNumbers, showOutsideDates, timeZone, dayContent, dayDescription, dayModifier, dayHeight, initialView, labels, label, ...picker,
    today: field.today, isBare: true, modifier: inPopup, component: "DatePickerField", selection: rememberDateFieldSelection(field), autofocus: true,
  });
};
