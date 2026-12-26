import {
  Arrangement, Column, CompositionLocalProvider, Modifier, mutableStateOf,
  remember,
} from "compose-typescript";
import type { LocalDateTime, LocalTime } from "compose-typescript/date";
import {
  DateTimePickerField, TimePickerField,
} from "compose-typescript/ui/date";
import { LocalDateLabels } from "compose-typescript/date";
import { dateLabels } from "../date-picker/labels.ts";

const Appointment = () => {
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
        TimePickerField({
          label: "Time",
          value: time.value,
          onValueChange: (value) => (time.value = value),
          minuteStep: 5,
          supportingText: "Try 930 or 9.30 pm",
        });
        DateTimePickerField({
          label: "Day and time in one",
          value: start.value,
          onValueChange: (value) => (start.value = value),
          timeZone: "Asia/Jakarta",
          showTimeZone: true,
        });
      },
    );
  });
};
export default Appointment;
