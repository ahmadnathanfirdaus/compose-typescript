import {
  Arrangement, Column, CompositionLocalProvider, Modifier, mutableStateOf,
  remember,
} from "compose-typescript";
import { Text } from "compose-typescript/ui";
import {
  type LocalDate, type LocalDateTime, type LocalTime,
} from "compose-typescript/date";
import {
  DatePickerField, DateTimePickerField, LocalDateLabels, TimePickerField,
} from "compose-typescript/ui/date";
import { dateLabels } from "./labels.ts";

const Appointment = () => {
  const day = remember(() => mutableStateOf<LocalDate | null>("2026-12-26"));
  const time = remember(() => mutableStateOf<LocalTime | null>(null));
  const start = remember(() => mutableStateOf<LocalDateTime | null>(null));
  CompositionLocalProvider([LocalDateLabels.provides(dateLabels)], () => {
    Column(
      {
        modifier: Modifier.fillMaxWidth().widthIn({ max: 420 }),
        verticalArrangement: Arrangement.spacedBy(18),
        horizontalAlignment: "stretch",
      },
      () => {
        DatePickerField({
          label: "Day",
          value: day.value,
          onValueChange: (value) => (day.value = value),
          min: "2026-01-01",
        });
        TimePickerField({
          label: "Time",
          value: time.value,
          onValueChange: (value) => (time.value = value),
          minuteStep: 5,
          supportingText: "Try 930 or 9.30 pm",
        });
        DateTimePickerField({
          label: "Both in one",
          value: start.value,
          onValueChange: (value) => (start.value = value),
          timeZone: "Asia/Jakarta",
          showTimeZone: true,
        });
        const values = [day.value, time.value, start.value];
        Text(values.map((value) => value ?? "nothing").join(", "));
      },
    );
  });
};
export default Appointment;
