import { rememberLocale, remember, rememberId, mutableStateOf, Arrangement, Modifier, Column, Row } from "../../../framework.ts";
import {
  formatDateTime, dateOf, localDateTime, timeOf, possibleInstants, systemTimeZone, timeZoneLabel, toInstant, rememberToday,
  type DateProblem, type DateFormat, type LocalDate, type LocalDateTime, type LocalTime,
} from "../../../date/index.ts";
import { Colors, Typography } from "../../theme/theme.ts";
import { Message } from "../../form/control-message.ts";
import type { FieldProps } from "../../form/field.ts";
import type { FieldLook } from "../../form/field-look.ts";
import { lookFor } from "../../look/customize.ts";
import { Text } from "../../text/text.ts";
import type { CalendarOptions } from "../calendar/calendar.ts";
import { rememberDateLabels } from "../labels.ts";
import { DatePickerField } from "./date-picker-field.ts";
import { TimePickerField } from "./time-picker-field.ts";

declare module "../../look/customize.ts" {
  interface ComponentLooks { dateTimePickerField: FieldLook }
}

export interface DateTimePickerFieldProps extends FieldProps, FieldLook, Omit<CalendarOptions, "min" | "max"> {
  value?: LocalDateTime | null;
  /** null until both the date and the time are there and allowed. */
  onValueChange?: (value: LocalDateTime | null) => void;
  min?: LocalDateTime;
  max?: LocalDateTime;
  minuteStep?: number;
  hour12?: boolean;
  dial?: boolean;
  format?: DateFormat;
  today?: LocalDate;
  /**
   * The time zone that is meant. The value has none of its own: make a moment of it with toInstant(value, timeZone).
   * The default is the one of the device. A time that the clock skips there is refused, as "unavailable".
   */
  timeZone?: string;
  /** Writes the time zone below the fields: "WIB (Asia/Jakarta)". */
  showTimeZone?: boolean;
  /** In a form it becomes two values: `${name}-date` and `${name}-time`. That way it also works without JavaScript. */
  name?: string;
  /** Only for the two together. Each half says below itself what is wrong with it. */
  onProblemChange?: (problem: DateProblem | null) => void;
}

interface Halves {
  date: LocalDate | null;
  time: LocalTime | null;
}
const halvesOf = (value: LocalDateTime | null): Halves => (value ? { date: dateOf(value), time: timeOf(value) } : { date: null, time: null });

/** What is wrong with a date and a time together, while each of them is fine. */
export const dateTimeProblem = (value: LocalDateTime, { min, max, timeZone }: Pick<DateTimePickerFieldProps, "min" | "max" | "timeZone">): DateProblem | null =>
  min && value < min ? "too-early" : max && value > max ? "too-late" : timeZone && possibleInstants(value, timeZone).kind === "skipped" ? "unavailable" : null;

