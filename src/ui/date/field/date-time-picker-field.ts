import { rememberId, Arrangement, Modifier, Column, Row } from "../../../framework.ts";
import {
  rememberDateLabels, rememberDateTimeHalves, type CalendarOptions, type DateFormat, type DateTimeHalvesOptions,
} from "../../../date/index.ts";
import { Colors, Typography } from "../../theme/theme.ts";
import { Message } from "../../form/control-message.ts";
import type { FieldProps } from "../../form/field.ts";
import type { FieldLook } from "../../form/field-look.ts";
import { lookFor } from "../../look/customize.ts";
import { Text } from "../../text/text.ts";
import { DatePickerField } from "./date-picker-field.ts";
import { TimePickerField } from "./time-picker-field.ts";

declare module "../../look/customize.ts" {
  interface ComponentLooks { dateTimePickerField: FieldLook }
}

export interface DateTimePickerFieldProps extends FieldProps, FieldLook, DateTimeHalvesOptions, Omit<CalendarOptions, keyof DateTimeHalvesOptions> {
  minuteStep?: number;
  dial?: boolean;
  format?: DateFormat;
  /** Writes the time zone below the fields: "WIB (Asia/Jakarta)". */
  showTimeZone?: boolean;
  /** In a form it becomes two values: `${name}-date` and `${name}-time`. That way it also works without JavaScript. */
  name?: string;
}

/** A date and a time next to each other, as one value. */
export const DateTimePickerField = (props: DateTimePickerFieldProps): void => {
  const p: DateTimePickerFieldProps = { ...props, ...lookFor("dateTimePickerField", props) };
  const { colors = {}, parts = {} } = p;
  const labels = rememberDateLabels("DateTimePickerField", p.labels, ["date", "time", "problem"]);
  const [labelId, messageId, zoneId] = [rememberId("field"), rememberId("field"), rememberId("field")];
  const { date, time, today, problem, timeZone } = rememberDateTimeHalves({ ...p, labels });

  const error = p.error || problem;
  const message = error || p.supportingText;
  const shared = { hideLabel: true, enabled: p.enabled, required: p.required, invalid: Boolean(error), locale: p.locale, labels: p.labels, shape: p.shape, textStyle: p.textStyle, contentPadding: p.contentPadding, colors, parts };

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
        ...shared, ...date, label: labels.date, name: p.name && `${p.name}-date`, modifier: Modifier.css({ flex: "1 1 160px", width: "auto" }), today: today ?? undefined,
        isSelectable: p.isSelectable, firstDay: p.firstDay, showWeekNumbers: p.showWeekNumbers, showOutsideDates: p.showOutsideDates, format: p.format,
        dayContent: p.dayContent, dayDescription: p.dayDescription, dayHeight: p.dayHeight, timeZone: p.timeZone,
      });
      TimePickerField({
        ...shared, ...time, label: labels.time, name: p.name && `${p.name}-time`, modifier: Modifier.css({ flex: "1 1 120px", width: "auto" }),
        minuteStep: p.minuteStep, hour12: p.hour12, dial: p.dial,
      });
    });
    if (p.showTimeZone) {
      // A space without a width keeps the line until the time zone is known.
      Text(timeZone ?? "\u200b", { style: Typography.bodySmall, color: colors.message ?? Colors.muted, modifier: Modifier.id(zoneId).overrideWith(parts.message) });
    }
    Message(p, message, { color: error ? colors.error ?? Colors.error : colors.message ?? Colors.muted, modifier: Modifier.id(messageId).overrideWith(parts.message) });
  });
};