/** A date and a time next to each other, as one value. */
export const DateTimePickerField = (props: DateTimePickerFieldProps): void => {
  const p: DateTimePickerFieldProps = { ...props, ...lookFor("dateTimePickerField", props) };
  const { colors = {}, parts = {} } = p;
  const locale = p.locale ?? rememberLocale();
  const labels = rememberDateLabels("DateTimePickerField", p.labels, ["date", "time", "problem"]);
  const [labelId, messageId, zoneId] = [rememberId("field"), rememberId("field"), rememberId("field")];
  const today = p.today ?? rememberToday(p.timeZone).value;
  const own = remember(() => mutableStateOf<LocalDateTime | null>(null));
  const value = p.value === undefined ? own.value : p.value;
  // One half can be there before the other. Once the app has another value than the one these led to, that one counts.
  const filled = remember(() => mutableStateOf<Halves & { value: LocalDateTime | null }>({ date: null, time: null, value: null }));
  const { date, time } = filled.value.value === value ? filled.value : halvesOf(value);

  const { min, max } = p;
  // Known once the page is alive, like today.
  const zone = p.timeZone ?? (p.showTimeZone && today ? systemTimeZone() : undefined);
  const problemOf = (h: Halves) => (h.date && h.time ? dateTimeProblem(localDateTime(h.date, h.time), { min, max, timeZone: zone }) : null);
  const change = (half: Partial<Halves>) => {
    const next = { date, time, ...half };
    const problem = problemOf(next);
    const result = next.date && next.time && !problem ? localDateTime(next.date, next.time) : null;
    filled.value = { ...next, value: result };
    if (problem !== problemOf({ date, time })) p.onProblemChange?.(problem);
    if (result === value) return;
    own.value = result;
    p.onValueChange?.(result);
  };

  const problem = problemOf({ date, time });
  const limit = problem === "too-early" ? min : problem === "too-late" ? max : undefined;
  const error = p.error || (problem ? labels.problem(problem, limit ? formatDateTime(limit, locale, { hour12: p.hour12 }) : null) : null);
  const message = error || p.supportingText;
  const shared = { hideLabel: true, enabled: p.enabled, required: p.required, invalid: Boolean(error), locale, labels: p.labels, shape: p.shape, textStyle: p.textStyle, contentPadding: p.contentPadding, colors, parts };

  Column({
    modifier: Modifier.fillMaxWidth().attrs({
      role: "group", "aria-labelledby": p.hideLabel ? undefined : labelId, "aria-label": p.hideLabel ? p.label : undefined,
      "aria-describedby": [message && messageId, p.showTimeZone && zoneId].filter(Boolean).join(" ") || undefined,
    }).overrideWith(p.modifier),
    verticalArrangement: Arrangement.spacedBy(6),
  }, () => {
    if (!p.hideLabel) Text(p.label, { style: Typography.label, color: colors.label, modifier: Modifier.id(labelId).alpha(p.enabled === false ? 0.5 : 1).overrideWith(parts.label) });
    Row({ modifier: Modifier.fillMaxWidth(), wrap: true, horizontalArrangement: Arrangement.spacedBy(8) }, () => {
      DatePickerField({
        ...shared, label: labels.date, name: p.name && `${p.name}-date`, modifier: Modifier.css({ flex: "1 1 160px", width: "auto" }),
        value: date, onValueChange: (next) => change({ date: next }), min: min && dateOf(min), max: max && dateOf(max), today: today ?? undefined,
        isSelectable: p.isSelectable, firstDay: p.firstDay, showWeekNumbers: p.showWeekNumbers, showOutsideDates: p.showOutsideDates, format: p.format,
        dayContent: p.dayContent, dayDescription: p.dayDescription, dayHeight: p.dayHeight, timeZone: p.timeZone,
      });
      TimePickerField({
        ...shared, label: labels.time, name: p.name && `${p.name}-time`, modifier: Modifier.css({ flex: "1 1 120px", width: "auto" }),
        value: time, onValueChange: (next) => change({ time: next }), minuteStep: p.minuteStep, hour12: p.hour12, dial: p.dial,
        // The limits only matter on the first and the last day.
        min: min && date === dateOf(min) ? timeOf(min) : undefined, max: max && date === dateOf(max) ? timeOf(max) : undefined,
      });
    });
    if (p.showTimeZone) {
      const at = today && zone ? toInstant(localDateTime(date ?? today, time ?? "12:00"), zone) : null;
      // A space without a width keeps the line until the time zone is known.
      Text(at && zone ? timeZoneLabel(zone, locale, at) : "\u200b", { style: Typography.bodySmall, color: colors.message ?? Colors.muted, modifier: Modifier.id(zoneId).overrideWith(parts.message) });
    }
    Message(p, message, { color: error ? colors.error ?? Colors.error : colors.message ?? Colors.muted, modifier: Modifier.id(messageId).overrideWith(parts.message) });
  });
};
